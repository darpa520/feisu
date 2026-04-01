import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { User } from './User';
import { FlightLog } from './FlightLog';
import { Task } from './Task';

export type DeviceStatus = 'offline' | 'online' | 'flying' | 'charging' | 'waiting';
export type DeviceType = 'drone' | 'dock' | 'handheld';

@Entity('devices')
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  sn: string;

  @Column()
  name: string;

  @Column({
    type: 'varchar',
    default: 'drone'
  })
  type: DeviceType;

  @Column()
  model: string;

  @Column({
    type: 'varchar',
    default: 'offline'
  })
  status: DeviceStatus;

  @Column({ nullable: true })
  firmwareVersion: string;

  @Column({ nullable: true })
  hardwareVersion: string;

  @ManyToOne(() => User, user => user.devices)
  owner: User;

  @Column({ type: 'double precision', nullable: true })
  latitude: number;

  @Column({ type: 'double precision', nullable: true })
  longitude: number;

  @Column({ type: 'double precision', nullable: true })
  altitude: number;

  @Column({ type: 'double precision', nullable: true })
  height: number;

  @Column({ type: 'double precision', nullable: true })
  speed: number;

  @Column({ type: 'integer', nullable: true })
  batteryPercentage: number;

  @Column({ type: 'double precision', nullable: true })
  batteryVoltage: number;

  @Column({ nullable: true })
  homeLatitude: number;

  @Column({ nullable: true })
  homeLongitude: number;

  @Column({ type: 'jsonb', nullable: true })
  rawData: Record<string, any>;

  @Column({ default: false })
  isConnected: boolean;

  @Column({ nullable: true })
  lastConnectedAt: Date;

  @OneToMany(() => FlightLog, flightLog => flightLog.device)
  flightLogs: FlightLog[];

  @OneToMany(() => Task, task => task.device)
  tasks: Task[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
