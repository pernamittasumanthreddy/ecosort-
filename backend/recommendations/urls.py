from django.urls import path
from recommendations.views import (
    AdminRecommendationUpdateView,
    RecommendationDetailBySlugView,
    RecommendationListView,
)

urlpatterns = [
    path("", RecommendationListView.as_view(), name="recommendation-list"),
    path("category/<slug:slug>/", RecommendationDetailBySlugView.as_view(), name="recommendation-by-slug"),
    path("admin/<int:pk>/", AdminRecommendationUpdateView.as_view(), name="admin-recommendation-detail"),
]
