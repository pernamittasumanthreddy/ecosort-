import pytest


@pytest.mark.django_db
def test_register_login_profile_and_password_change(api_client):
    # Register
    reg_res = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "eco_user",
            "email": "eco@example.com",
            "first_name": "Eco",
            "last_name": "Sorter",
            "password": "SafePassword123!",
            "password_confirm": "SafePassword123!",
            "organization": "Green Campus",
            "location": "Portland",
        },
        format="json",
    )
    assert reg_res.status_code == 201
    assert "access" in reg_res.data
    assert "refresh" in reg_res.data
    assert reg_res.data["user"]["username"] == "eco_user"

    # Duplicate email fails
    dup_res = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "eco_user_2",
            "email": "eco@example.com",
            "password": "SafePassword123!",
            "password_confirm": "SafePassword123!",
        },
        format="json",
    )
    assert dup_res.status_code == 400

    # Login by email
    login_res = api_client.post(
        "/api/v1/auth/login/",
        {"username": "eco@example.com", "password": "SafePassword123!"},
        format="json",
    )
    assert login_res.status_code == 200
    access = login_res.data["access"]
    refresh = login_res.data["refresh"]

    # Profile GET & PATCH
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    prof_res = api_client.get("/api/v1/auth/profile/")
    assert prof_res.status_code == 200
    assert prof_res.data["profile"]["organization"] == "Green Campus"

    patch_res = api_client.patch(
        "/api/v1/auth/profile/",
        {"location": "Seattle", "bio": "Zero waste volunteer"},
        format="json",
    )
    assert patch_res.status_code == 200
    assert patch_res.data["profile"]["location"] == "Seattle"

    # Change Password
    pw_res = api_client.post(
        "/api/v1/auth/change-password/",
        {
            "current_password": "SafePassword123!",
            "new_password": "EvenNewerPassword456!",
            "new_password_confirm": "EvenNewerPassword456!",
        },
        format="json",
    )
    assert pw_res.status_code == 200

    # Logout blacklists refresh
    out_res = api_client.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
    assert out_res.status_code == 200
