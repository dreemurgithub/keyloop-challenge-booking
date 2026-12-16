import { PaymentWorkerModule } from '../payment/payment-worker.module';
import { startWorker } from '../start-worker';
import { WorkerGroup } from '../worker-group';

/** Worker process for payment jobs (pay / wait / reject). PM2 app: worker-payment. */
void startWorker(WorkerGroup.Payment, [PaymentWorkerModule]);
