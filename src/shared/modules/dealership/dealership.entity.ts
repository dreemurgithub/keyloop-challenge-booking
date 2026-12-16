import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';

@Entity('dealerships')
export class Dealership extends TenantScopedEntity {
  @ApiProperty()
  @Column({ type: 'varchar', length: 200 })
  name: string;

  @ApiProperty({ type: String, nullable: true, example: '1 High Street, London' })
  @Column({ type: 'varchar', length: 500, nullable: true })
  address: string | null;
}
