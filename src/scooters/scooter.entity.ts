import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ScooterStatus = 'available' | 'reserved' | 'in_use' | 'maintenance';

@Entity('scooters')
export class Scooter {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text', unique: true })
  serialNumber!: string;

  @Column({ type: 'text', default: 'Ninebot Max G2' })
  model!: string;

  @Column({ type: 'real', default: 41.3111 })
  latitude!: number;

  @Column({ type: 'real', default: 69.2797 })
  longitude!: number;

  @Column({ type: 'integer', default: 85 })
  batteryPercent!: number;

  @Column({ type: 'text', default: 'available' })
  status!: ScooterStatus;

  @Column({ type: 'integer', default: 2000 })
  unlockFee!: number;

  @Column({ type: 'integer', default: 700 })
  pricePerMinute!: number;

  @Column({ type: 'text', nullable: true })
  reservedByUserId!: string | null;

  @Column({ type: 'datetime', nullable: true })
  reservedUntil!: Date | null;

  @Column({ type: 'text', unique: true, select: false })
  qrTokenHash!: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}

@Entity('unlock_codes')
@Index(['scooterId', 'codeHash'])
export class UnlockCode {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'integer' })
  scooterId!: number;

  @Column({ type: 'text' })
  codeHash!: string;

  @Column({ type: 'datetime' })
  expiresAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  consumedAt!: Date | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
