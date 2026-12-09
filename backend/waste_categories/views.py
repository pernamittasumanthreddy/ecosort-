from rest_framework import generics, permissions
from waste_categories.models import WasteCategory
from waste_categories.serializers import WasteCategorySerializer


class WasteCategoryListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    queryset = WasteCategory.objects.all()
    serializer_class = WasteCategorySerializer
    pagination_class = None


class WasteCategoryDetailView(generics.RetrieveAPIView):
    permission_classes = (permissions.AllowAny,)
    queryset = WasteCategory.objects.all()
    serializer_class = WasteCategorySerializer
    lookup_field = "slug"
