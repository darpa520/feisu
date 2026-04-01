import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { FlightLog } from '../entities/FlightLog';
import { Device } from '../entities/Device';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

const flightLogRepository = AppDataSource.getRepository(FlightLog);
const deviceRepository = AppDataSource.getRepository(Device);

export class FlightLogController {
  async listFlightLogs(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 20, deviceSn } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      let query = flightLogRepository.createQueryBuilder('flightLog')
        .leftJoinAndSelect('flightLog.device', 'device')
        .leftJoinAndSelect('device.owner', 'owner')
        .orderBy('flightLog.createdAt', 'DESC');

      if (req.user?.role !== 'admin') {
        query = query.where('owner.id = :userId', { userId: req.user?.id });
      }

      if (deviceSn) {
        query = query.andWhere('device.sn = :deviceSn', { deviceSn });
      }

      const [logs, total] = await query
        .skip(skip)
        .take(Number(limit))
        .getManyAndCount();

      const result = logs.map((log: FlightLog) => ({
        id: log.id,
        deviceSn: log.device?.sn,
        deviceName: log.device?.name,
        status: log.status,
        flightDuration: log.flightDuration,
        distance: log.distance,
        startTime: log.startTime,
        endTime: log.endTime,
        mediaCount: log.mediaFiles?.length || 0,
        telemetryPointsCount: log.telemetryPoints?.length || 0,
        createdAt: log.createdAt,
      }));

      res.json({
        logs: result,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
      });
    } catch (error) {
      logger.error('List flight logs error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getFlightLog(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const flightLog = await flightLogRepository.findOne({
        where: { id },
        relations: ['device', 'device.owner'],
      });

      if (!flightLog) {
        return res.status(404).json({ error: 'Flight log not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && flightLog.device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({ flightLog });
    } catch (error) {
      logger.error('Get flight log error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getFlightTrack(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const flightLog = await flightLogRepository.findOne({
        where: { id },
        relations: ['device', 'device.owner'],
        select: ['id', 'telemetryPoints', 'startLatitude', 'startLongitude', 'endLatitude', 'endLongitude'],
      });

      if (!flightLog) {
        return res.status(404).json({ error: 'Flight log not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && flightLog.device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Format track for map display
      const track = flightLog.telemetryPoints.map((point: any) => ({
        lat: point.latitude,
        lng: point.longitude,
        alt: point.altitude,
        timestamp: point.timestamp,
        speed: point.speed,
      }));

      // Add start and end points
      if (flightLog.startLatitude && flightLog.startLongitude) {
        track.unshift({
          lat: flightLog.startLatitude,
          lng: flightLog.startLongitude,
          alt: 0,
          timestamp: 0,
          speed: 0,
        });
      }

      res.json({
        track,
        start: {
          lat: flightLog.startLatitude,
          lng: flightLog.startLongitude,
        },
        end: {
          lat: flightLog.endLatitude,
          lng: flightLog.endLongitude,
        },
      });
    } catch (error) {
      logger.error('Get flight track error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteFlightLog(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const flightLog = await flightLogRepository.findOneBy({ id });

      if (!flightLog) {
        return res.status(404).json({ error: 'Flight log not found' });
      }

      await flightLogRepository.remove(flightLog);
      res.json({ message: 'Flight log deleted successfully' });
    } catch (error) {
      logger.error('Delete flight log error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export const flightLogController = new FlightLogController();
