import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceType } from '../../service-type.entity';

export class CreateServiceTypeCommand extends Command<ServiceType> {
  constructor(
    public readonly tenantId: string,
    public readonly name: string,
    public readonly durationMinutes: number,
  ) {
    super();
  }
}

@CommandHandler(CreateServiceTypeCommand)
export class CreateServiceTypeHandler implements ICommandHandler<CreateServiceTypeCommand> {
  constructor(@InjectRepository(ServiceType) private readonly types: Repository<ServiceType>) {}

  execute({ tenantId, name, durationMinutes }: CreateServiceTypeCommand): Promise<ServiceType> {
    return this.types.save(this.types.create({ tenantId, name, durationMinutes }));
  }
}
