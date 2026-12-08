"""Database models for ML version tracking, admin auditing, and classification error logging."""

from django.conf import settings
from django.db import models


class ModelVersion(models.Model):
    """Tracks trained ML model artifacts and their evaluation metrics."""

    version = models.CharField(max_length=64, unique=True)
    architecture = models.CharField(max_length=128, default="MobileNetV2")
    dataset_summary = models.TextField(blank=True)
    accuracy = models.FloatField(null=True, blank=True)
    precision_macro = models.FloatField(null=True, blank=True)
    recall_macro = models.FloatField(null=True, blank=True)
    f1_macro = models.FloatField(null=True, blank=True)
    model_path = models.CharField(max_length=512)
    is_active = models.BooleanField(default=True)
    is_available = models.BooleanField(default=False)
    trained_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.version} ({self.architecture})"


class AdminActivityLog(models.Model):
    """Audit trail of administrative actions performed in EcoSort."""

    admin_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="admin_activity_logs",
    )
    action = models.CharField(max_length=120)
    target_type = models.CharField(max_length=80)
    target_id = models.CharField(max_length=120, blank=True)
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        actor = self.admin_user.username if self.admin_user else "system"
        return f"{actor}: {self.action} on {self.target_type}({self.target_id})"


class ClassificationErrorLog(models.Model):
    """Stores failed classification attempts for administrative diagnostics."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="classification_errors",
    )
    error_code = models.CharField(max_length=64)
    error_message = models.TextField()
    file_name = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveBigIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"[{self.error_code}] {self.error_message[:60]}"
