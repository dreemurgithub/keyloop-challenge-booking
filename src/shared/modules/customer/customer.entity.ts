import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';

@Entity('customers')
export class Customer extends TenantScopedEntity {
  @ApiProperty({ example: 'Jane Doe' })
  @Column({ type: 'varchar', length: 200 })
  fullName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @Column({ type: 'varchar', length: 320 })
  email: string;

  @ApiProperty({ type: String, nullable: true, example: '+44 20 7946 0000' })
  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string | null;
}
