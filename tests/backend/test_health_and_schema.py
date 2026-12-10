import pytest


@pytest.mark.django_db
def test_health_endpoint_and_openapi_schema(api_client):
    health = api_client.get("/api/v1/health/")
    assert health.status_code == 200
    data = health.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"

    schema_res = api_client.get("/api/schema/?format=json")
    assert schema_res.status_code == 200
    schema = schema_res.json()
    assert schema["info"]["title"] == "EcoSort Waste Classification API"
    assert "/api/v1/classify/" in schema["paths"]
    assert "/api/v1/classify/batch/" in schema["paths"]

    docs_res = api_client.get("/api/docs/")
    assert docs_res.status_code == 200
