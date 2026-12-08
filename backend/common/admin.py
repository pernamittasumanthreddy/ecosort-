"""Django admin registrations for common models."""

from django.contrib import admin
from common.models import AdminActivityLog, ClassificationErrorLog, ModelVersion

admin.site.register(ModelVersion)
admin.site.register(AdminActivityLog)
admin.site.register(ClassificationErrorLog)
