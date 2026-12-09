"""Analytics views backed strictly by real database records and real ML evaluation files."""

from __future__ import annotations

import json
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Avg, Count
from django.db.models.functions import TruncDate, TruncMonth, TruncWeek
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from classification.models import ClassificationRecord
from classification.serializers import ClassificationRecordSerializer
from common.models import AdminActivityLog, ClassificationErrorLog, ModelVersion
from common.permissions import IsAdminRole
from ml.inference.predictor import get_classifier_service
from waste_categories.models import WasteCategory

User = get_user_model()


def _get_cutoff(date_range: str | None):
    now = timezone.now()
    if date_range == "today":
        return now.replace(hour=0, minute=0, second=0, microsecond=0)
    if date_range == "7d":
        return now - timedelta(days=7)
    if date_range == "30d":
        return now - timedelta(days=30)
    return None


def _build_distribution(qs) -> tuple[dict[str, int], list[dict]]:
    categories = list(WasteCategory.objects.all().order_by("display_order", "name"))
    raw_counts = {
        row["predicted_category__name"]: row["count"]
        for row in qs.values("predicted_category__name").annotate(count=Count("id"))
    }
    total = sum(raw_counts.values())
    counts_map: dict[str, int] = {}
    distribution: list[dict] = []
    for cat in categories:
        c = raw_counts.get(cat.name, 0)
        counts_map[cat.name] = c
        distribution.append(
            {
                "category": cat.name,
                "slug": cat.slug,
                "count": c,
                "color_hex": cat.color_hex,
                "recyclable": cat.recyclable,
                "percentage": round((c / total) * 100.0, 1) if total > 0 else 0.0,
            }
        )
    return counts_map, distribution


def _build_trends(qs) -> dict:
    daily_rows = (
        qs.annotate(period=TruncDate("created_at"))
        .values("period")
        .annotate(count=Count("id"))
        .order_by("period")
    )
    weekly_rows = (
        qs.annotate(period=TruncWeek("created_at"))
        .values("period")
        .annotate(count=Count("id"))
        .order_by("period")
    )
    monthly_rows = (
        qs.annotate(period=TruncMonth("created_at"))
        .values("period")
        .annotate(count=Count("id"))
        .order_by("period")
    )
    return {
        "daily": [
            {"date": str(r["period"]), "count": r["count"]}
            for r in daily_rows
            if r["period"] is not None
        ],
        "weekly": [
            {"week": r["period"].strftime("%Y-%m-%d"), "count": r["count"]}
            for r in weekly_rows
            if r["period"] is not None
        ],
        "monthly": [
            {"month": r["period"].strftime("%Y-%m"), "count": r["count"]}
            for r in monthly_rows
            if r["period"] is not None
        ],
    }


