"""Describe the same server-selected mode/security boundary enforced at runtime."""

from typing import Any

from fastapi import FastAPI

from dis_os.auth_contracts import LOGIN_COOKIE as PRECOOKIE
from dis_os.auth_contracts import SESSION_COOKIE as COOKIE


class IdentityAPI(FastAPI):
    def openapi(self) -> dict[str, Any]:
        if self.openapi_schema is None:
            self.openapi_schema = document_authentication(
                super().openapi(), bool(self.state.authenticated)
            )
        return self.openapi_schema


def document_authentication(document: dict[str, Any], authenticated: bool) -> dict[str, Any]:
    schemes = document.setdefault("components", {}).setdefault("securitySchemes", {})
    schemes["OpaqueSession"] = {"type": "apiKey", "in": "cookie", "name": COOKIE}
    schemes["BrowserLoginBinding"] = {"type": "apiKey", "in": "cookie", "name": PRECOOKIE}
    schemes["SynchronizerCSRF"] = {"type": "apiKey", "in": "header", "name": "X-DIS-OS-CSRF"}
    for path, operations in document["paths"].items():
        for method, operation in operations.items():
            if method not in {"get", "post", "put", "patch", "delete", "head"}:
                continue
            if path.startswith("/api/auth/"):
                if path == "/api/auth/session":
                    operation["security"] = []
                else:
                    name = "BrowserLoginBinding" if path.endswith("/login") else "OpaqueSession"
                    operation["security"] = [
                        {name: [], **({"SynchronizerCSRF": []} if method != "get" else {})}
                    ]
                operation["description"] = (
                    "Local fictional authenticated mode only, except session mode discovery. "
                    "Mutations additionally require the exact configured Origin and JSON. "
                    "Management needs an explicit fixture capability and recent authentication. "
                    "Demo mode does not accept authenticated operations."
                )
            elif authenticated and operation.get("security"):
                operation["security"] = [
                    {
                        "OpaqueSession": [],
                        **({"SynchronizerCSRF": []} if method != "get" else {}),
                    }
                ]
    return document
