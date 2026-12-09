from django.urls import path

from analytics.views import (
    AdminAnalyticsView,
    ModelInfoView,
    PublicImpactView,
    UserDashboardAnalyticsView,
)

urlpatterns = [
    path("impact/", PublicImpactView.as_view(), name="public-impact"),
    path("model-info/", ModelInfoView.as_view(), name="model-info"),
    path("dashboard/analytics/", UserDashboardAnalyticsView.as_view(), name="user-dashboard-analytics"),
    path("admin/analytics/", AdminAnalyticsView.as_view(), name="admin-analytics"),
]
