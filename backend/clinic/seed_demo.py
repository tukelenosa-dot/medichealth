from django.core.management.base import BaseCommand

from clinic.models import Doctor, StaffRecord

DOCTORS = [
    ("Dr. Sarah Jenkins", "Cardiology", "Cardiologist focused on heart health, prevention, and long-term care.", True, "4.9", 128, 12, 120),
    ("Dr. Michael Chen", "Pediatrics", "Gentle, friendly care for babies, children, and teenagers.", True, "4.8", 96, 9, 100),
    ("Dr. Emily Rodriguez", "Dermatology", "Treats skin, hair, and nail conditions for all ages.", True, "4.9", 142, 15, 150),
    ("Dr. Amara Okafor", "General Practice", "Family doctor focused on preventive care and everyday health.", True, "4.7", 210, 11, 80),
    ("Dr. Tunde Bello", "Neurology", "Helps patients understand and manage conditions of the nervous system.", True, "4.8", 74, 14, 140),
    ("Dr. Ngozi Eze", "Gynecology", "Women's health care, from check-ups to pregnancy support.", False, "4.9", 165, 13, 130),
]

# Each demo staff ID is linked to the doctor listing that person appears as.
STAFF_DOCTORS = {
    "MH-D-001": "Dr. Sarah Jenkins",
    "MH-D-002": "Dr. Michael Chen",
    "MH-D-003": "Dr. Emily Rodriguez",
}
STAFF_IDS = list(STAFF_DOCTORS)


class Command(BaseCommand):
    help = "Add fictional sample doctors and demo staff IDs (safe to run more than once)."

    def handle(self, *args, **options):
        for name, specialty, bio, available, rating, reviews, years, fee in DOCTORS:
            Doctor.objects.update_or_create(
                name=name,
                defaults={
                    "specialty": specialty,
                    "bio": bio,
                    "is_available": available,
                    "rating": rating,
                    "reviews": reviews,
                    "experience_years": years,
                    "consultation_fee": fee,
                },
            )
        for staff_id, doctor_name in STAFF_DOCTORS.items():
            record, _ = StaffRecord.objects.get_or_create(staff_id=staff_id)
            if record.doctor_id is None:
                record.doctor = Doctor.objects.get(name=doctor_name)
                record.save(update_fields=["doctor"])

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(DOCTORS)} doctors and staff IDs: {', '.join(STAFF_IDS)}"
            )
        )
