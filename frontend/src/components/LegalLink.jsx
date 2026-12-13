import { Link } from 'react-router-dom';

export default function LegalLink({ policy, newTab = false }) {
  const isTerms = policy === 'terms';

  return (
    <Link
      to={isTerms ? '/terms' : '/privacy'}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}
      className="rounded-sm font-semibold text-(--clay) underline decoration-(--clay)/60 underline-offset-4 transition-colors hover:text-(--forest) hover:decoration-current"
    >
      {isTerms ? 'Terms of Service' : 'Privacy Policy'}
      {newTab && <span className="sr-only"> (opens in a new tab)</span>}
    </Link>
  );
}
