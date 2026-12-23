import { Container } from 'react-bootstrap';

import { usePageTitle } from '../usePageTitle';

/** Where signing out lands. It's outside the signed-in app, so opening it doesn't sign the user back in. */
export default function SignedOutPage() {
  usePageTitle('Signed out');
  return (
    <Container className="py-5">
      <h1 className="h3">You're signed out</h1>
      <p>You've signed out of Super Catalog.</p>
      <a href="/">Sign in again</a>
    </Container>
  );
}
