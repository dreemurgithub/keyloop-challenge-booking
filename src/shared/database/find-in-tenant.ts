import { NotFoundException } from '@nestjs/common';
import { EntityManager, EntityTarget, FindOptionsRelations, FindOptionsWhere } from 'typeorm';
import { TenantScopedEntity } from './tenant-scoped.entity';

/** Loads an entity by id inside a tenant, or throws 404. */
export async function findInTenantOrFail<T extends TenantScopedEntity>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  tenantId: string,
  id: string,
  label: string,
  relations?: FindOptionsRelations<T>,
): Promise<T> {
  const found = await manager.findOne(entity, {
    where: { id, tenantId } as FindOptionsWhere<T>,
    relations,
  });
  if (!found) {
    throw new NotFoundException(`${label} ${id} not found`);
  }
  return found;
}
