import { Paginated } from '../../../pagination/paginated';
import { ServiceBay } from '../service-bay.entity';

export class ServiceBayPage extends Paginated(ServiceBay) {}
