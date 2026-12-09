"""Views for real ML waste classification, batch sorting, feedback, and private history."""

from __future__ import annotations

import uuid
from collections import Counter
from datetime import timedelta
from pathlib import Path

from django.core.files.base import ContentFile
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from classification.models import ClassificationRecord
from classification.serializers import (
    ClassificationFeedbackSerializer,
    ClassificationRecordSerializer,
)
from classification.validators import validate_uploaded_image
from common.models import ClassificationErrorLog, ModelVersion
from common.permissions import IsAdminRole
from common.throttling import ClassifyRateThrottle
from ml.inference.predictor import (
    InvalidImageError,
    ModelUnavailableError,
    get_classifier_service,
)
from waste_categories.models import WasteCategory

MAX_BATCH_IMAGES = 10


def _date_cutoff(date_range: str | None):
    now = timezone.now()
    if date_range == "today":
        return now.replace(hour=0, minute=0, second=0, microsecond=0)
    if date_range == "7d":
        return now - timedelta(days=7)
    if date_range == "30d":
        return now - timedelta(days=30)
    return None


def _classify_single_file(uploaded_file, capture_source: str, user, request):
    """Validate and run real ML inference on one uploaded file. Returns (record_dict, error_dict)."""
    file_name = getattr(uploaded_file, "name", "") if uploaded_file else ""
    file_size = getattr(uploaded_file, "size", None) if uploaded_file else None

    try:
        raw_bytes, _mime = validate_uploaded_image(uploaded_file)
    except Exception as exc:  # noqa: BLE001
        detail = getattr(exc, "detail", str(exc))
        msg = detail[0] if isinstance(detail, list) and detail else str(detail)
        ClassificationErrorLog.objects.create(
            user=user,
            error_code="invalid_image",
            error_message=msg,
            file_name=file_name[:255],
            file_size=file_size,
        )
        return None, {
            "file_name": file_name,
            "detail": msg,
            "code": "invalid_image",
            "status_code": status.HTTP_400_BAD_REQUEST,
        }

    classifier = get_classifier_service()
    try:
        prediction = classifier.predict(raw_bytes, top_k=3)
    except ModelUnavailableError as exc:
        ClassificationErrorLog.objects.create(
            user=user,
            error_code="model_unavailable",
            error_message=str(exc),
            file_name=file_name[:255],
            file_size=file_size,
        )
        return None, {
            "file_name": file_name,
            "detail": "The classification model is currently unavailable. Please contact an administrator or check model setup.",
            "code": "model_unavailable",
            "reason": str(exc),
            "status_code": status.HTTP_503_SERVICE_UNAVAILABLE,
        }
    except InvalidImageError as exc:
        ClassificationErrorLog.objects.create(
            user=user,
            error_code="decode_error",
            error_message=str(exc),
            file_name=file_name[:255],
            file_size=file_size,
        )
        return None, {
            "file_name": file_name,
            "detail": str(exc),
            "code": "decode_error",
            "status_code": status.HTTP_400_BAD_REQUEST,
        }

    category = WasteCategory.objects.filter(name__iexact=prediction.predicted_class).first()
    if category is None:
        category = WasteCategory.objects.first()
        if category is None:
            return None, {
                "file_name": file_name,
                "detail": "Waste categories are not configured in the database. Run seed_ecosort.",
                "code": "categories_missing",
                "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR,
            }

    model_obj = ModelVersion.objects.filter(version=prediction.model_version).first()
    ext = Path(file_name).suffix.lower() or ".jpg"
    safe_filename = f"{uuid.uuid4().hex}{ext}"

    record = ClassificationRecord(
        user=user,
        predicted_category=category,
        predicted_label=prediction.predicted_class,
        confidence_score=prediction.confidence,
        top_predictions=prediction.top_predictions,
        processing_time_ms=prediction.processing_time_ms,
        model_version=model_obj,
        model_version_name=prediction.model_version,
        capture_source=capture_source,
    )
    record.image.save(safe_filename, ContentFile(raw_bytes), save=True)

    serializer = ClassificationRecordSerializer(record, context={"request": request})
    payload = dict(serializer.data)
    payload["saved_to_history"] = bool(user is not None)
    payload["file_name"] = file_name
    return payload, None


class ClassifyImageView(APIView):
    """Classify an uploaded or camera-captured waste image using the local MobileNetV2 model."""

    permission_classes = (permissions.AllowAny,)
    parser_classes = (MultiPartParser, FormParser)
    throttle_classes = (ClassifyRateThrottle,)

    def post(self, request):
        uploaded_file = request.FILES.get("image")
        capture_source = request.data.get("capture_source", ClassificationRecord.SOURCE_UPLOAD)
        if capture_source not in {
            ClassificationRecord.SOURCE_UPLOAD,
            ClassificationRecord.SOURCE_CAMERA,
        }:
            capture_source = ClassificationRecord.SOURCE_UPLOAD

        user = request.user if request.user.is_authenticated else None
        payload, err = _classify_single_file(uploaded_file, capture_source, user, request)
        if err is not None:
            err_code = err.pop("status_code", status.HTTP_400_BAD_REQUEST)
            return Response(err, status=err_code)
        return Response(payload, status=status.HTTP_201_CREATED)


