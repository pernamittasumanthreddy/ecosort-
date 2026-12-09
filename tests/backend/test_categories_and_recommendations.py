import pytest


@pytest.mark.django_db
def test_public_categories_and_recommendations_seeded(api_client, seed_categories):
    cat_res = api_client.get("/api/v1/categories/")
    assert cat_res.status_code == 200
    names = {c["name"] for c in cat_res.data}
    assert names == {"Plastic", "Metal", "Paper", "Glass", "Organic Waste"}

    rec_res = api_client.get("/api/v1/recommendations/")
    assert rec_res.status_code == 200
    assert len(rec_res.data) == 5

    org_res = api_client.get("/api/v1/recommendations/category/organic-waste/")
    assert org_res.status_code == 200
    assert "composting" in org_res.data["summary"].lower()
    assert len(org_res.data["composting_guide"]) > 20


@pytest.mark.django_db
def test_admin_can_update_recommendation_and_audit_logged(
    api_client, seed_categories, create_user
):
    admin = create_user(username="rec_admin", email="rec_admin@example.com", is_staff=True)
    regular = create_user(username="rec_user", email="rec_user@example.com", is_staff=False)

    rec_list = api_client.get("/api/v1/recommendations/").data
    plastic_id = next(r["id"] for r in rec_list if r["category_name"] == "Plastic")

    api_client.force_authenticate(user=regular)
    forbidden = api_client.patch(
        f"/api/v1/recommendations/admin/{plastic_id}/",
        {"summary": "Unauthorized edit"},
        format="json",
    )
    assert forbidden.status_code == 403

    api_client.force_authenticate(user=admin)
    updated = api_client.patch(
        f"/api/v1/recommendations/admin/{plastic_id}/",
        {"summary": "Updated municipal plastic guidance."},
        format="json",
    )
    assert updated.status_code == 200
    assert updated.data["summary"] == "Updated municipal plastic guidance."
