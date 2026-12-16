import { startWorker } from '../start-worker';
import { WorkerGroup } from '../worker-group';

/**
 * Reserved worker process for a queue we haven't defined yet. PM2 app: worker-reserved.
 * It idles until a queue module is added to the list below.
 */
void startWorker(WorkerGroup.Reserved, []);
