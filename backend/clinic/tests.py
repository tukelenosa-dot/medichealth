from datetime import timedelta

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import Appointment, Doctor, StaffRecord

PASSWORD = "StrongPass123!"


def future_date(days=3):
    return (timezone.localdate() + timedelta(days=days)).isoformat()


class BaseCase(APITestCase):
    def setUp(self):
        cache.clear()  # reset the login/register throttle between tests
        self.doctor = Doctor.objects.create(
            name="Dr. Test", specialty="Cardiology", bio="Bio", is_available=True
        )
        self.away = Doctor.objects.create(
            name="Dr. Away", specialty="Neurology", bio="Bio", is_available=False
        )

    def register(self, email, role="patient", **extra):
        payload = {
            "role": role,
            "first_name": "Test",
            "last_name": "User",
            "email": email,
            "phone": "08012345678",
            "gender": "female",
            "password": PASSWORD,
        }
        payload.update(extra)
        return self.client.post("/api/auth/register/", payload, format="json")

    def client_for(self, email, role="patient", **extra):
        """Register (if needed), log in, and return an authenticated client."""
        self.register(email, role, **extra)
        response = self.client.post(
            "/api/auth/login/",
            {"email": email, "password": PASSWORD, "role": role},
            format="json",
        )
        authed = APIClient()
        authed.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return authed

    def booking(self, **overrides):
        data = {
            "doctor": self.doctor.id,
            "appointment_date": future_date(),
            "appointment_time": "10:00",
            "reason": "Check-up",
        }
        data.update(overrides)
        return data


