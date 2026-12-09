from django.urls import path
from reports.views import (
    AdminAuditLogCSVView,
    AdminErrorLogCSVView,
    AdminReportCSVView,
    UserDataArchiveView,
    UserReportCSVView,
    UserReportJSONView,
)

urlpatterns = [
    path("export/csv/", UserReportCSVView.as_view(), name="user-report-csv"),
    path("export/json/", UserReportJSONView.as_view(), name="user-report-json"),
    path("export/archive/", UserDataArchiveView.as_view(), name="user-data-archive"),
    path("admin/export/csv/", AdminReportCSVView.as_view(), name="admin-report-csv"),
    path("admin/errors/csv/", AdminErrorLogCSVView.as_view(), name="admin-error-logs-csv"),
    path("admin/audit/csv/", AdminAuditLogCSVView.as_view(), name="admin-audit-logs-csv"),
]