def _load_json_if_exists(path: Path) -> dict | None:
    if path.exists():
        try:
            with open(path, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except Exception:  # noqa: BLE001
            return None
    return None


class PublicImpactView(APIView):
    """Public environmental impact statistics derived directly from the database."""

    permission_classes = (permissions.AllowAny,)

    def get(self, _request):
        qs = ClassificationRecord.objects.all()
        total = qs.count()
        counts_map, distribution = _build_distribution(qs)
        recyclable_count = qs.filter(predicted_category__recyclable=True).count()
        organic_count = counts_map.get("Organic Waste", 0)
        registered_users = User.objects.filter(is_active=True).count()
        avg_ms = qs.aggregate(avg_ms=Avg("processing_time_ms"))["avg_ms"]

        classifier = get_classifier_service()
        return Response(
            {
                "total_classifications": total,
                "recyclable_items_identified": recyclable_count,
                "organic_items_identified": organic_count,
                "registered_users": registered_users,
                "average_processing_ms": round(avg_ms, 1) if avg_ms is not None else None,
                "category_distribution": distribution,
                "model_available": classifier.is_available(),
            }
        )


class ModelInfoView(APIView):
    """Expose real trained model status, dataset audit summary, and test evaluation metrics."""

    permission_classes = (permissions.AllowAny,)

    def get(self, _request):
        classifier = get_classifier_service()
        is_available = classifier.is_available()
        metrics_path = Path(settings.ECOSORT_METRICS_PATH)
        model_dir = Path(settings.ECOSORT_MODEL_PATH).parent
        audit_path = Path(settings.REPO_ROOT) / "ml" / "datasets" / "dataset_audit.json"

        metrics = _load_json_if_exists(metrics_path)
        metadata = _load_json_if_exists(model_dir / "model_metadata.json")
        dataset_audit = _load_json_if_exists(audit_path)
        db_version = ModelVersion.objects.filter(is_active=True).first()

        return Response(
            {
                "model_available": is_available,
                "load_error": None if is_available else classifier.load_error,
                "model_version": classifier.model_version,
                "classes": classifier.class_names,
                "metadata": metadata,
                "evaluation_metrics": metrics,
                "dataset_audit": dataset_audit,
                "db_record": {
                    "version": db_version.version,
                    "architecture": db_version.architecture,
                    "trained_at": db_version.trained_at,
                }
                if db_version
                else None,
            }
        )


class UserDashboardAnalyticsView(APIView):
    """Authenticated user's personal dashboard statistics and charts."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        date_range = request.query_params.get("date_range", "all")
        qs = ClassificationRecord.objects.filter(user=request.user).select_related(
            "predicted_category", "predicted_category__recommendation"
        )
        cutoff = _get_cutoff(date_range)
        if cutoff is not None:
            qs = qs.filter(created_at__gte=cutoff)

        total = qs.count()
        counts_map, distribution = _build_distribution(qs)
        trends = _build_trends(qs)
        avg_conf = qs.aggregate(avg_conf=Avg("confidence_score"))["avg_conf"]

        most_frequent = None
        if total > 0:
            top_item = max(distribution, key=lambda d: d["count"])
            if top_item["count"] > 0:
                most_frequent = top_item["category"]

        recent = qs.order_by("-created_at")[:6]
        recent_serialized = ClassificationRecordSerializer(
            recent, many=True, context={"request": request}
        ).data

        return Response(
            {
                "date_range": date_range,
                "total_classifications": total,
                "plastic_count": counts_map.get("Plastic", 0),
                "metal_count": counts_map.get("Metal", 0),
                "paper_count": counts_map.get("Paper", 0),
                "glass_count": counts_map.get("Glass", 0),
                "organic_count": counts_map.get("Organic Waste", 0),
                "category_counts": counts_map,
                "category_distribution": distribution,
                "most_frequent_category": most_frequent,
                "average_confidence": round(avg_conf * 100.0, 2) if avg_conf is not None else 0.0,
                "trends": trends,
                "recent_activity": recent_serialized,
            }
        )


class AdminAnalyticsView(APIView):
    """System-wide analytics, error logs, user activity, and model status for administrators."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        date_range = request.query_params.get("date_range", "all")
        qs = ClassificationRecord.objects.select_related("user", "predicted_category")
        cutoff = _get_cutoff(date_range)
        if cutoff is not None:
            qs = qs.filter(created_at__gte=cutoff)

        total_classifications = qs.count()
        counts_map, distribution = _build_distribution(qs)
        trends = _build_trends(qs)
        avg_conf = qs.aggregate(avg_conf=Avg("confidence_score"))["avg_conf"]
        avg_ms = qs.aggregate(avg_ms=Avg("processing_time_ms"))["avg_ms"]

        most_frequent = None
        if total_classifications > 0:
            top_item = max(distribution, key=lambda d: d["count"])
            if top_item["count"] > 0:
                most_frequent = top_item["category"]

        total_users = User.objects.count()
        active_users = User.objects.filter(is_active=True).count()
        top_users = list(
            User.objects.annotate(classifications_count=Count("classifications"))
            .filter(classifications_count__gt=0)
            .order_by("-classifications_count")[:8]
            .values("id", "username", "email", "classifications_count")
        )

        classifier = get_classifier_service()
        recent_errors = list(
            ClassificationErrorLog.objects.select_related("user")
            .order_by("-created_at")[:25]
            .values(
                "id",
                "user__username",
                "error_code",
                "error_message",
                "file_name",
                "file_size",
                "created_at",
            )
        )
        recent_admin_logs = list(
            AdminActivityLog.objects.select_related("admin_user")
            .order_by("-created_at")[:20]
            .values(
                "id",
                "admin_user__username",
                "action",
                "target_type",
                "target_id",
                "details",
                "created_at",
            )
        )

        return Response(
            {
                "date_range": date_range,
                "total_classifications": total_classifications,
                "total_users": total_users,
                "active_users": active_users,
                "category_counts": counts_map,
                "category_distribution": distribution,
                "most_frequent_category": most_frequent,
                "average_confidence": round(avg_conf * 100.0, 2) if avg_conf is not None else 0.0,
                "average_processing_ms": round(avg_ms, 2) if avg_ms is not None else None,
                "trends": trends,
                "top_users": top_users,
                "model_status": {
                    "is_available": classifier.is_available(),
                    "version": classifier.model_version,
                    "load_error": classifier.load_error,
                },
                "error_count": ClassificationErrorLog.objects.count(),
                "recent_errors": recent_errors,
                "recent_admin_logs": recent_admin_logs,
            }
        )
