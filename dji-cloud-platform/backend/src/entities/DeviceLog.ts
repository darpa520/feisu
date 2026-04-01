import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogSource = 'mqtt' | 'api' | 'device' | 'system';

@Entity('device_logs')
export class DeviceLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  deviceSn: string;

  @Column({
    type: 'varchar',
    default: 'info'
  })
  level: LogLevel;

  @Column({
    type: 'varchar',
    default: 'device'
  })
  source: LogSource;

  @Column()
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  data: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
