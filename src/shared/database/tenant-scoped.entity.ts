import { ApiProperty } from '@nestjs/swagger';
import { Column, Index } from 'typeorm';
import { BaseEntity } from './base.entity';

/**
 * Every business entity belongs to exactly one tenant. All reads and writes
 * must be filtered by tenantId; nothing crosses a tenant boundary.
 */
export abstract class TenantScopedEntity extends BaseEntity {
  @ApiProperty({ format: 'uuid' })
  @Index()
  @Column({ type: 'varchar', length: 36 })
  tenantId: string;
}
