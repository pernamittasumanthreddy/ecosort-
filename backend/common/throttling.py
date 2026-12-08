"""Custom DRF throttle scopes for EcoSort."""

from rest_framework.throttling import SimpleRateThrottle


class ClassifyRateThrottle(SimpleRateThrottle):
    """Rate limit image classification requests per user or client IP."""

    scope = "classify"

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            ident = f"user-{request.user.pk}"
        else:
            ident = self.get_ident(request)
        return self.cache_format % {"scope": self.scope, "ident": ident}
