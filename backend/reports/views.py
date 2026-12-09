"""CSV and JSON export endpoints for user and administrator classification reports."""

from __future__ import annotations

import csv
import io
import json
import zipfile
from datetime import timedelta

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions
from rest_framework.views import APIView

from classification.models import ClassificationRecord
from common.models import AdminActivityLog, ClassificationErrorLog
from common.permissions import IsAdminRole
from common.utils import log_admin_action


def _filter_records(qs, request):
    date_range = request.query_params.get("date_range")
    now = timezone.now()
    if date_range == "today":
        qs = qs.filter(created_at__gte=now.replace(hour=0, minute=0, second=0, microsecond=0))
    elif date_range == "7d":
        qs = qs.filter(created_at__gte=now - timedelta(days=7))
    elif date_range == "30d":
        qs = qs.filter(created_at__gte=now - timedelta(days=30))

    category = request.query_params.get("category")
    if category and category.lower() != "all":
        qs = qs.filter(predicted_category__slug__iexact=category) | qs.filter(
            predicted_category__name__iexact=category
        )
    return qs


def _build_csv_response(qs, filename: str, include_user: bool = False) -> HttpResponse:
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'

    writer = csv.writer(response)
    headers = [
        "Record ID",
        "Predicted Category",
        "Confidence (%)",
        "Processing Time (ms)",
        "Capture Source",
        "Feedback Status",
        "Model Version",
        "Image Path",
        "Created At (UTC)",
    ]
    if include_user:
        headers.insert(1, "Username")
        headers.insert(2, "User Email")
    writer.writerow(headers)

    for rec in qs.iterator(chunk_size=500):
        row = [
            rec.pk,
            rec.predicted_label,
            round(rec.confidence_score * 100.0, 2),
            rec.processing_time_ms,
            rec.capture_source,
            rec.feedback_status,
            rec.model_version_name,
            rec.image.name if rec.image else "",
            rec.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        ]
        if include_user:
            row.insert(1, rec.user.username if rec.user else "Guest")
            row.insert(2, rec.user.email if rec.user else "")
        writer.writerow(row)

    return response


class UserReportCSVView(APIView):
    """Export authenticated user's own classification records as CSV."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        qs = ClassificationRecord.objects.filter(user=request.user).select_related(
            "predicted_category"
        ).order_by("-created_at")
        qs = _filter_records(qs, request)
        return _build_csv_response(qs, "ecosort-classification-report.csv", include_user=False)


class UserReportJSONView(APIView):
    """Export authenticated user's classification records as structured JSON."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        qs = ClassificationRecord.objects.filter(user=request.user).select_related(
            "predicted_category"
        ).order_by("-created_at")
        qs = _filter_records(qs, request)
        items = [
            {
                "id": rec.pk,
                "predicted_category": rec.predicted_label,
                "confidence_percentage": round(rec.confidence_score * 100.0, 2),
                "top_predictions": rec.top_predictions,
                "processing_time_ms": rec.processing_time_ms,
                "capture_source": rec.capture_source,
                "feedback_status": rec.feedback_status,
                "user_corrected_label": rec.user_corrected_label,
                "notes": rec.notes,
                "model_version": rec.model_version_name,
                "created_at": rec.created_at.isoformat(),
            }
            for rec in qs.iterator(chunk_size=500)
        ]
        payload = {
            "exported_at": timezone.now().isoformat(),
            "username": request.user.username,
            "total_records": len(items),
            "records": items,
        }
        response = HttpResponse(
            json.dumps(payload, indent=2),
            content_type="application/json; charset=utf-8",
        )
        response["Content-Disposition"] = 'attachment; filename="ecosort-classification-report.json"'
        return response


