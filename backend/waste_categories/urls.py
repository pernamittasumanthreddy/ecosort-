from django.urls import path
from waste_categories.views import WasteCategoryDetailView, WasteCategoryListView

urlpatterns = [
    path("", WasteCategoryListView.as_view(), name="waste-category-list"),
    path("<slug:slug>/", WasteCategoryDetailView.as_view(), name="waste-category-detail"),
]
