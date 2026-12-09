from django.urls import path

from classification.views import (
    AdminClassificationListView,
    BatchClassifyView,
    ClassifyImageView,
    HistoryDetailView,
    HistoryFeedbackView,
    HistoryListView,
)

urlpatterns = [
    path("classify/", ClassifyImageView.as_view(), name="classify-image"),
    path("classify/batch/", BatchClassifyView.as_view(), name="classify-batch"),
    path("history/", HistoryListView.as_view(), name="history-list"),
    path("history/<int:pk>/", HistoryDetailView.as_view(), name="history-detail"),
    path("history/<int:pk>/feedback/", HistoryFeedbackView.as_view(), name="history-feedback"),
    path("admin/classifications/", AdminClassificationListView.as_view(), name="admin-classification-list"),
]
