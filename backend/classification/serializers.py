from rest_framework import serializers

from classification.models import ClassificationRecord
from recommendations.serializers import DisposalRecommendationSerializer
from waste_categories.serializers import WasteCategorySerializer


class ClassifyUploadSerializer(serializers.Serializer):
    image = serializers.ImageField(required=True)
    capture_source = serializers.ChoiceField(
        choices=ClassificationRecord.SOURCE_CHOICES,
        default=ClassificationRecord.SOURCE_UPLOAD,
        required=False,
    )


class ClassificationFeedbackSerializer(serializers.Serializer):
    feedback_status = serializers.ChoiceField(
        choices=ClassificationRecord.FEEDBACK_CHOICES,
        required=True,
    )
    user_corrected_label = serializers.CharField(
        required=False, allow_blank=True, max_length=60
    )
    notes = serializers.CharField(required=False, allow_blank=True, max_length=300)


class ClassificationRecordSerializer(serializers.ModelSerializer):
    predicted_category = WasteCategorySerializer(read_only=True)
    recommendation = serializers.SerializerMethodField()
    confidence_percentage = serializers.FloatField(read_only=True)
    image_url = serializers.SerializerMethodField()
    username = serializers.SerializerMethodField()

    class Meta:
        model = ClassificationRecord
        fields = (
            "id",
            "username",
            "image",
            "image_url",
            "predicted_category",
            "predicted_label",
            "confidence_score",
            "confidence_percentage",
            "top_predictions",
            "processing_time_ms",
            "model_version_name",
            "capture_source",
            "feedback_status",
            "user_corrected_label",
            "notes",
            "recommendation",
            "created_at",
        )
        read_only_fields = fields

    def get_image_url(self, obj: ClassificationRecord) -> str | None:
        if not obj.image:
            return None
        request = self.context.get("request")
        url = obj.image.url
        return request.build_absolute_uri(url) if request else url

    def get_username(self, obj: ClassificationRecord) -> str:
        return obj.user.username if obj.user else "Guest"

    def get_recommendation(self, obj: ClassificationRecord):
        rec = getattr(obj.predicted_category, "recommendation", None)
        if rec is None:
            return None
        return DisposalRecommendationSerializer(rec).data
