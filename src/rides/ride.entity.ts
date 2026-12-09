import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Scooter } from '../scooters/scooter.entity.js';

export type RideStatus = 'active' | 'completed';

@Entity('rides')
@Index(['userId', 'status'])
export class Ride {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  userId!: string;

  @Column({ type: 'integer' })
  scooterId!: number;

  @ManyToOne(() => Scooter, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scooterId' })
  scooter!: Scooter;

  @Column({ type: 'text', default: 'active' })
  status!: RideStatus;

  @Column({ type: 'datetime' })
  startedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  endedAt!: Date | null;

  @Column({ type: 'real' })
  startLat!: number;

  @Column({ type: 'real' })
  startLng!: number;

  @Column({ type: 'real', nullable: true })
  endLat!: number | null;

  @Column({ type: 'real', nullable: true })
  endLng!: number | null;

  @Column({ type: 'real', default: 0 })
  distanceKm!: number;

  @Column({ type: 'integer', default: 0 })
  durationSeconds!: number;

  @Column({ type: 'integer' })
  unlockFee!: number;

  @Column({ type: 'integer' })
  pricePerMinute!: number;

  @Column({ type: 'integer', default: 0 })
  totalCost!: number;

  @Column({ type: 'text', nullable: true })
  mockCardLastFour!: string | null;
}
