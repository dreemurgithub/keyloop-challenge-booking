import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, Payment, PaymentStatus, tenantHeader, unwrap } from '../api/client';
import { useTenant } from '../tenant-context';
import { Alert } from './Alert';

/** pay / wait / reject are still possible. */
const OPEN: PaymentStatus[] = ['pending', 'failed'];
/** requestTime starts at 1; the wait that reaches 3 rejects the payment. */
const MAX_REQUEST_TIME = 3;
const POLL_MS = 5000;
const PROCESSING_POLL_MS = 1000;

type Action = 'pay' | 'wait' | 'reject';

const snapshot = (p: Payment) => `${p.status}:${p.requestTime}`;

/**
 * Payment of one appointment. pay / wait / reject only queue a job on the server, so the payment
 * is refetched every 5 s while it is open. After a failed payment the customer is asked to pay again.
 */
export function PaymentPanel({
  appointmentId,
  onClosed,
}: {
  appointmentId: string;
  /** Called once the payment is success or reject. */
  onClosed?: (status: PaymentStatus) => void;
}) {
  const tenant = useTenant();
  const params = { ...tenantHeader(tenant.id), path: { id: appointmentId } };

  const payment = useQuery({
    queryKey: ['payment', tenant.id, appointmentId],
    queryFn: () => unwrap(api.GET('/appointments/{id}/payment', { params })),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && !OPEN.includes(data.status)) return false;
      // While a job is finishing, check again sooner so the buttons come back quickly.
      return data?.processing ? PROCESSING_POLL_MS : POLL_MS;
    },
  });

  // The last action sent and the payment as it was then: it is in progress until the payment changes.
  const [sent, setSent] = useState<{ action: Action; from: string }>();

  const send = useMutation({
    mutationFn: (action: Action) => {
      switch (action) {
        case 'pay':
          return unwrap(api.POST('/appointments/{id}/payment/pay', { params }));
        case 'wait':
          return unwrap(api.POST('/appointments/{id}/payment/wait', { params }));
        case 'reject':
          return unwrap(api.POST('/appointments/{id}/payment/reject', { params }));
      }
    },
    // pay answers with the payment already back to pending; wait / reject with it unchanged.
    onSuccess: (before, action) => setSent({ action, from: snapshot(before) }),
  });

  const data = payment.data;
  const status = data?.status;
  useEffect(() => {
    if (status && !OPEN.includes(status)) onClosed?.(status);
  }, [status]);

  if (payment.isPending) return <p className="muted">Loading payment…</p>;
  if (!data) return <Alert>{payment.error?.message}</Alert>;

  const open = OPEN.includes(data.status);
  const inProgress = open && sent !== undefined && snapshot(data) === sent.from;
  // The last job can still be finishing after the payment changed (e.g. just failed): pay would be
  // refused until it is done, so keep the buttons disabled meanwhile.
  const processing = open && data.processing;
  const busy = send.isPending || inProgress || processing;
  const lastWait = data.requestTime + 1 >= MAX_REQUEST_TIME;

  return (
    <div className="payment">
      <div className="row space-between">
        <strong>Payment</strong>
        <span className={`badge badge-${data.status}`}>{data.status}</span>
      </div>

      {inProgress ? (
        <Alert kind="info">
          {sent.action === 'pay' ? 'Processing the payment…' : `Sending ${sent.action}…`}{' '}
          <span className="muted">Checking every {POLL_MS / 1000} s.</span>
        </Alert>
      ) : data.status === 'pending' ? (
        <p className="muted">
          Waiting for payment · request {data.requestTime} of {MAX_REQUEST_TIME}
        </p>
      ) : data.status === 'failed' ? (
        <Alert>
          The payment failed.{' '}
          {processing ? <span className="muted">Finishing the last request…</span> : 'Please try again.'}
        </Alert>
      ) : data.status === 'success' ? (
        <Alert kind="success">Paid. The appointment is confirmed.</Alert>
      ) : (
        <Alert kind="info">Payment rejected. The appointment is cancelled.</Alert>
      )}

      {open && (
        <div className="row">
          <button disabled={busy} onClick={() => send.mutate('pay')}>
            {data.status === 'failed' ? 'Pay again' : 'Pay'}
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => send.mutate('wait')}
            title={lastWait ? 'This is the last wait: it cancels the appointment' : undefined}
          >
            Wait ({data.requestTime}/{MAX_REQUEST_TIME}){lastWait && ' · cancels'}
          </button>
          <button className="link" disabled={busy} onClick={() => send.mutate('reject')}>
            Reject
          </button>
        </div>
      )}
      <Alert>{send.error?.message ?? payment.error?.message}</Alert>
    </div>
  );
}
