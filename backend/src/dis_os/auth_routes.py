"""Same-origin account controls. Provider tokens never reach the browser."""

from typing import TYPE_CHECKING

from fastapi import FastAPI, Request, Response
from fastapi.responses import RedirectResponse

from dis_os.auth_contracts import (
    LOGIN_COOKIE,
    SESSION_COOKIE,
    AccountAction,
    LocalUser,
    ManagementView,
    Membership,
    MembershipChange,
    SessionView,
    UserChange,
    WorkspaceSelection,
)
from dis_os.auth_guard import security_operation
from dis_os.case_service import WorkflowError

if TYPE_CHECKING:
    from dis_os.auth_service import AuthService
    from dis_os.oidc_client import OIDCClient

COOKIE = SESSION_COOKIE
PRECOOKIE = LOGIN_COOKIE


def cookie(response: Response, name: str, value: str, seconds: int) -> None:
    response.set_cookie(
        name, value, secure=True, httponly=True, samesite="lax", path="/", max_age=seconds
    )


def register_auth_routes(app: FastAPI, service: AuthService | None) -> None:
    oidc: OIDCClient | None = None

    def required() -> AuthService:
        if service is None:
            raise WorkflowError(404, "Authenticated mode is not enabled")
        return service

    def protocol() -> OIDCClient:
        nonlocal oidc
        if oidc is None:
            from dis_os.oidc_client import OIDCClient

            oidc = OIDCClient(required())
        return oidc

    def mutation(request: Request, *, prelogin: bool = False) -> str:
        auth = required()
        value = request.cookies.get(PRECOOKIE if prelogin else COOKIE, "")
        auth.check_csrf(value, request.headers.get("x-dis-os-csrf"))
        if prelogin:
            auth.check_prelogin(value)
        else:
            auth.revalidate(value)
        return value

    @app.get("/api/auth/session", response_model=SessionView)
    def session(request: Request, response: Response) -> SessionView:
        if service is None:
            return SessionView(mode="local_demo", status="anonymous")
        with security_operation(), service.store.db.transaction():
            value = request.cookies.get(COOKIE, "")
            if value:
                try:
                    view = service.view(value)
                    request.state.verified_auth_cookie = value
                    return view
                except WorkflowError as error:
                    if error.status != 401:
                        raise
                    response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="lax")
            pre, view = service.prelogin(request.cookies.get(PRECOOKIE, ""))
            cookie(response, PRECOOKIE, pre, 300)
            return view

    @app.post("/api/auth/login")
    async def login(data: AccountAction, request: Request) -> dict[str, str]:
        browser = mutation(request, prelogin=True)
        try:
            return {"redirect": await protocol().begin(browser)}
        except WorkflowError:
            raise
        except Exception:
            # No provider exception/URL/body is exposed or logged.
            raise WorkflowError(503, "Local issuer unavailable; retry sign-in") from None

    @app.get("/api/auth/callback", include_in_schema=False)
    async def callback(request: Request) -> Response:
        required()
        if (
            set(request.query_params) != {"state", "code"}
            or len(request.query_params.multi_items()) != 2
            or any(not 1 <= len(v) <= 512 for v in request.query_params.values())
        ):
            return RedirectResponse("/?auth=retry", status_code=303)
        try:
            value = await protocol().callback(
                request.cookies.get(PRECOOKIE, ""),
                request.query_params["state"],
                request.query_params["code"],
            )
        except WorkflowError:
            # Redirect strips protocol parameters even on denial; no token in error URL.
            return RedirectResponse("/?auth=retry", status_code=303)
        except Exception:
            return RedirectResponse("/?auth=retry", status_code=303)
        response = RedirectResponse("/?view=cases", status_code=303)
        cookie(response, COOKIE, value, 28800)
        response.delete_cookie(PRECOOKIE, secure=True, httponly=True, samesite="lax")
        return response

    @app.post("/api/auth/logout")
    def logout(data: AccountAction, request: Request, response: Response) -> dict[str, str]:
        required().logout(mutation(request))
        response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="lax")
        return {
            "status": "Local session revoked; accepted writes remain. Issuer session unchanged."
        }

    @app.post("/api/auth/logout-all")
    def logout_all(data: AccountAction, request: Request, response: Response) -> dict[str, str]:
        required().logout(mutation(request), all_sessions=True)
        response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="lax")
        return {"status": "All local sessions revoked; accepted writes remain."}

    @app.post("/api/auth/workspace", response_model=SessionView)
    def workspace(data: WorkspaceSelection, request: Request, response: Response) -> SessionView:
        auth = required()
        value = auth.switch(mutation(request), data.membership_id, data.expected_session_id)
        cookie(response, COOKIE, value, 28800)
        request.state.verified_auth_cookie = value
        return auth.view(value)

    @app.get("/api/auth/management", response_model=ManagementView)
    def management(request: Request) -> ManagementView:
        value = request.cookies.get(COOKIE, "")
        view = required().management(value)
        request.state.verified_auth_cookie = value
        return view

    @app.post("/api/auth/memberships", response_model=Membership)
    def membership(data: MembershipChange, request: Request) -> Membership:
        value = mutation(request)
        result = required().change_membership(value, data)
        request.state.verified_auth_cookie = value
        return result

    @app.post("/api/auth/users", response_model=LocalUser)
    def user(data: UserChange, request: Request) -> LocalUser:
        value = mutation(request)
        result = required().change_user(value, data)
        request.state.verified_auth_cookie = value
        return result
