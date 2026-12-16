import { AppointmentWorkerModule } from '../appointment/appointment-worker.module';
import { startWorker } from '../start-worker';
import { WorkerGroup } from '../worker-group';

/** Worker process for appointment jobs. PM2 app: worker-appointment. */
void startWorker(WorkerGroup.Appointment, [AppointmentWorkerModule]);
