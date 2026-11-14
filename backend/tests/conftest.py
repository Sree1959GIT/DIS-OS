from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.seed import seed_adapters

NOW = datetime(2026, 11, 13, 12, tzinfo=UTC)


@pytest.fixture
def services() -> Services:
    identity, registry, audit = seed_adapters(NOW)
    return Services(identity, registry, audit, lambda: NOW)


@pytest.fixture
def client(services: Services) -> Iterator[TestClient]:
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as client:
        yield client


def auth(role: str = "viewer") -> dict[str, str]:
    return {"Authorization": f"Bearer demo-{role}"}
