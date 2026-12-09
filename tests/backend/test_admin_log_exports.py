import pytest

from common.models import AdminActivityLog, ClassificationErrorLog


@pytest.mark.django_db
def test_admin_error_and_audit_log_csv_exports(api_client, create_user):
    regular = create_user(username="std_log", email="std_log@example.com", is_staff=False)
    admin = create_user(username="adm_log", email="adm_log@example.com", is_staff=True)

    ClassificationErrorLog.objects.create(
        user=regular,
        error_code="invalid_image",
        error_message="Corrupt JPEG stream",
        file_name="broken.jpg",
        file_size=128,
    )
    AdminActivityLog.objects.create(
        admin_user=admin,
        action="update_user",
        target_type="User",
        target_id=str(regular.pk),
        details={"is_active": True},
    )

    api_client.force_authenticate(user=regular)
    assert api_client.get("/api/v1/reports/admin/errors/csv/").status_code == 403
    assert api_client.get("/api/v1/reports/admin/audit/csv/").status_code == 403

    api_client.force_authenticate(user=admin)
    err_res = api_client.get("/api/v1/reports/admin/errors/csv/")
    assert err_res.status_code == 200
    assert "text/csv" in err_res["Content-Type"]
    assert "Corrupt JPEG stream" in err_res.content.decode("utf-8")

    audit_res = api_client.get("/api/v1/reports/admin/audit/csv/")
    assert audit_res.status_code == 200
    assert "update_user" in audit_res.content.decode("utf-8")