class BatchClassifyView(APIView):
    """Classify up to 10 waste images in a single batch audit request."""

    permission_classes = (permissions.AllowAny,)
    parser_classes = (MultiPartParser, FormParser)
    throttle_classes = (ClassifyRateThrottle,)

    def post(self, request):
        files = request.FILES.getlist("images")
        if not files:
            return Response(
                {"detail": "Please attach at least one image under the 'images' field.", "code": "no_images"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(files) > MAX_BATCH_IMAGES:
            return Response(
                {"detail": f"Maximum {MAX_BATCH_IMAGES} images allowed per batch.", "code": "batch_limit_exceeded"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user if request.user.is_authenticated else None
        results = []
        errors = []
        summary_counts: Counter[str] = Counter()

        for f in files:
            payload, err = _classify_single_file(
                f, ClassificationRecord.SOURCE_UPLOAD, user, request
            )
            if err is not None:
                if err.get("code") == "model_unavailable":
                    err_status = err.pop("status_code", status.HTTP_503_SERVICE_UNAVAILABLE)
                    return Response(err, status=err_status)
                err.pop("status_code", None)
                errors.append(err)
            elif payload is not None:
                results.append(payload)
                summary_counts[payload["predicted_label"]] += 1

        response_status = (
            status.HTTP_201_CREATED if results else status.HTTP_400_BAD_REQUEST
        )
        return Response(
            {
                "total_submitted": len(files),
                "processed_count": len(results),
                "error_count": len(errors),
                "category_summary": dict(summary_counts),
                "results": results,
                "errors": errors,
            },
            status=response_status,
        )


class HistoryListView(generics.ListAPIView):
    """List, search, and filter the authenticated user's private classification history."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = ClassificationRecordSerializer
    search_fields = ("predicted_label", "predicted_category__name", "notes")
    ordering_fields = ("created_at", "confidence_score", "processing_time_ms")

    def get_queryset(self):
        qs = (
            ClassificationRecord.objects.filter(user=self.request.user)
            .select_related("predicted_category", "predicted_category__recommendation")
            .order_by("-created_at")
        )
        category_param = self.request.query_params.get("category")
        if category_param and category_param.lower() != "all":
            qs = qs.filter(predicted_category__slug__iexact=category_param) | qs.filter(
                predicted_category__name__iexact=category_param
            )

        date_range = self.request.query_params.get("date_range")
        cutoff = _date_cutoff(date_range)
        if cutoff is not None:
            qs = qs.filter(created_at__gte=cutoff)

        source_param = self.request.query_params.get("capture_source")
        if source_param in {ClassificationRecord.SOURCE_UPLOAD, ClassificationRecord.SOURCE_CAMERA}:
            qs = qs.filter(capture_source=source_param)

        return qs


class HistoryDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve or delete a single classification record owned by the authenticated user."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = ClassificationRecordSerializer

    def get_queryset(self):
        return ClassificationRecord.objects.filter(user=self.request.user).select_related(
            "predicted_category", "predicted_category__recommendation"
        )

    def perform_destroy(self, instance: ClassificationRecord) -> None:
        if instance.image:
            instance.image.delete(save=False)
        instance.delete()


class HistoryFeedbackView(APIView):
    """Allow an authenticated user to mark a record accurate or flag a misclassification."""

    permission_classes = (permissions.IsAuthenticated,)

    def patch(self, request, pk: int):
        record = (
            ClassificationRecord.objects.filter(user=request.user, pk=pk)
            .select_related("predicted_category", "predicted_category__recommendation")
            .first()
        )
        if record is None:
            return Response({"detail": "Classification record not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = ClassificationFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        record.feedback_status = serializer.validated_data["feedback_status"]
        record.user_corrected_label = serializer.validated_data.get("user_corrected_label", "").strip()
        record.notes = serializer.validated_data.get("notes", "").strip()
        record.save(update_fields=["feedback_status", "user_corrected_label", "notes"])

        return Response(
            ClassificationRecordSerializer(record, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class AdminClassificationListView(generics.ListAPIView):
    """Administrative endpoint to inspect all classification records across users."""

    permission_classes = (IsAdminRole,)
    serializer_class = ClassificationRecordSerializer
    search_fields = ("predicted_label", "user__username", "user__email", "user_corrected_label")
    ordering_fields = ("created_at", "confidence_score")

    def get_queryset(self):
        qs = ClassificationRecord.objects.select_related(
            "user", "predicted_category", "predicted_category__recommendation"
        ).order_by("-created_at")

        category_param = self.request.query_params.get("category")
        if category_param and category_param.lower() != "all":
            qs = qs.filter(predicted_category__slug__iexact=category_param)

        date_range = self.request.query_params.get("date_range")
        cutoff = _date_cutoff(date_range)
        if cutoff is not None:
            qs = qs.filter(created_at__gte=cutoff)

        feedback_param = self.request.query_params.get("feedback_status")
        if feedback_param in {
            ClassificationRecord.FEEDBACK_UNREVIEWED,
            ClassificationRecord.FEEDBACK_ACCURATE,
            ClassificationRecord.FEEDBACK_INCORRECT,
        }:
            qs = qs.filter(feedback_status=feedback_param)
        return qs
