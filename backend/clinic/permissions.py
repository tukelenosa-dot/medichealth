from rest_framework.permissions import BasePermission


class IsPatient(BasePermission):
    """Only accounts registered as patients may use the appointment endpoints."""

    message = "Only patient accounts can use appointments."

    def has_permission(self, request, view):
        user = request.user
        profile = getattr(user, "profile", None) if user and user.is_authenticated else None
        return bool(profile and profile.role == "patient")


class IsOwner(BasePermission):
    """A patient can only touch their own appointments."""

    message = "You can only access your own appointments."

    def has_object_permission(self, request, view, obj):
        return obj.patient_id == request.user.id


def linked_doctor(user):
    """The Doctor listing connected to a doctor's staff ID (or None)."""
    record = getattr(user, "staff_record", None)
    return record.doctor if record else None


class IsDoctorAccount(BasePermission):
    """Only accounts registered as doctors."""

    message = "Only doctor accounts can use this."

    def has_permission(self, request, view):
        user = request.user
        profile = getattr(user, "profile", None) if user and user.is_authenticated else None
        return bool(profile and profile.role == "doctor")


class IsTheirPatientAppointment(BasePermission):
    """A doctor can only open appointments that were booked with them."""

    message = "This appointment is not with you."

    def has_object_permission(self, request, view, obj):
        doctor = linked_doctor(request.user)
        return bool(doctor and obj.doctor_id == doctor.id)
