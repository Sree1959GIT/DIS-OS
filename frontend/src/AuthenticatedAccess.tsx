import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { components } from './api.generated';
import { listenForAuthChanges, notifyAuthChange } from './auth-notifications';
import {
  accountRequest,
  authState,
  enableAuthentication,
  invalidateAuthentication,
  refreshAuthentication,
} from './auth-state';

type Role = components['schemas']['Role'];
type Management = components['schemas']['ManagementView'];
import { ManagementLoader } from './management-loader';
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Account request unavailable.';

function ManagementControls() {
  const [data, setData] = useState<Management>();
  const [error, setError] = useState('');
  const loader = useRef<ManagementLoader | null>(null);
  useEffect(() => {
    const current = new ManagementLoader(setData, setError);
    loader.current = current;
    return () => {
      current.dispose();
      loader.current = null;
    };
  }, []);
  async function load() {
    await loader.current?.load();
  }
  return (
    <section
      className="auth-controls"
      aria-label="Fictional identity management"
    >
      <h2>Fictional identity management</h2>
      <p>
        This separate capability grants no business-record access. Changes
        revoke the target’s sessions. No public registration or automatic
        administrator.
      </p>
      <button onClick={() => void load()}>Inspect fixture memberships</button>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <form
            aria-label="Change fictional membership"
            onSubmit={async (event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              const user = String(fields.get('user'));
              const scope = data.memberships.find(
                (m) => m.id === fields.get('scope'),
              );
              if (!scope) return;
              const old = data.memberships.find(
                (m) =>
                  m.user_id === user &&
                  m.workspace_id === scope.workspace_id &&
                  m.tenant_id === scope.tenant_id,
              );
              try {
                await accountRequest('memberships', {
                  user_id: user,
                  tenant_id: scope.tenant_id,
                  workspace_id: scope.workspace_id,
                  expected_version: old?.version ?? 0,
                  role: fields.get('role'),
                  enabled: fields.get('enabled') === 'yes',
                  reason: fields.get('reason'),
                });
                await load();
              } catch (cause) {
                setError(errorText(cause));
              }
            }}
          >
            <label>
              Fictional account
              <select name="user" aria-label="Fictional account">
                {data.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.display_name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Explicit fixture workspace
              <select name="scope" aria-label="Explicit fixture workspace">
                {data.memberships.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.workspace_id} · {m.role}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Business role
              <select name="role" aria-label="Business role">
                {(['viewer', 'analyst', 'steward', 'auditor'] as const).map(
                  (role) => (
                    <option key={role}>{role}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Membership status
              <select name="enabled" aria-label="Membership status">
                <option value="yes">Enabled</option>
                <option value="no">Revoked</option>
              </select>
            </label>
            <label>
              Change reason
              <input name="reason" required maxLength={500} />
            </label>
            <button>Save membership and revoke sessions</button>
          </form>
          {data.users.map((user) => (
            <form
              key={user.id}
              aria-label={`Account status for ${user.display_name}`}
              onSubmit={async (event) => {
                event.preventDefault();
                const fields = new FormData(event.currentTarget);
                try {
                  await accountRequest('users', {
                    user_id: user.id,
                    expected_version: user.version,
                    enabled: !user.enabled,
                    reason: fields.get('reason'),
                  });
                  await load();
                } catch (cause) {
                  setError(errorText(cause));
                }
              }}
            >
              <p>
                {user.display_name} · {user.enabled ? 'Enabled' : 'Disabled'} ·
                version {user.version}
              </p>
              <label>
                Account status reason
                <input name="reason" required maxLength={500} />
              </label>
              <button>
                {user.enabled ? 'Disable account' : 'Enable account'}
              </button>
            </form>
          ))}
          <details>
            <summary>Identity security history</summary>
            <ul>
              {data.events.map((e) => (
                <li key={e.id}>
                  {e.occurred_at} · {e.action} · {e.reason}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}

export function AuthenticatedAccess({
  children,
  publicContent,
  compact = false,
}: {
  children: (role: Role | undefined) => ReactNode;
  publicContent?: ReactNode;
  compact?: boolean;
}) {
  const enabled =
    document
      .querySelector('meta[name="dis-os-identity"]')
      ?.getAttribute('content') === 'local_authenticated';
  const state = useSyncExternalStore(authState.subscribe, authState.snapshot);
  const [error, setError] = useState(() =>
    new URLSearchParams(location.search).get('auth') === 'retry'
      ? 'Sign-in could not be completed in this browser. Reload account status, then start a new login.'
      : '',
  );
  useEffect(() => {
    if (!enabled) return;
    if (enableAuthentication()) void refreshAuthentication();
    const stopListening = listenForAuthChanges(() => {
      invalidateAuthentication();
      void refreshAuthentication();
    });
    // Ordinary tab focus is not an identity change: do not discard a retained
    // validation draft. Every API request still revalidates current authority;
    // expiry, explicit refresh, BFCache restore and cross-tab changes withhold it.
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) {
        invalidateAuthentication();
        void refreshAuthentication();
      }
    };
    window.addEventListener('pageshow', restored);
    return () => {
      stopListening();
      window.removeEventListener('pageshow', restored);
    };
  }, [enabled]);
  const view = state.view;
  useEffect(() => {
    if (!enabled || !view?.idle_expires || !view.absolute_expires) return;
    const delay =
      Math.min(
        Date.parse(view.idle_expires),
        Date.parse(view.absolute_expires),
      ) - Date.now();
    const timer = setTimeout(
      () => {
        invalidateAuthentication();
        void refreshAuthentication();
      },
      Math.max(0, delay),
    );
    return () => clearTimeout(timer);
  }, [enabled, view]);
  if (!enabled) return children(undefined);
  async function act(path: string, body?: unknown) {
    setError('');
    try {
      const result = await accountRequest<{ redirect?: string }>(path, body);
      if (result.redirect) {
        location.assign(result.redirect);
        return;
      }
      invalidateAuthentication();
      notifyAuthChange();
      await refreshAuthentication();
    } catch (cause) {
      setError(errorText(cause));
    }
  }
  const controls = (
    <>
      <section
        className="demo-notice auth-controls"
        aria-label="Account and access"
      >
        <div>
          <h2>Local fictional authenticated access</h2>
          <p>
            Offline test issuer and fictional subjects only. No external
            identity provider, MFA, account recovery or production readiness.
            Synthetic evidence remains ineligible as factual support.
          </p>
          {state.phase === 'loading' && (
            <p role="status">Checking current account access…</p>
          )}
          {state.phase === 'unavailable' && (
            <p role="alert">
              Account access unavailable. Protected content and drafts are
              withheld. Accepted earlier writes may remain; inspect history
              after signing in before retrying.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <button
            onClick={() => {
              setError('');
              void refreshAuthentication();
            }}
          >
            Reload account status
          </button>
          {view?.status === 'anonymous' && (
            <>
              <p>
                <a href="/?view=conversation">
                  Explore a decision without signing in
                </a>
              </p>
              <p>Sign in through the fictional local issuer.</p>
              <button onClick={() => void act('login')}>
                Sign in with fictional issuer
              </button>
            </>
          )}
          {view?.user_id && (
            <>
              <p>
                Signed in: {view.display_name}.{' '}
                {view.active_membership
                  ? `${view.active_membership.role} · workspace ${view.active_membership.workspace_id}`
                  : 'Access pending: select a permitted workspace or ask the configured fixture manager.'}
              </p>
              <p>
                Idle expiry: {view.idle_expires}. Absolute expiry:{' '}
                {view.absolute_expires}. Recent sign-in is required for security
                changes.
              </p>
              {!!view.memberships.length && (
                <label>
                  Active workspace
                  <select
                    aria-label="Active workspace"
                    value={view.active_membership?.id ?? ''}
                    onChange={(event) =>
                      void act('workspace', {
                        membership_id: event.target.value,
                        expected_session_id: view.session_id,
                      })
                    }
                  >
                    <option value="" disabled>
                      Select a permitted workspace
                    </option>
                    {view.memberships.map((m) => (
                      <option value={m.id} key={m.id}>
                        {m.workspace_id} · {m.role}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button onClick={() => void act('logout')}>
                Sign out locally
              </button>
              <button onClick={() => void act('logout-all')}>
                Sign out all local sessions
              </button>
              <p>
                {view.recovery} Local logout does not undo accepted writes or
                log out other applications.
              </p>
            </>
          )}
        </div>
      </section>
      {state.phase === 'ready' && view?.management && (
        <ManagementControls key={state.generation} />
      )}
    </>
  );
  return (
    <>
      {compact ? (
        <details className="advisor-account">
          <summary>Account and workspace access</summary>
          {controls}
        </details>
      ) : (
        controls
      )}
      {state.phase === 'ready' && view?.active_membership ? (
        <div
          key={`${view.session_id}:${view.active_membership.version}:${state.generation}`}
        >
          {children(view.active_membership.role)}
        </div>
      ) : (
        publicContent
      )}
    </>
  );
}
