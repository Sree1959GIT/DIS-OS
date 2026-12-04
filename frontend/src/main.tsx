import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AuthenticatedAccess } from './AuthenticatedAccess';
import { AdvisorEntry } from './AdvisorEntry';
import { CaseAdvisor } from './CaseAdvisor';
import { ConversationEntry } from './ConversationEntry';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).get('view') === 'conversation' ? (
      <ConversationEntry />
    ) : new URLSearchParams(location.search).get('view') === 'advisor' ? (
      new URLSearchParams(location.search).has('case') ? (
        <AuthenticatedAccess>
          {(role) => <CaseAdvisor authenticatedRole={role} />}
        </AuthenticatedAccess>
      ) : (
        <AdvisorEntry />
      )
    ) : (
      <AuthenticatedAccess>
        {(role) => <App authenticatedRole={role} />}
      </AuthenticatedAccess>
    )}
  </StrictMode>,
);
