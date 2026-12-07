from django.contrib import admin

from .models import Appointment, Doctor, Profile, StaffRecord


@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ("name", "specialty", "is_available", "rating", "consultation_fee")
    list_filter = ("specialty", "is_available")
    list_editable = ("is_available",)
    search_fields = ("name", "specialty")


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("id", "patient", "doctor", "appointment_date", "appointment_time", "status")
    list_filter = ("status", "appointment_date", "doctor")
    list_editable = ("status",)
    search_fields = (
        "patient__email", "patient__first_name", "patient__last_name", "doctor__name",
    )


@admin.register(StaffRecord)
class StaffRecordAdmin(admin.ModelAdmin):
    list_display = ("staff_id", "full_name", "doctor", "claimed_by")
    search_fields = ("staff_id", "full_name")


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "patient_id", "phone")
    list_filter = ("role",)
    search_fields = ("user__email", "patient_id")
