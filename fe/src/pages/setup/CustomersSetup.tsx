import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../../api/client';
import { Alert } from '../../components/Alert';
import { Rows, Section } from '../../components/Section';
import { useLoad } from '../../hooks/useLoad';
import { useSubmit } from '../../hooks/useSubmit';
import { useTenant } from '../../tenant-context';

export function CustomersSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const customers = useLoad(() => unwrap(api.GET('/customers', { params: header })), [tenant.id]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const create = useSubmit(async () => {
    await unwrap(api.POST('/customers', { params: header, body: { fullName, email, phone: phone || undefined } }));
    setFullName('');
    setEmail('');
    setPhone('');
    customers.reload();
  });

  return (
    <Section
      title="Customers"
      list={
        <>
          <Alert>{customers.error}</Alert>
          <Rows items={(customers.data ?? []).map((c) => <li key={c.id}>{c.fullName} <span className="muted">· {c.email}{c.phone && ` · ${c.phone}`}</span></li>)} />
        </>
      }
      form={
        <>
          <input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
