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

export function ServiceBaysSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const [page, setPage] = usePageParam();

  const dealerships = useLoad(() => unwrap(api.GET('/dealerships', { params: header })), [tenant.id]);
  const bays = useLoad(
    () => unwrap(api.GET('/service-bays', { params: { ...header, query: { page } } })),
    [tenant.id, page],
  );
  const dealershipName = (id: string) => dealerships.data?.find((d) => d.id === id)?.name ?? '?';

  const [name, setName] = useState('');
  const [dealershipId, setDealershipId] = useState('');
  const create = useSubmit(async () => {
    await unwrap(api.POST('/service-bays', { params: header, body: { name, dealershipId } }));
    setName('');
    bays.reload();
  });

  return (
    <Section
      title="Service bays"
      list={
        <>
          <Alert>{bays.error ?? dealerships.error}</Alert>
          <Rows items={(bays.data?.items ?? []).map((b) => <li key={b.id}>{b.name} <span className="muted">· {dealershipName(b.dealershipId)}</span></li>)} />
          {bays.data && <Pagination page={bays.data.page} limit={bays.data.limit} total={bays.data.total} onChange={setPage} />}
        </>
      }
      form={
        <>
          <DealershipSelect dealerships={dealerships.data ?? []} value={dealershipId} onChange={setDealershipId} />
          <input placeholder="Name, e.g. Bay 1" value={name} onChange={(e) => setName(e.target.value)} required />
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
