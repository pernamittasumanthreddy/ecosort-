from django.conf import settings
from django.db import models

from waste_categories.models import WasteCategory


class DisposalRecommendation(models.Model):
    """Configurable disposal, recycling, safety, and environmental guidance per waste category."""

    category = models.OneToOneField(
        WasteCategory,
        on_delete=models.CASCADE,
        related_name="recommendation",
    )
    summary = models.TextField()
    instructions = models.JSONField(default=list)
    recycling_info = models.TextField()
    safety_precautions = models.TextField()
    environmental_benefits = models.TextField()
    composting_guide = models.TextField(blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_recommendations",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__display_order", "category__name"]

    def __str__(self) -> str:
        return f"Recommendation for {self.category.name}"
