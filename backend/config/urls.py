from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    return JsonResponse({"status": "ok", "service": "MedicHealth API"})


urlpatterns = [
    path("", health),
    path("admin/", admin.site.urls),
    path("api/", include("clinic.urls")),
]
