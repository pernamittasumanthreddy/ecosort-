"""Root URL configuration for EcoSort."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def health_check(_request):
    """Verify API readiness including database connectivity."""
    db_ok = True
    try:
        connection.ensure_connection()
    except Exception:  # noqa: BLE001
        db_ok = False

    payload = {
        "status": "ok" if db_ok else "degraded",
        "service": "ecosort-api",
        "database": "connected" if db_ok else "unavailable",
    }
    return JsonResponse(payload, status=200 if db_ok else 503)


urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/categories/", include("waste_categories.urls")),
    path("api/v1/recommendations/", include("recommendations.urls")),
    path("api/v1/", include("classification.urls")),
    path("api/v1/", include("analytics.urls")),
    path("api/v1/reports/", include("reports.urls")),
    # OpenAPI schema & Swagger UI
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
