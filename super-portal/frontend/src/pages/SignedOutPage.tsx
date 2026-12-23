import { Container } from 'react-bootstrap';

import { usePageTitle } from '../usePageTitle';

/** Where signing out lands. It's outside the signed-in app, so opening it doesn't sign the user back in. */
export default function SignedOutPage() {
  usePageTitle('Signed out');
  return (
    <Container className="py-5">
      <h1 className="h3" data-testid="signed-out-heading">You're signed out</h1>
      <p data-testid="signed-out-text">You've signed out of Super Portal.</p>
      <a href="/" data-testid="signed-out-sign-in-link">Sign in again</a>
    </Container>
  );
}
