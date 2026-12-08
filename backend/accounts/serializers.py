"""Serializers for authentication, profile management, and admin user administration."""

from __future__ import annotations

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from accounts.models import UserProfile

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ("role", "organization", "location", "bio", "created_at", "updated_at")
        read_only_fields = ("role", "created_at", "updated_at")


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "is_active",
            "is_staff",
            "date_joined",
            "role",
            "profile",
        )
        read_only_fields = ("id", "is_active", "is_staff", "date_joined", "role")

    def get_role(self, obj) -> str:
        if obj.is_staff or obj.is_superuser:
            return UserProfile.ROLE_ADMIN
        profile = getattr(obj, "profile", None)
        return profile.role if profile else UserProfile.ROLE_USER


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, style={"input_type": "password"})
    password_confirm = serializers.CharField(write_only=True, required=True, style={"input_type": "password"})
    organization = serializers.CharField(required=False, allow_blank=True, max_length=120)
    location = serializers.CharField(required=False, allow_blank=True, max_length=120)

    class Meta:
        model = User
        fields = (
            "username",
            "email",
            "first_name",
            "last_name",
            "password",
            "password_confirm",
            "organization",
            "location",
        )

    def validate_email(self, value: str) -> str:
        email = value.strip().lower()
        if not email:
            raise serializers.ValidationError("Email address is required.")
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate_username(self, value: str) -> str:
        username = value.strip()
        if len(username) < 3:
            raise serializers.ValidationError("Username must be at least 3 characters.")
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError("This username is already taken.")
        return username

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        organization = validated_data.pop("organization", "").strip()
        location = validated_data.pop("location", "").strip()
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            first_name=validated_data.get("first_name", "").strip(),
            last_name=validated_data.get("last_name", "").strip(),
            password=password,
        )
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.organization = organization
        profile.location = location
        profile.save(update_fields=["organization", "location"])
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Allow authentication using either username or email address."""

    def validate(self, attrs):
        identifier = attrs.get(self.username_field, "").strip()
        password = attrs.get("password", "")

        if "@" in identifier:
            matched_user = User.objects.filter(email__iexact=identifier).first()
            if matched_user:
                attrs[self.username_field] = matched_user.username

        user = authenticate(
            request=self.context.get("request"),
            username=attrs.get(self.username_field),
            password=password,
        )
        if not user:
            raise serializers.ValidationError(
                {"detail": "Invalid username/email or password."}
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"detail": "This account has been deactivated. Please contact an administrator."}
            )

        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class ProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    email = serializers.EmailField(required=False)
    organization = serializers.CharField(required=False, allow_blank=True, max_length=120)
    location = serializers.CharField(required=False, allow_blank=True, max_length=120)
    bio = serializers.CharField(required=False, allow_blank=True, max_length=600)

    def validate_email(self, value: str) -> str:
        email = value.strip().lower()
        user = self.context["request"].user
        if User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
            raise serializers.ValidationError("This email address is already in use.")
        return email

    def update(self, instance, validated_data):
        for field in ("first_name", "last_name", "email"):
            if field in validated_data:
                setattr(instance, field, validated_data[field].strip())
        instance.save()

        profile, _ = UserProfile.objects.get_or_create(user=instance)
        for field in ("organization", "location", "bio"):
            if field in validated_data:
                setattr(profile, field, validated_data[field].strip())
        profile.save()
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(write_only=True, required=True)
    new_password_confirm = serializers.CharField(write_only=True, required=True)

    def validate_current_password(self, value: str) -> str:
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError({"new_password_confirm": "New passwords do not match."})
        validate_password(attrs["new_password"], user=self.context["request"].user)
        return attrs


class AdminUserSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(
        choices=UserProfile.ROLE_CHOICES,
        source="profile.role",
        required=False,
    )
    organization = serializers.CharField(source="profile.organization", required=False, allow_blank=True)
    location = serializers.CharField(source="profile.location", required=False, allow_blank=True)
    classification_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "is_active",
            "is_staff",
            "date_joined",
            "last_login",
            "role",
            "organization",
            "location",
            "classification_count",
        )
        read_only_fields = ("id", "username", "date_joined", "last_login", "classification_count")

    def update(self, instance, validated_data):
        profile_data = validated_data.pop("profile", {})
        for attr, val in validated_data.items():
            setattr(instance, attr, val)

        if "role" in profile_data:
            new_role = profile_data["role"]
            instance.is_staff = new_role == UserProfile.ROLE_ADMIN
        instance.save()

        profile, _ = UserProfile.objects.get_or_create(user=instance)
        for attr, val in profile_data.items():
            setattr(profile, attr, val)
        profile.save()
        return instance