class AuthTests(BaseCase):
    def test_patient_can_register_and_gets_generated_patient_id(self):
        response = self.register("amina@example.com")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["patient_id"].startswith("MH-P-"))
        self.assertNotIn("password", response.data)

    def test_password_is_hashed(self):
        self.register("amina@example.com")
        from django.contrib.auth import get_user_model

        user = get_user_model().objects.get(email="amina@example.com")
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))

    def test_duplicate_email_is_rejected(self):
        self.register("amina@example.com")
        self.assertEqual(self.register("AMINA@example.com").status_code, 400)

    def test_doctor_needs_a_valid_unused_staff_id(self):
        extra = {"specialty": "Cardiology"}
        unknown = self.register("doc@example.com", "doctor", staff_id="MH-D-999", **extra)
        self.assertEqual(unknown.status_code, 400)
        self.assertIn("staff_id", unknown.data)

        StaffRecord.objects.create(staff_id="MH-D-001")
        ok = self.register("doc@example.com", "doctor", staff_id="mh-d-001", **extra)
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(ok.data["staff_id"], "MH-D-001")

        reused = self.register("doc2@example.com", "doctor", staff_id="MH-D-001", **extra)
        self.assertEqual(reused.status_code, 400)

    def test_login_returns_tokens(self):
        self.register("amina@example.com")
        response = self.client.post(
            "/api/auth/login/",
            {"email": "amina@example.com", "password": PASSWORD, "role": "patient"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_incorrect_credentials_are_rejected(self):
        self.register("amina@example.com")
        response = self.client.post(
            "/api/auth/login/",
            {"email": "amina@example.com", "password": "wrong-password", "role": "patient"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_login_with_the_wrong_role_is_rejected(self):
        self.register("amina@example.com")
        response = self.client.post(
            "/api/auth/login/",
            {"email": "amina@example.com", "password": PASSWORD, "role": "doctor"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_refresh_returns_a_new_access_token(self):
        self.register("amina@example.com")
        login = self.client.post(
            "/api/auth/login/",
            {"email": "amina@example.com", "password": PASSWORD, "role": "patient"},
            format="json",
        )
        response = self.client.post(
            "/api/auth/refresh/", {"refresh": login.data["refresh"]}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_protected_endpoints_reject_anonymous_requests(self):
        self.assertEqual(self.client.get("/api/appointments/").status_code, 401)
        self.assertEqual(self.client.post("/api/appointments/", {}).status_code, 401)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_me_returns_the_signed_in_profile(self):
        api = self.client_for("amina@example.com")
        response = api.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "amina@example.com")


class DoctorTests(BaseCase):
    def test_doctor_list_and_detail_are_public(self):
        listing = self.client.get("/api/doctors/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.data), 2)
        detail = self.client.get(f"/api/doctors/{self.doctor.id}/")
        self.assertEqual(detail.status_code, 200)
        for field in ("name", "specialty", "bio", "is_available"):
            self.assertIn(field, detail.data)


class AppointmentTests(BaseCase):
    def test_patient_can_book_an_appointment(self):
        api = self.client_for("amina@example.com")
        response = api.post("/api/appointments/", self.booking(), format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "booked")
        self.assertEqual(response.data["doctor_detail"]["name"], "Dr. Test")

    def test_invalid_booking_details_are_rejected_with_a_message(self):
        api = self.client_for("amina@example.com")
        past = (timezone.localdate() - timedelta(days=1)).isoformat()
        cases = [
            self.booking(appointment_date=past),
            self.booking(appointment_time="03:15"),
            self.booking(doctor=self.away.id),
            self.booking(doctor=9999),
            {},
        ]
        for data in cases:
            response = api.post("/api/appointments/", data, format="json")
            self.assertEqual(response.status_code, 400, data)

    def test_duplicate_active_slot_is_rejected(self):
        first = self.client_for("amina@example.com")
        second = self.client_for("bola@example.com")
        self.assertEqual(first.post("/api/appointments/", self.booking(), format="json").status_code, 201)
        clash = second.post("/api/appointments/", self.booking(), format="json")
        self.assertEqual(clash.status_code, 400)

    def test_cancelled_slot_can_be_booked_again(self):
        first = self.client_for("amina@example.com")
        second = self.client_for("bola@example.com")
        created = first.post("/api/appointments/", self.booking(), format="json")
        cancel = first.patch(
            f"/api/appointments/{created.data['id']}/", {"status": "cancelled"}, format="json"
        )
        self.assertEqual(cancel.status_code, 200)
        self.assertEqual(cancel.data["status"], "cancelled")
        again = second.post("/api/appointments/", self.booking(), format="json")
        self.assertEqual(again.status_code, 201)

    def test_patient_only_sees_their_own_appointments(self):
        first = self.client_for("amina@example.com")
        second = self.client_for("bola@example.com")
        first.post("/api/appointments/", self.booking(), format="json")
        self.assertEqual(len(first.get("/api/appointments/").data), 1)
        self.assertEqual(len(second.get("/api/appointments/").data), 0)

    def test_patient_cannot_view_or_cancel_another_patients_appointment(self):
        owner = self.client_for("amina@example.com")
        other = self.client_for("bola@example.com")
        created = owner.post("/api/appointments/", self.booking(), format="json")
        url = f"/api/appointments/{created.data['id']}/"
        self.assertEqual(other.get(url).status_code, 403)
        self.assertEqual(other.patch(url, {"status": "cancelled"}, format="json").status_code, 403)
        self.assertEqual(Appointment.objects.get(pk=created.data["id"]).status, "booked")

    def test_patient_cannot_mark_an_appointment_completed(self):
        api = self.client_for("amina@example.com")
        created = api.post("/api/appointments/", self.booking(), format="json")
        response = api.patch(
            f"/api/appointments/{created.data['id']}/", {"status": "completed"}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_doctor_accounts_cannot_use_patient_appointments(self):
        StaffRecord.objects.create(staff_id="MH-D-001")
        doctor_api = self.client_for(
            "doc@example.com", "doctor", staff_id="MH-D-001", specialty="Cardiology"
        )
        self.assertEqual(doctor_api.get("/api/appointments/").status_code, 403)
        self.assertEqual(doctor_api.post("/api/appointments/", self.booking(), format="json").status_code, 403)

    def test_booked_slots_endpoint_lists_taken_times(self):
        api = self.client_for("amina@example.com")
        api.post("/api/appointments/", self.booking(), format="json")
        response = api.get(f"/api/doctors/{self.doctor.id}/booked-slots/?date={future_date()}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["booked"], ["10:00"])
        bad = api.get(f"/api/doctors/{self.doctor.id}/booked-slots/?date=oops")
        self.assertEqual(bad.status_code, 400)


class DoctorDashboardTests(BaseCase):
    def doctor_client(self):
        StaffRecord.objects.create(staff_id="MH-D-001", doctor=self.doctor)
        return self.client_for(
            "doc@example.com", "doctor", staff_id="MH-D-001", specialty="Cardiology"
        )

    def test_doctor_sees_patients_who_booked_them_with_the_complaint(self):
        doctor_api = self.doctor_client()
        patient = self.client_for("amina@example.com")
        patient.post(
            "/api/appointments/", self.booking(reason="Chest pain for two days"), format="json"
        )

        response = doctor_api.get("/api/doctor/appointments/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        item = response.data[0]
        self.assertEqual(item["reason"], "Chest pain for two days")
        self.assertEqual(item["patient"]["name"], "Test User")
        self.assertTrue(item["patient"]["patient_id"].startswith("MH-P-"))

    def test_doctor_does_not_see_other_doctors_patients(self):
        doctor_api = self.doctor_client()
        other = Doctor.objects.create(name="Dr. Other", specialty="Dermatology")
        patient = self.client_for("amina@example.com")
        patient.post("/api/appointments/", self.booking(doctor=other.id), format="json")
        self.assertEqual(len(doctor_api.get("/api/doctor/appointments/").data), 0)

    def test_patients_cannot_use_the_doctor_endpoint(self):
        patient = self.client_for("amina@example.com")
        self.assertEqual(patient.get("/api/doctor/appointments/").status_code, 403)
        self.assertEqual(self.client.get("/api/doctor/appointments/").status_code, 401)

    def test_doctor_can_mark_their_appointment_completed(self):
        doctor_api = self.doctor_client()
        patient = self.client_for("amina@example.com")
        created = patient.post("/api/appointments/", self.booking(), format="json")
        url = f"/api/doctor/appointments/{created.data['id']}/"

        bad = doctor_api.patch(url, {"status": "cancelled"}, format="json")
        self.assertEqual(bad.status_code, 400)
        ok = doctor_api.patch(url, {"status": "completed"}, format="json")
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(ok.data["status"], "completed")

    def test_doctor_cannot_change_another_doctors_appointment(self):
        doctor_api = self.doctor_client()
        other = Doctor.objects.create(name="Dr. Other", specialty="Dermatology")
        patient = self.client_for("amina@example.com")
        created = patient.post("/api/appointments/", self.booking(doctor=other.id), format="json")
        response = doctor_api.patch(
            f"/api/doctor/appointments/{created.data['id']}/",
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_registering_with_an_unlinked_staff_id_creates_a_listing(self):
        record = StaffRecord.objects.create(staff_id="MH-D-050")
        self.register("newdoc@example.com", "doctor", staff_id="MH-D-050", specialty="Neurology")
        record.refresh_from_db()
        self.assertIsNotNone(record.doctor)
        self.assertEqual(record.doctor.specialty, "Neurology")
        self.assertTrue(record.doctor.is_available)


class SecurityTests(BaseCase):
    def login(self, email, password=PASSWORD):
        return self.client.post(
            "/api/auth/login/",
            {"email": email, "password": password, "role": "patient"},
            format="json",
        )

    def authed(self, access):
        api = APIClient()
        api.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        return api

    def test_logout_blacklists_the_refresh_token(self):
        self.register("amina@example.com")
        tokens = self.login("amina@example.com").data

        out = self.client.post("/api/auth/logout/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(out.status_code, 204)

        reuse = self.client.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(reuse.status_code, 401)

    def test_logout_needs_a_valid_refresh_token(self):
        self.assertEqual(self.client.post("/api/auth/logout/", {}, format="json").status_code, 400)
        bad = self.client.post("/api/auth/logout/", {"refresh": "not-a-token"}, format="json")
        self.assertEqual(bad.status_code, 400)

    def test_change_password(self):
        self.register("amina@example.com")
        tokens = self.login("amina@example.com").data
        api = self.authed(tokens["access"])

        response = api.post(
            "/api/auth/change-password/",
            {"current_password": PASSWORD, "new_password": "BrandNewPass456!"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

        self.assertEqual(self.login("amina@example.com").status_code, 401)
        self.assertEqual(self.login("amina@example.com", "BrandNewPass456!").status_code, 200)

        # The refresh token from before the change no longer works.
        old = self.client.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(old.status_code, 401)

    def test_change_password_rejects_bad_input(self):
        api = self.client_for("amina@example.com")
        wrong = api.post(
            "/api/auth/change-password/",
            {"current_password": "nope", "new_password": "BrandNewPass456!"},
            format="json",
        )
        self.assertEqual(wrong.status_code, 400)
        weak = api.post(
            "/api/auth/change-password/",
            {"current_password": PASSWORD, "new_password": "12345678"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)
        same = api.post(
            "/api/auth/change-password/",
            {"current_password": PASSWORD, "new_password": PASSWORD},
            format="json",
        )
        self.assertEqual(same.status_code, 400)

    def test_change_password_requires_login(self):
        response = self.client.post(
            "/api/auth/change-password/",
            {"current_password": PASSWORD, "new_password": "BrandNewPass456!"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)


class PatientClashTests(BaseCase):
    def test_patient_cannot_book_two_doctors_at_the_same_time(self):
        other = Doctor.objects.create(name="Dr. Other", specialty="Dermatology")
        api = self.client_for("amina@example.com")

        first = api.post("/api/appointments/", self.booking(), format="json")
        self.assertEqual(first.status_code, 201)

        clash = api.post("/api/appointments/", self.booking(doctor=other.id), format="json")
        self.assertEqual(clash.status_code, 400)

        different_time = api.post(
            "/api/appointments/",
            self.booking(doctor=other.id, appointment_time="11:00"),
            format="json",
        )
        self.assertEqual(different_time.status_code, 201)

    def test_cancelled_booking_frees_the_time_for_the_same_patient(self):
        other = Doctor.objects.create(name="Dr. Other", specialty="Dermatology")
        api = self.client_for("amina@example.com")
        created = api.post("/api/appointments/", self.booking(), format="json")
        api.patch(f"/api/appointments/{created.data['id']}/", {"status": "cancelled"}, format="json")
        again = api.post("/api/appointments/", self.booking(doctor=other.id), format="json")
        self.assertEqual(again.status_code, 201)
