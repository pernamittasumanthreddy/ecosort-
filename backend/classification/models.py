from django.conf import settings
from django.db import models

from common.models import ModelVersion
from waste_categories.models import WasteCategory


class ClassificationRecord(models.Model):
    """Stores each ML waste classification inference and linked image."""

    SOURCE_UPLOAD = "upload"
    SOURCE_CAMERA = "camera"
    SOURCE_CHOICES = [
        (SOURCE_UPLOAD, "File Upload"),
        (SOURCE_CAMERA, "Camera Capture"),
    ]

    FEEDBACK_UNREVIEWED = "unreviewed"
    FEEDBACK_ACCURATE = "accurate"
    FEEDBACK_INCORRECT = "incorrect"
    FEEDBACK_CHOICES = [
        (FEEDBACK_UNREVIEWED, "Unreviewed"),
        (FEEDBACK_ACCURATE, "Confirmed Accurate"),
        (FEEDBACK_INCORRECT, "Flagged Misclassification"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="classifications",
    )
    image = models.ImageField(upload_to="classifications/%Y/%m/%d/")
    predicted_category = models.ForeignKey(
        WasteCategory,
        on_delete=models.PROTECT,
        related_name="classification_records",
    )
    predicted_label = models.CharField(max_length=60, db_index=True)
    confidence_score = models.FloatField()
    top_predictions = models.JSONField(default=list)
    processing_time_ms = models.FloatField()
    model_version = models.ForeignKey(
        ModelVersion,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="classification_records",
    )
    model_version_name = models.CharField(max_length=64, default="mobilenetv2-v1.0")
    capture_source = models.CharField(
        max_length=20,
        choices=SOURCE_CHOICES,
        default=SOURCE_UPLOAD,
    )
    feedback_status = models.CharField(
        max_length=20,
        choices=FEEDBACK_CHOICES,
        default=FEEDBACK_UNREVIEWED,
    )
    user_corrected_label = models.CharField(max_length=60, blank=True)
    notes = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["predicted_category", "-created_at"]),
        ]

    @property
    def confidence_percentage(self) -> float:
        return round(self.confidence_score * 100.0, 2)

    def __str__(self) -> str:
        owner = self.user.username if self.user else "guest"
        return f"{owner}: {self.predicted_label} ({self.confidence_percentage}%)"
