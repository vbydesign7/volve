import { EmptyState, Logo } from '../components/ui.jsx';

export default function NotFound({ standalone }) {
  const body = (
    <EmptyState icon="search" title="Page not found" action={<a className="btn btn-primary" href={standalone ? '#/' : '#/app/dashboard'}>Go back</a>}>
      That link doesn't go anywhere in volve.
    </EmptyState>
  );
  return standalone ? (
    <div style={{ padding: 32 }}>
      <Logo />
      {body}
    </div>
  ) : (
    body
  );
}
