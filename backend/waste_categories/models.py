from django.db import models


class WasteCategory(models.Model):
    """Canonical waste stream supported by the EcoSort ML classifier."""

    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=60, unique=True)
    description = models.TextField()
    color_hex = models.CharField(max_length=16, default="#245B45")
    recyclable = models.BooleanField(default=True)
    image_url = models.CharField(max_length=255, blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name_plural = "Waste categories"

    def __str__(self) -> str:
        return self.name
