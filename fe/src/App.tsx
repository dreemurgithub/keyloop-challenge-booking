import { Navigate, NavLink, Route, Routes } from 'react-router';
import { CreateTenantForm } from './components/CreateTenantForm';
import { TenantBar } from './components/TenantBar';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { BookingPage } from './pages/BookingPage';
import { CustomersSetup } from './pages/setup/CustomersSetup';
import { DealershipsSetup } from './pages/setup/DealershipsSetup';
import { ServiceBaysSetup } from './pages/setup/ServiceBaysSetup';
import { ServiceTypesSetup } from './pages/setup/ServiceTypesSetup';
import { SetupLayout } from './pages/setup/SetupLayout';
import { TechniciansSetup } from './pages/setup/TechniciansSetup';
import { VehiclesSetup } from './pages/setup/VehiclesSetup';
import { paths } from './routes';
import { useTenants } from './tenant-context';

const tabs = [
  { to: paths.book, label: 'Book' },
  { to: paths.appointments, label: 'Appointments' },
  { to: paths.setup, label: 'Setup' },
];

export function App() {
  const { tenant } = useTenants();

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
              {tabs.map((t) => (
                <NavLink key={t.to} to={t.to}>
                  {t.label}
                </NavLink>
              ))}
            </nav>
            {/* key remounts pages when the tenant changes, resetting their state */}
            <Routes key={tenant.id}>
              <Route index element={<Navigate to={paths.book} replace />} />
              <Route path={paths.book} element={<BookingPage />} />
              <Route path={paths.appointments} element={<AppointmentsPage />} />
              <Route path={paths.setup} element={<SetupLayout />}>
                <Route index element={<Navigate to={paths.setupDealerships} replace />} />
                <Route path={paths.setupDealerships} element={<DealershipsSetup />} />
                <Route path={paths.setupServiceTypes} element={<ServiceTypesSetup />} />
                <Route path={paths.setupServiceBays} element={<ServiceBaysSetup />} />
                <Route path={paths.setupTechnicians} element={<TechniciansSetup />} />
                <Route path={paths.setupCustomers} element={<CustomersSetup />} />
                <Route path={paths.setupVehicles} element={<VehiclesSetup />} />
              </Route>
              <Route path="*" element={<Navigate to={paths.book} replace />} />
            </Routes>
          </>
        )}
      </main>
    </>
  );
}
