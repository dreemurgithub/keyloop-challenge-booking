import { BadRequestException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isValidTimezone } from '../../../../time/time';
import { Tenant } from '../../tenant.entity';

export class CreateTenantCommand extends Command<Tenant> {
  constructor(
    public readonly companyName: string,
    public readonly timezone: string,
  ) {
    super();
  }
}

@CommandHandler(CreateTenantCommand)
export class CreateTenantHandler implements ICommandHandler<CreateTenantCommand> {
  constructor(@InjectRepository(Tenant) private readonly tenants: Repository<Tenant>) {}

  async execute({ companyName, timezone }: CreateTenantCommand): Promise<Tenant> {
    if (!isValidTimezone(timezone)) {
      throw new BadRequestException(`Unknown timezone: ${timezone}`);
    }
    return this.tenants.save(this.tenants.create({ companyName: companyName.trim(), timezone }));
  }
}
