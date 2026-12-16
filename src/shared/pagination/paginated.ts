import { Type } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { PageRequest } from './pagination.dto';

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export function toPage<T>([items, total]: [T[], number], { page, limit }: PageRequest): Page<T> {
  return { items, total, page, limit };
}

/**
 * Swagger response class for a page of `item`. Extend it so the schema gets a
 * readable name: `class ServiceBayPage extends Paginated(ServiceBay) {}`.
 */
export function Paginated<T>(item: Type<T>) {
  class PageOf implements Page<T> {
    @ApiProperty({ type: () => [item] })
    items: T[];

    @ApiProperty({ example: 42 })
    total: number;

    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 10 })
    limit: number;
  }
  return PageOf;
}
