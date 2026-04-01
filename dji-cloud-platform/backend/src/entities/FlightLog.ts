import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne } from 'typeorm';
import { Device } from './Device';

export type FlightStatus = 'init' | 'takingoff' | 'flying' | 'landing' | 'finished' | 'cancelled';

@Entity('flight_logs')
export class FlightLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Device, device => device.flightLogs)
  device: Device;

  @Column({ nullable: true })
  taskId: string;

  @Column({
    type: 'varchar',
    default: 'init'
  })
  status: FlightStatus;

  @Column({ type: 'double precision', nullable: true })
  startLatitude: number;

  @Column({ type: 'double precision', nullable: true })
  startLongitude: number;

  @Column({ type: 'double precision', nullable: true })
  endLatitude: number;

  @Column({ type: 'double precision', nullable: true })
  endLongitude: number;

  @Column({ type: 'integer', default: 0 })
  flightDuration: number;

  @Column({ type: 'double precision', default: 0 })
  distance: number;

  @Column({ type: 'double precision', nullable: true })
  maxAltitude: number;

  @Column({ type: 'double precision', nullable: true })
  maxSpeed: number;

  @Column({ type: 'jsonb', default: [] })
  telemetryPoints: Array<{
    timestamp: number;
    latitude: number;
    longitude: number;
    altitude: number;
    height: number;
    speed: number;
    battery: number;
    heading: number;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  mediaFiles: Array<{
    index: number;
    type: 'photo' | 'video';
    url: string;
    filePath: string;
    fileSize: number;
    timestamp: number;
    latitude: number;
    longitude: number;
    altitude: number;
  }>;

  @Column({ nullable: true })
  startTime: Date;

  @Column({ nullable: true })
  endTime: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
