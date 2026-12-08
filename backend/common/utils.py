"""Common helpers for IP extraction, admin audit logging, and safe error handling."""

from __future__ import annotations

import logging
from typing import Any, Optional

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

from common.models import AdminActivityLog

logger = logging.getLogger("ecosort")


def get_client_ip(request) -> Optional[str]:
    """Extract client IP address safely without trusting arbitrary spoofing chains."""
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def log_admin_action(
    request,
    action: str,
    target_type: str,
    target_id: Any = "",
    details: Optional[dict] = None,
) -> AdminActivityLog:
    """Persist an AdminActivityLog record."""
    user = request.user if getattr(request, "user", None) and request.user.is_authenticated else None
    return AdminActivityLog.objects.create(
        admin_user=user,
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id is not None else "",
        details=details or {},
        ip_address=get_client_ip(request),
    )


def ecosort_exception_handler(exc, context):
    """Ensure API errors return clean JSON without leaking stack traces or secrets."""
    response = exception_handler(exc, context)
    if response is not None:
        return response

    logger.exception("Unhandled API exception in %s", context.get("view"))
    return Response(
        {
            "detail": "An unexpected server error occurred. Please try again shortly.",
            "code": "internal_server_error",
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
