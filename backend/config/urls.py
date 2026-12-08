"""Root URL configuration for EcoSort."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def health_check(_request):
    """Lightweight health check endpoint."""
    return JsonResponse({"status": "ok", "service": "ecosort-api"})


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
