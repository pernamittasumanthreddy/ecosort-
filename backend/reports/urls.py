from django.urls import path
from reports.views import AdminReportCSVView, UserReportCSVView

urlpatterns = [
    path("export/csv/", UserReportCSVView.as_view(), name="user-report-csv"),
    path("admin/export/csv/", AdminReportCSVView.as_view(), name="admin-report-csv"),
]
