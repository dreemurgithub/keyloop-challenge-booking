import { useState } from 'react';
import { CreateTenantForm } from './components/CreateTenantForm';
import { TenantBar } from './components/TenantBar';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { BookingPage } from './pages/BookingPage';
import { SetupPage } from './pages/SetupPage';
import { useTenants } from './tenant-context';

const tabs = {
  book: { label: 'Book', Page: BookingPage },
  appointments: { label: 'Appointments', Page: AppointmentsPage },
  setup: { label: 'Setup', Page: SetupPage },
} as const;
type Tab = keyof typeof tabs;

export function App() {
  const { tenant } = useTenants();
  const [tab, setTab] = useState<Tab>('book');
  const { Page } = tabs[tab];

  return (
    <>
      <header>
        <h1>Service Booking</h1>
        <TenantBar />
      </header>
      <main>
        {!tenant ? (
          <div className="card narrow">
            <h2>Choose or create a tenant</h2>
            <p className="muted">All data is kept separate per tenant.</p>
            <CreateTenantForm />
          </div>
        ) : (
          <>
            <nav className="tabs">
              {(Object.keys(tabs) as Tab[]).map((key) => (
                <button key={key} className={key === tab ? 'active' : ''} onClick={() => setTab(key)}>
                  {tabs[key].label}
                </button>
              ))}
            </nav>
            {/* key remounts pages when the tenant changes, resetting their state */}
            <Page key={tenant.id} />
          </>
        )}
      </main>
    </>
  );
}
