from rest_framework import serializers
from waste_categories.models import WasteCategory


class WasteCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = WasteCategory
        fields = (
            "id",
            "name",
            "slug",
            "description",
            "color_hex",
            "recyclable",
            "image_url",
            "display_order",
        )
