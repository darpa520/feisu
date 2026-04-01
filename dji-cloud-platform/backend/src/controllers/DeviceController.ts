import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { Device } from '../entities/Device';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

const deviceRepository = AppDataSource.getRepository(Device);

export class DeviceController {
  async listDevices(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      let query = deviceRepository.createQueryBuilder('device')
        .leftJoinAndSelect('device.owner', 'owner')
        .orderBy('device.createdAt', 'DESC');

      // If not admin, only show user's devices
      if (req.user?.role !== 'admin') {
        query = query.where('device.owner = :userId', { userId: req.user?.id });
      }

      const [devices, total] = await query
        .skip(skip)
        .take(Number(limit))
        .getManyAndCount();

      const result = devices.map((d: Device) => ({
        id: d.id,
        sn: d.sn,
        name: d.name,
        type: d.type,
        model: d.model,
        status: d.status,
        isConnected: d.isConnected,
        latitude: d.latitude,
        longitude: d.longitude,
        altitude: d.altitude,
        batteryPercentage: d.batteryPercentage,
        lastConnectedAt: d.lastConnectedAt,
        owner: d.owner ? { id: d.owner.id, fullName: d.owner.fullName } : undefined,
        createdAt: d.createdAt,
      }));

      res.json({
        devices: result,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
      });
    } catch (error) {
      logger.error('List devices error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getDevice(req: AuthRequest, res: Response) {
    try {
      const { sn } = req.params;

      const device = await deviceRepository.findOne({
        where: { sn },
        relations: ['owner'],
      });

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({
        device: {
          ...device,
          passwordHash: undefined,
        },
      });
    } catch (error) {
      logger.error('Get device error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async createDevice(req: AuthRequest, res: Response) {
    try {
      const { sn, name, model, type } = req.body;

      const existing = await deviceRepository.findOneBy({ sn });
      if (existing) {
        return res.status(400).json({ error: 'Device with this SN already exists' });
      }

      const device = new Device();
      device.sn = sn;
      device.name = name;
      device.model = model;
      device.type = type || 'drone';
      device.status = 'offline';
      device.isConnected = false;
      device.owner = req.user!;

      await deviceRepository.save(device);

      logger.info(`New device added: ${sn} (${name})`);

      res.status(201).json({ device });
    } catch (error) {
      logger.error('Create device error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async updateDevice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { name, status } = req.body;

      const device = await deviceRepository.findOneBy({ id });
      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (name) device.name = name;
      if (status) device.status = status;

      await deviceRepository.save(device);

      res.json({ message: 'Device updated', device });
    } catch (error) {
      logger.error('Update device error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteDevice(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const device = await deviceRepository.findOneBy({ id });

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      await deviceRepository.remove(device);

      logger.info(`Device deleted: ${device.sn}`);

      res.json({ message: 'Device deleted successfully' });
    } catch (error) {
      logger.error('Delete device error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getDeviceStatus(req: AuthRequest, res: Response) {
    try {
      const { sn } = req.params;

      const device = await deviceRepository.findOne({
        where: { sn },
        relations: ['owner'],
      });

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      res.json({
        sn: device.sn,
        name: device.name,
        model: device.model,
        type: device.type,
        status: device.status,
        isConnected: device.isConnected,
        latitude: device.latitude,
        longitude: device.longitude,
        altitude: device.altitude,
        height: device.height,
        speed: device.speed,
        batteryPercentage: device.batteryPercentage,
        batteryVoltage: device.batteryVoltage,
        homeLatitude: device.homeLatitude,
        homeLongitude: device.homeLongitude,
        lastConnectedAt: device.lastConnectedAt,
        firmwareVersion: device.firmwareVersion,
      });
    } catch (error) {
      logger.error('Get device status error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export const deviceController = new DeviceController();
