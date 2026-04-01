import { DataSource } from 'typeorm';
import { config } from './index';
import { User } from '../entities/User';
import { Device } from '../entities/Device';
import { FlightLog } from '../entities/FlightLog';
import { Task } from '../entities/Task';
import { DeviceLog } from '../entities/DeviceLog';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.database,
  entities: [
    User,
    Device,
    FlightLog,
    Task,
    DeviceLog,
  ],
  synchronize: !config.isProduction(),
  logging: config.isProduction() ? ['error'] : true,
  ssl: config.isProduction() ? {
    rejectUnauthorized: false,
  } : false,
});
