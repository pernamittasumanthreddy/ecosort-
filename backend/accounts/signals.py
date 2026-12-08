"""Signals to automatically create and sync UserProfile for User records."""

from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from accounts.models import UserProfile

User = get_user_model()


@receiver(post_save, sender=User)
def ensure_user_profile(sender, instance, created, **kwargs) -> None:
    if created:
        role = UserProfile.ROLE_ADMIN if (instance.is_staff or instance.is_superuser) else UserProfile.ROLE_USER
        UserProfile.objects.get_or_create(user=instance, defaults={"role": role})
    else:
        profile, _ = UserProfile.objects.get_or_create(user=instance)
        if (instance.is_staff or instance.is_superuser) and profile.role != UserProfile.ROLE_ADMIN:
            profile.role = UserProfile.ROLE_ADMIN
            profile.save(update_fields=["role"])
