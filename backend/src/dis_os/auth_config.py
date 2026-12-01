"""Explicit local fictional configuration, never inferred from login/email."""

from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import ConfigDict, Field, model_validator

from dis_os.contracts import Contract, NonEmpty, Role


class FixtureMembership(Contract):
    tenant_id: UUID
    workspace_id: UUID
    role: Role


class FixtureIdentity(Contract):
    subject: NonEmpty
    display_name: NonEmpty
    management: bool = False
    enabled: bool = True
    memberships: tuple[FixtureMembership, ...] = Field(default=(), max_length=8)

    @model_validator(mode="after")
    def one_role_per_scope(self) -> FixtureIdentity:
        scopes = [(m.tenant_id, m.workspace_id) for m in self.memberships]
        if len(scopes) != len(set(scopes)):
            raise ValueError("One explicit effective role per fictional workspace is required")
        return self


class AuthConfig(Contract):
    model_config = ConfigDict(frozen=True, extra="forbid", hide_input_in_errors=True)
    fictional_only: bool
    origin: str
    issuer: str
    client_id: str = "dis-os-local-fixture"
    database: Path
    environment_file: Path
    issuer_ca: Path
    fixture_identities: tuple[FixtureIdentity, ...] = Field(min_length=1, max_length=20)

    @model_validator(mode="after")
    def local_tls_only(self) -> AuthConfig:
        if not all(p.is_absolute() for p in (self.database, self.environment_file, self.issuer_ca)):
            raise ValueError("Authenticated data/key/certificate paths must be absolute")
        if not self.fictional_only:
            raise ValueError("Only fictional local authentication is approved")
        for value in (self.origin, self.issuer):
            url = urlsplit(value)
            if (
                url.scheme != "https"
                or url.hostname != "127.0.0.1"
                or url.port is None
                or url.path
                or url.query
                or url.fragment
                or url.username
                or url.password
            ):
                raise ValueError("Exact HTTPS 127.0.0.1 origins with explicit ports are required")
        if self.origin == self.issuer:
            raise ValueError("Fixture issuer must have its own isolated origin")
        if len({i.subject for i in self.fixture_identities}) != len(self.fixture_identities):
            raise ValueError("Fixture subjects must be unique")
        return self

    @property
    def callback(self) -> str:
        return self.origin + "/api/auth/callback"
