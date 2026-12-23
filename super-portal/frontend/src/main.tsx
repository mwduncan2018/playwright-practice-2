import 'bootstrap/dist/css/bootstrap.min.css';
import './theme.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Container } from 'react-bootstrap';
import { BrowserRouter } from 'react-router';

import App from './App';
import { AuthProvider, startAuth } from './auth';
import { ToastProvider } from './components/Toasts';
import SignedOutPage from './pages/SignedOutPage';

const root = createRoot(document.getElementById('root')!);

// The signed-out page is the one page that doesn't sign in, so signing out doesn't lead straight back in.
if (window.location.pathname === '/signed-out') {
  root.render(
    <StrictMode>
      <SignedOutPage />
    </StrictMode>,
  );
} else {
  // oauth2-proxy signed the browser in before serving this page: startAuth loads who the user is.
  startAuth().then(
    (auth) =>
      root.render(
        <StrictMode>
          <AuthProvider value={auth}>
            <ToastProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ToastProvider>
          </AuthProvider>
        </StrictMode>,
      ),
    (error: unknown) =>
      root.render(
        <Container className="py-5">
          <Alert variant="danger" data-testid="startup-error-alert">
            <Alert.Heading as="h1" className="h4" data-testid="startup-error-heading">
              Super Portal couldn't sign you in
            </Alert.Heading>
            <p className="mb-0" data-testid="startup-error-text">
              {error instanceof Error ? error.message : "Signing in didn't work."} Reload the page to try again.
            </p>
          </Alert>
        </Container>,
      ),
  );
}
