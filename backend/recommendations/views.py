from rest_framework import generics, permissions

from common.permissions import IsAdminRole
from common.utils import log_admin_action
from recommendations.models import DisposalRecommendation
from recommendations.serializers import DisposalRecommendationSerializer


class RecommendationListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    queryset = DisposalRecommendation.objects.select_related("category").all()
    serializer_class = DisposalRecommendationSerializer
    pagination_class = None


class RecommendationDetailBySlugView(generics.RetrieveAPIView):
    permission_classes = (permissions.AllowAny,)
    queryset = DisposalRecommendation.objects.select_related("category").all()
    serializer_class = DisposalRecommendationSerializer
    lookup_field = "category__slug"
    lookup_url_kwarg = "slug"


class AdminRecommendationUpdateView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsAdminRole,)
    queryset = DisposalRecommendation.objects.select_related("category").all()
    serializer_class = DisposalRecommendationSerializer

    def perform_update(self, serializer):
        instance = serializer.save(updated_by=self.request.user)
        log_admin_action(
            self.request,
            action="update_recommendation",
            target_type="DisposalRecommendation",
            target_id=instance.pk,
            details={"category": instance.category.name},
        )
