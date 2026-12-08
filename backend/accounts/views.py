"""Views for user registration, JWT auth, profile management, and admin user controls."""

from django.contrib.auth import get_user_model
from django.db.models import Count
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from accounts.serializers import (
    AdminUserSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)
from common.permissions import IsAdminRole
from common.utils import log_admin_action

User = get_user_model()


class RegisterView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = CustomTokenObtainPairSerializer


class RefreshTokenView(TokenRefreshView):
    permission_classes = (permissions.AllowAny,)


class LogoutView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"detail": "Refresh token is required to log out."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except Exception:  # noqa: BLE001
            return Response(
                {"detail": "Invalid or expired refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            instance=request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data)


class ChangePasswordView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save()
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)


class AdminUserListView(generics.ListAPIView):
    permission_classes = (IsAdminRole,)
    serializer_class = AdminUserSerializer
    search_fields = ("username", "email", "first_name", "last_name", "profile__organization")
    ordering_fields = ("date_joined", "username", "classification_count")

    def get_queryset(self):
        return (
            User.objects.select_related("profile")
            .annotate(classification_count=Count("classifications"))
            .order_by("-date_joined")
        )


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (IsAdminRole,)
    serializer_class = AdminUserSerializer

    def get_queryset(self):
        return User.objects.select_related("profile").annotate(
            classification_count=Count("classifications")
        )

    def perform_update(self, serializer):
        target = serializer.instance
        if target == self.request.user and serializer.validated_data.get("is_active") is False:
            from rest_framework.exceptions import ValidationError

            raise ValidationError({"is_active": "Administrators cannot deactivate their own account."})
        updated = serializer.save()
        log_admin_action(
            self.request,
            action="update_user",
            target_type="User",
            target_id=updated.pk,
            details={"is_active": updated.is_active, "is_staff": updated.is_staff},
        )

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        if target == request.user:
            return Response(
                {"detail": "Administrators cannot delete their own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        target_id = target.pk
        username = target.username
        self.perform_destroy(target)
        log_admin_action(
            request,
            action="delete_user",
            target_type="User",
            target_id=target_id,
            details={"username": username},
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
