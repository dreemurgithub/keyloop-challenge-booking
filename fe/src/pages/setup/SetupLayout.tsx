import { NavLink, Outlet } from 'react-router';
import { paths } from '../../routes';

const sections = [
  { to: paths.setupDealerships, label: 'Dealerships' },
  { to: paths.setupServiceTypes, label: 'Service types' },
  { to: paths.setupServiceBays, label: 'Service bays' },
  { to: paths.setupTechnicians, label: 'Technicians' },
  { to: paths.setupCustomers, label: 'Customers' },
  { to: paths.setupVehicles, label: 'Vehicles' },
];

/** Master data: one sub-page per record type, each at its own URL. */
export function SetupLayout() {
  return (
    <div className="setup">
      <nav className="subnav">
        {sections.map((s) => (
          <NavLink key={s.to} to={s.to}>
            {s.label}
          </NavLink>
        ))}
      </nav>
      <div className="setup-content">
        <Outlet />
      </div>
    </div>
  );
}
