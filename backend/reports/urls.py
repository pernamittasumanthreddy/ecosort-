from django.urls import path
from reports.views import AdminReportCSVView, UserReportCSVView, UserReportJSONView

urlpatterns = [
    path("export/csv/", UserReportCSVView.as_view(), name="user-report-csv"),
    path("export/json/", UserReportJSONView.as_view(), name="user-report-json"),
    path("admin/export/csv/", AdminReportCSVView.as_view(), name="admin-report-csv"),
]
