import { NotFoundException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { In } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { UnitOfWork } from '../../../../database/unit-of-work';
import { Dealership } from '../../../dealership/dealership.entity';
import { ServiceType } from '../../../service-type/service-type.entity';
import { TechnicianQualification } from '../../technician-qualification.entity';
import { Technician } from '../../technician.entity';

export class CreateTechnicianCommand extends Command<Technician> {
  constructor(
    public readonly tenantId: string,
    public readonly dealershipId: string,
    public readonly name: string,
    public readonly serviceTypeIds: string[],
  ) {
    super();
  }
}

@CommandHandler(CreateTechnicianCommand)
export class CreateTechnicianHandler implements ICommandHandler<CreateTechnicianCommand> {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  execute(command: CreateTechnicianCommand): Promise<Technician> {
    const { tenantId, dealershipId, name, serviceTypeIds } = command;

    return this.unitOfWork.run(async (manager) => {
      await findInTenantOrFail(manager, Dealership, tenantId, dealershipId, 'Dealership');

      const serviceTypes = await manager.find(ServiceType, {
        where: { tenantId, id: In(serviceTypeIds) },
        select: { id: true },
      });
      const found = new Set(serviceTypes.map((s) => s.id));
      const missing = serviceTypeIds.filter((id) => !found.has(id));
      if (missing.length) {
        throw new NotFoundException(`Service type(s) not found: ${missing.join(', ')}`);
      }

      const technician = manager.create(Technician, {
        tenantId,
        dealershipId,
        name,
        qualifications: serviceTypeIds.map((serviceTypeId) =>
          manager.create(TechnicianQualification, { tenantId, serviceTypeId }),
        ),
      });
      return manager.save(technician);
    });
  }
}
