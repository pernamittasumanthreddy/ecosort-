from rest_framework import serializers
from recommendations.models import DisposalRecommendation
from waste_categories.serializers import WasteCategorySerializer


class DisposalRecommendationSerializer(serializers.ModelSerializer):
    category = WasteCategorySerializer(read_only=True)
    category_id = serializers.IntegerField(source="category.id", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)

    class Meta:
        model = DisposalRecommendation
        fields = (
            "id",
            "category",
            "category_id",
            "category_name",
            "category_slug",
            "summary",
            "instructions",
            "recycling_info",
            "safety_precautions",
            "environmental_benefits",
            "composting_guide",
            "updated_at",
        )
        read_only_fields = ("id", "category", "category_id", "category_name", "category_slug", "updated_at")
