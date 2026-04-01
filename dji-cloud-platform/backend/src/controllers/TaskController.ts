import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { Task } from '../entities/Task';
import { Device } from '../entities/Device';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';
import { DJIMQTTService } from '../services/DJIMQTTService';

const taskRepository = AppDataSource.getRepository(Task);
const deviceRepository = AppDataSource.getRepository(Device);

export class TaskController {
  async listTasks(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 20, deviceId, status } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      let query = taskRepository.createQueryBuilder('task')
        .leftJoinAndSelect('task.device', 'device')
        .leftJoinAndSelect('device.owner', 'owner')
        .orderBy('task.createdAt', 'DESC');

      // Filter by user permissions
      if (req.user?.role !== 'admin') {
        query = query.where('owner.id = :userId', { userId: req.user?.id });
      }

      if (deviceId) {
        query = query.andWhere('device.id = :deviceId', { deviceId });
      }

      if (status) {
        query = query.andWhere('task.status = :status', { status });
      }

      const [tasks, total] = await query
        .skip(skip)
        .take(Number(limit))
        .getManyAndCount();

      res.json({
        tasks,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
      });
    } catch (error) {
      logger.error('List tasks error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getTask(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const task = await taskRepository.findOne({
        where: { id },
        relations: ['device', 'device.owner'],
      });

      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && task.device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({ task });
    } catch (error) {
      logger.error('Get task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async createTask(req: AuthRequest, res: Response) {
    try {
      const {
        name,
        type,
        deviceId,
        waypoints,
        hotpoint,
        flightSpeed,
        returnToHome,
        description,
      } = req.body;

      const device = await deviceRepository.findOne({
        where: { id: deviceId },
        relations: ['owner'],
      });

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const task = new Task();
      task.name = name;
      task.type = type || 'waypoint';
      task.device = device;
      task.waypoints = waypoints;
      task.hotpoint = hotpoint;
      task.flightSpeed = flightSpeed || 5;
      task.returnToHome = returnToHome !== false;
      task.description = description;
      task.status = 'draft';

      await taskRepository.save(task);

      logger.info(`New task created: ${task.name} (${task.id})`);

      res.status(201).json({ task });
    } catch (error) {
      logger.error('Create task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async executeTask(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const task = await taskRepository.findOne({
        where: { id },
        relations: ['device'],
      });

      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && task.device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (!task.device.isConnected) {
        return res.status(400).json({ error: 'Device is offline' });
      }

      if (!['draft', 'cancelled', 'completed'].includes(task.status)) {
        return res.status(400).json({ error: `Task cannot be executed in ${task.status} state` });
      }

      task.status = 'pending';
      task.startedAt = new Date();
      task.progress = 0;
      await taskRepository.save(task);

      // Publish task to device via MQTT
      if (task.device.isConnected) {
        DJIMQTTService.publishTask(task.device.sn, task)
          .catch(err => logger.error('Failed to publish task:', err));
      }

      logger.info(`Task ${task.id} (${task.name}) scheduled for execution`);

      res.json({ message: 'Task execution started', task });
    } catch (error) {
      logger.error('Execute task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async cancelTask(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const task = await taskRepository.findOne({
        where: { id },
        relations: ['device'],
      });

      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Check permission
      if (req.user?.role !== 'admin' && task.device.owner?.id !== req.user?.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (task.status !== 'pending' && task.status !== 'executing') {
        return res.status(400).json({ error: 'Cannot cancel task in current state' });
      }

      task.status = 'cancelled';
      task.finishedAt = new Date();
      await taskRepository.save(task);

      // Send cancel command via MQTT
      if (task.device.isConnected) {
        DJIMQTTService.publishCancel(task.device.sn, task.id)
          .catch(err => logger.error('Failed to publish cancel:', err));
      }

      res.json({ message: 'Task cancelled', task });
    } catch (error) {
      logger.error('Cancel task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteTask(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const task = await taskRepository.findOneBy({ id });

      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      await taskRepository.remove(task);
      res.json({ message: 'Task deleted successfully' });
    } catch (error) {
      logger.error('Delete task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export const taskController = new TaskController();
