import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../../api/client';
import { Alert } from '../../components/Alert';
import { DealershipSelect } from '../../components/DealershipSelect';
import { Pagination } from '../../components/Pagination';
import { Rows, Section } from '../../components/Section';
import { useLoad } from '../../hooks/useLoad';
import { usePageParam } from '../../hooks/useSearchParam';
import { useSubmit } from '../../hooks/useSubmit';
import { useTenant } from '../../tenant-context';

export function TechniciansSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const [page, setPage] = usePageParam();

  const lookups = useLoad(async () => {
    const [dealerships, serviceTypes] = await Promise.all([
      unwrap(api.GET('/dealerships', { params: header })),
      unwrap(api.GET('/service-types', { params: header })),
    ]);
    return { dealerships, serviceTypes };
  }, [tenant.id]);
  const technicians = useLoad(
    () => unwrap(api.GET('/technicians', { params: { ...header, query: { page } } })),
    [tenant.id, page],
  );
  const dealerships = lookups.data?.dealerships ?? [];
  const serviceTypes = lookups.data?.serviceTypes ?? [];
  const dealershipName = (id: string) => dealerships.find((d) => d.id === id)?.name ?? '?';
  const typeName = (id: string) => serviceTypes.find((s) => s.id === id)?.name ?? '?';

  const [name, setName] = useState('');
  const [dealershipId, setDealershipId] = useState('');
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const create = useSubmit(async () => {
    await unwrap(api.POST('/technicians', { params: header, body: { name, dealershipId, serviceTypeIds: typeIds } }));
    setName('');
    setTypeIds([]);
    technicians.reload();
  });

  return (
    <Section
      title="Technicians"
      list={
        <>
          <Alert>{technicians.error ?? lookups.error}</Alert>
          <Rows
            items={(technicians.data?.items ?? []).map((t) => (
              <li key={t.id}>
                {t.name} <span className="muted">· {dealershipName(t.dealershipId)} · {(t.qualifications ?? []).map((q) => typeName(q.serviceTypeId)).join(', ')}</span>
              </li>
            ))}
          />
          {technicians.data && (
            <Pagination page={technicians.data.page} limit={technicians.data.limit} total={technicians.data.total} onChange={setPage} />
          )}
        </>
      }
      form={
        <>
          <DealershipSelect dealerships={dealerships} value={dealershipId} onChange={setDealershipId} />
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <fieldset className="checks">
            <legend>Qualified for</legend>
            {serviceTypes.length === 0 && <span className="muted">Add service types first</span>}
            {serviceTypes.map((s) => (
              <label key={s.id} className="check">
                <input
                  type="checkbox"
                  checked={typeIds.includes(s.id)}
                  onChange={(e) => setTypeIds((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)))}
                />
                {s.name}
              </label>
            ))}
          </fieldset>
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
