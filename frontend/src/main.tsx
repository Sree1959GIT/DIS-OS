import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AuthenticatedAccess } from './AuthenticatedAccess';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthenticatedAccess>
      {(role) => <App authenticatedRole={role} />}
    </AuthenticatedAccess>
  </StrictMode>,
);
