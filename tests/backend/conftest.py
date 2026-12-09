import io
import os
import sys
from pathlib import Path

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
for p in (str(REPO_ROOT), str(BACKEND_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("DB_ENGINE", "sqlite")


@pytest.fixture
def seed_categories(db):
    from django.core.management import call_command

    call_command("seed_ecosort")


@pytest.fixture
def create_user(db):
    from django.contrib.auth import get_user_model

    User = get_user_model()

    def _make(username="alice", email="alice@example.com", password="StrongPass123!", is_staff=False):
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name="Alice",
            last_name="Green",
            is_staff=is_staff,
        )
        return user

    return _make


@pytest.fixture
def api_client():
    from rest_framework.test import APIClient

    return APIClient()


@pytest.fixture
def make_test_image():
    def _make(filename="sample.jpg", fmt="JPEG", color=(40, 120, 75), size=(224, 224)):
        buf = io.BytesIO()
        img = Image.new("RGB", size, color=color)
        img.save(buf, format=fmt)
        buf.seek(0)
        mime = "image/jpeg" if fmt == "JPEG" else "image/png"
        return SimpleUploadedFile(filename, buf.read(), content_type=mime)

    return _make