class UserDataArchiveView(APIView):
    """Export the authenticated user's profile and classification history as a ZIP archive."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        user = request.user
        profile = getattr(user, "profile", None)
        profile_payload = {
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "date_joined": user.date_joined.isoformat(),
            "role": profile.role if profile else "user",
            "organization": profile.organization if profile else "",
            "location": profile.location if profile else "",
            "bio": profile.bio if profile else "",
        }

        qs = (
            ClassificationRecord.objects.filter(user=user)
            .select_related("predicted_category")
            .order_by("-created_at")
        )
        records_json = []
        csv_buf = io.StringIO()
        writer = csv.writer(csv_buf)
        writer.writerow(
            [
                "Record ID",
                "Predicted Category",
                "Confidence (%)",
                "Processing Time (ms)",
                "Capture Source",
                "Feedback Status",
                "Notes",
                "Created At (UTC)",
            ]
        )
        for rec in qs.iterator(chunk_size=500):
            conf_pct = round(rec.confidence_score * 100.0, 2)
            records_json.append(
                {
                    "id": rec.pk,
                    "predicted_category": rec.predicted_label,
                    "confidence_percentage": conf_pct,
                    "top_predictions": rec.top_predictions,
                    "processing_time_ms": rec.processing_time_ms,
                    "capture_source": rec.capture_source,
                    "feedback_status": rec.feedback_status,
                    "user_corrected_label": rec.user_corrected_label,
                    "notes": rec.notes,
                    "model_version": rec.model_version_name,
                    "created_at": rec.created_at.isoformat(),
                }
            )
            writer.writerow(
                [
                    rec.pk,
                    rec.predicted_label,
                    conf_pct,
                    rec.processing_time_ms,
                    rec.capture_source,
                    rec.feedback_status,
                    rec.notes,
                    rec.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                ]
            )

        zip_buf = io.BytesIO()
        with zipfile.ZipFile(zip_buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("profile.json", json.dumps(profile_payload, indent=2))
            zf.writestr("classifications.json", json.dumps(records_json, indent=2))
            zf.writestr("classifications.csv", csv_buf.getvalue())

        zip_buf.seek(0)
        response = HttpResponse(zip_buf.read(), content_type="application/zip")
        response["Content-Disposition"] = (
            f'attachment; filename="ecosort-data-{user.username}.zip"'
        )
        return response


class AdminReportCSVView(APIView):
    """Export all system classification records as CSV for authorized administrators."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        qs = ClassificationRecord.objects.select_related(
            "user", "predicted_category"
        ).order_by("-created_at")
        qs = _filter_records(qs, request)
        log_admin_action(
            request,
            action="export_csv_report",
            target_type="ClassificationRecord",
            target_id="all",
            details={"date_range": request.query_params.get("date_range", "all")},
        )
        return _build_csv_response(qs, "ecosort-admin-classifications.csv", include_user=True)


class AdminErrorLogCSVView(APIView):
    """Export classification error logs as CSV for authorized administrators."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="ecosort-error-logs.csv"'

        writer = csv.writer(response)
        writer.writerow(
            ["Log ID", "Username", "Error Code", "Error Message", "File Name", "File Size (Bytes)", "Created At (UTC)"]
        )
        qs = ClassificationErrorLog.objects.select_related("user").order_by("-created_at")
        for err in qs.iterator(chunk_size=500):
            writer.writerow(
                [
                    err.pk,
                    err.user.username if err.user else "Guest",
                    err.error_code,
                    err.error_message,
                    err.file_name,
                    err.file_size if err.file_size is not None else "",
                    err.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                ]
            )

        log_admin_action(
            request,
            action="export_error_logs_csv",
            target_type="ClassificationErrorLog",
            target_id="all",
        )
        return response


class AdminAuditLogCSVView(APIView):
    """Export administrative activity audit trail as CSV."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="ecosort-admin-audit-logs.csv"'

        writer = csv.writer(response)
        writer.writerow(
            ["Audit ID", "Admin User", "Action", "Target Type", "Target ID", "Details", "IP Address", "Created At (UTC)"]
        )
        qs = AdminActivityLog.objects.select_related("admin_user").order_by("-created_at")
        for log in qs.iterator(chunk_size=500):
            writer.writerow(
                [
                    log.pk,
                    log.admin_user.username if log.admin_user else "system",
                    log.action,
                    log.target_type,
                    log.target_id,
                    json.dumps(log.details),
                    log.ip_address or "",
                    log.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                ]
            )

        log_admin_action(
            request,
            action="export_audit_logs_csv",
            target_type="AdminActivityLog",
            target_id="all",
        )
        return response
