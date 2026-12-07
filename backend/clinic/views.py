from datetime import datetime

from django.db import IntegrityError, transaction
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Appointment, Doctor
from .permissions import (
    IsDoctorAccount,
    IsOwner,
    IsPatient,
    IsTheirPatientAppointment,
    linked_doctor,
)
from .serializers import (
    AppointmentCancelSerializer,
    AppointmentSerializer,
    ChangePasswordSerializer,
    DoctorAppointmentSerializer,
    DoctorAppointmentUpdateSerializer,
    DoctorSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    """POST /api/auth/register/ - create a patient or doctor account."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """POST /api/auth/login/ - returns JWT access and refresh tokens."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data)


class LogoutView(APIView):
    """
    POST /api/auth/logout/  body: {"refresh": "<refresh token>"}

    Blacklists the refresh token, so it can never be used again. Holding the
    refresh token is the proof of who is logging out, so no access token is needed.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            raise ValidationError({"refresh": "This field is required."})
        try:
            RefreshToken(refresh).blacklist()
        except TokenError:
            raise ValidationError({"refresh": "This token is invalid or already logged out."})
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/ - change the signed-in user's password."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])

        # Sign out every other device: blacklist all refresh tokens issued so far.
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)

        # Give this device a fresh pair so the user stays signed in here.
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "detail": "Password changed.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            }
        )


class MeView(APIView):
    """GET /api/auth/me/ - the signed-in user's profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class DoctorViewSet(viewsets.ReadOnlyModelViewSet):
    """GET /api/doctors/ and /api/doctors/<id>/ (public)."""

    queryset = Doctor.objects.all()
    serializer_class = DoctorSerializer
    permission_classes = [AllowAny]

    @action(
        detail=True,
        methods=["get"],
        url_path="booked-slots",
        permission_classes=[IsAuthenticated],
    )
    def booked_slots(self, request, pk=None):
        """GET /api/doctors/<id>/booked-slots/?date=YYYY-MM-DD"""
        doctor = self.get_object()
        try:
            date = datetime.strptime(request.query_params.get("date", ""), "%Y-%m-%d").date()
        except ValueError:
            raise ValidationError({"date": "Use the format YYYY-MM-DD."})

        times = Appointment.objects.filter(
            doctor=doctor, appointment_date=date, status=Appointment.Status.BOOKED
        ).values_list("appointment_time", flat=True)
        return Response({"booked": [t.strftime("%H:%M") for t in times]})


class AppointmentViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    GET   /api/appointments/        the signed-in patient's own bookings
    POST  /api/appointments/        create a booking (201)
    GET   /api/appointments/<id>/   one booking (403 if it is not yours)
    PATCH /api/appointments/<id>/   cancel one of your bookings
    """

    serializer_class = AppointmentSerializer
    permission_classes = [IsPatient, IsOwner]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        queryset = Appointment.objects.select_related("doctor")
        if self.action == "list":
            # A patient only ever receives their own bookings.
            return queryset.filter(patient=self.request.user)
        return queryset  # IsOwner then returns 403 for someone else's booking

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save(patient=self.request.user)
        except IntegrityError:
            # Two requests for the same slot arrived together; the database
            # constraint let only one through.
            raise ValidationError("That time is no longer available. Please choose another.")

    def partial_update(self, request, *args, **kwargs):
        appointment = self.get_object()
        serializer = AppointmentCancelSerializer(
            appointment, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(AppointmentSerializer(appointment).data)


class DoctorAppointmentViewSet(
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    """
    For doctor accounts only.

    GET   /api/doctor/appointments/        patients who booked this doctor, with their complaint
    PATCH /api/doctor/appointments/<id>/   mark one of your appointments as completed
    """

    serializer_class = DoctorAppointmentSerializer
    permission_classes = [IsDoctorAccount, IsTheirPatientAppointment]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        queryset = Appointment.objects.select_related("patient__profile", "doctor")
        if self.action == "list":
            doctor = linked_doctor(self.request.user)
            return queryset.filter(doctor=doctor) if doctor else queryset.none()
        return queryset  # IsTheirPatientAppointment returns 403 for other doctors' bookings

    def partial_update(self, request, *args, **kwargs):
        appointment = self.get_object()
        serializer = DoctorAppointmentUpdateSerializer(
            appointment, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(DoctorAppointmentSerializer(appointment).data)
