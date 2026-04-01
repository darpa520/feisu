import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne } from 'typeorm';
import { Device } from './Device';

export type TaskType = 'waypoint' | 'hotpoint' | 'mapping' | 'inspection' | 'custom';
export type TaskStatus = 'draft' | 'pending' | 'executing' | 'completed' | 'failed' | 'cancelled';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({
    type: 'varchar',
    default: 'waypoint'
  })
  type: TaskType;

  @Column({
    type: 'varchar',
    default: 'draft'
  })
  status: TaskStatus;

  @ManyToOne(() => Device, device => device.tasks)
  device: Device;

  @Column({ type: 'jsonb', nullable: true })
  waypoints: Array<{
    latitude: number;
    longitude: number;
    altitude: number;
    heading?: number;
    gimbalPitch?: number;
    actions?: Array<{
      actionType: 'takePhoto' | 'startRecord' | 'stopRecord' | 'hover' | 'rotate';
      param?: number;
    }>;
  }>;

  @Column({ type: 'integer', default: 1 })
  repeatCount: number;

  @Column({ type: 'double precision', default: 5 })
  flightSpeed: number;

  @Column({ type: 'boolean', default: true })
  returnToHome: boolean;

  @Column({ type: 'jsonb', nullable: true })
  hotpoint: {
    latitude: number;
    longitude: number;
    radius: number;
    altitude: number;
    rotationDirection: number;
  };

  @Column({ nullable: true })
  missionId: string;

  @Column({ nullable: true })
  errorMessage: string;

  @Column({ type: 'integer', nullable: true })
  progress: number;

  @Column({ nullable: true })
  startedAt: Date;

  @Column({ nullable: true })
  finishedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  result: {
    photosCount: number;
    videosCount: number;
    distance: number;
    duration: number;
  };

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
