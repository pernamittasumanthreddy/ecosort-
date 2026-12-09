from django.urls import path

from classification.views import (
    AdminClassificationListView,
    ClassifyImageView,
    HistoryDetailView,
    HistoryListView,
)

urlpatterns = [
    path("classify/", ClassifyImageView.as_view(), name="classify-image"),
    path("history/", HistoryListView.as_view(), name="history-list"),
    path("history/<int:pk>/", HistoryDetailView.as_view(), name="history-detail"),
    path("admin/classifications/", AdminClassificationListView.as_view(), name="admin-classification-list"),
]
