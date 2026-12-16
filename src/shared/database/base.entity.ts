import { ApiProperty } from '@nestjs/swagger';
import {
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Root of every persisted entity. */
export abstract class BaseEntity {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;

  @ApiProperty({ type: Date, nullable: true })
  @DeleteDateColumn({ type: 'datetime', nullable: true })
  deletedAt: Date | null;
}
