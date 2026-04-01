import mqtt from 'mqtt';
import { config } from '../config';
import { logger } from '../utils/logger';
import { AppDataSource } from '../config/database';
import { Device } from '../entities/Device';
import { DeviceLog } from '../entities/DeviceLog';
import { FlightLog } from '../entities/FlightLog';
import { Task } from '../entities/Task';
import { Server } from 'socket.io';

const deviceRepository = AppDataSource.getRepository(Device);
const deviceLogRepository = AppDataSource.getRepository(DeviceLog);
const flightLogRepository = AppDataSource.getRepository(FlightLog);
const taskRepository = AppDataSource.getRepository(Task);

let client: mqtt.MqttClient | null = null;
let socketio: Server | null = null;

export class DJIMQTTService {
  static initialize(io: Server) {
    socketio = io;
    this.connect();
  }

  static connect() {
    if (client) {
      client.end();
    }

    const options: mqtt.IClientOptions = {
      host: config.dji.mqttHost,
      port: config.dji.mqttPort,
      protocol: config.dji.mqttUseSsl ? 'mqtts' : 'mqtt',
      username: config.dji.appId,
      password: config.dji.appKey,
      clean: true,
      connectTimeout: 30000,
      rejectUnauthorized: false,
    };

    const connectUrl = `${options.protocol}://${options.host}:${options.port}`;
    logger.info(`Connecting to DJI MQTT: ${connectUrl}`);

    client = mqtt.connect(connectUrl, options);

    client.on('connect', () => {
      logger.info('Connected to DJI Cloud MQTT successfully');

      // Subscribe to all device topics
      const topic = `/${config.dji.appId}/#`;
      client?.subscribe(topic, (err) => {
        if (err) {
          logger.error('Failed to subscribe to DJI MQTT topics:', err);
        } else {
          logger.info(`Subscribed to DJI MQTT topic: ${topic}`);
        }
      });
    });

    client.on('error', (err) => {
      logger.error('DJI MQTT client error:', err);
    });

    client.on('close', () => {
      logger.warn('DJI MQTT connection closed');
    });

    client.on('message', this.handleMessage.bind(this));
  }

  private static async handleMessage(topic: string, payload: Buffer) {
    try {
      const message = JSON.parse(payload.toString());
      const parts = topic.split('/');
      // Topic format: /{appId}/{productId}/{deviceSn}/{method}
      const deviceSn = parts[3];
      const method = parts[4];

      logger.debug(`Received message from ${deviceSn}, method: ${method}`);

      await this.logDeviceMessage(deviceSn, method, message);

      switch (method) {
        case 'device/bind':
          await this.handleDeviceBind(deviceSn, message);
          break;
        case 'device/status':
          await this.handleDeviceStatus(deviceSn, message);
          break;
        case 'telemetry':
          await this.handleTelemetry(deviceSn, message);
          break;
        case 'flight/started':
          await this.handleFlightStarted(deviceSn, message);
          break;
        case 'flight/ended':
          await this.handleFlightEnded(deviceSn, message);
          break;
        case 'task/progress':
          await this.handleTaskProgress(deviceSn, message);
          break;
        case 'task/finished':
          await this.handleTaskFinished(deviceSn, message);
          break;
        case 'media/file':
          await this.handleMediaFile(deviceSn, message);
          break;
        case 'osd/update':
          await this.handleOsdUpdate(deviceSn, message);
          break;
        default:
          logger.debug(`Unhandled message method: ${method} from ${deviceSn}`);
      }

      // Broadcast to websocket
      if (socketio) {
        socketio.emit(`device:${deviceSn}:${method}`, message);
      }
    } catch (error) {
      logger.error('Error handling MQTT message:', error);
    }
  }

  private static async handleDeviceBind(deviceSn: string, message: any) {
    logger.info(`Device binding request: ${deviceSn}`);

    let device = await deviceRepository.findOneBy({ sn: deviceSn });

    if (!device) {
      logger.info(`New device ${deviceSn} automatically registered`);
      device = new Device();
      device.sn = deviceSn;
      device.name = `Device ${deviceSn}`;
      device.model = message.model || 'Unknown';
      device.type = message.productType === 'dock' ? 'dock' : 'drone';
      device.status = 'offline';
      device.isConnected = true;
      device = await deviceRepository.save(device);
    } else {
      device.isConnected = true;
      device.lastConnectedAt = new Date();
      device.firmwareVersion = message.version || device.firmwareVersion;
      await deviceRepository.save(device);
    }

    // Reply with success
    this.publish(deviceSn, 'device/bind_reply', {
      result: 0,
      message: 'success',
    });

    logger.info(`Device ${deviceSn} bound successfully`);
  }

  private static async handleDeviceStatus(deviceSn: string, message: any) {
    const device = await deviceRepository.findOneBy({ sn: deviceSn });
    if (!device) {
      logger.warn(`Received status for unknown device: ${deviceSn}`);
      return;
    }

    device.isConnected = true;
    device.lastConnectedAt = new Date();

    if (message.status === 'flying') {
      device.status = 'flying';
    } else if (message.status === 'charging') {
      device.status = 'charging';
    } else if (message.status === 'connected') {
      device.status = 'online';
    } else if (message.status === 'disconnected') {
      device.status = 'offline';
      device.isConnected = false;
    }

    if (message.battery !== undefined) {
      device.batteryPercentage = message.battery;
    }

    if (message.position) {
      device.latitude = message.position.lat;
      device.longitude = message.position.lng;
      device.altitude = message.position.alt;
    }

    device.rawData = { ...device.rawData, lastStatus: message };
    await deviceRepository.save(device);

    if (socketio) {
      socketio.emit('device:status', {
        sn: deviceSn,
        status: device.status,
        battery: device.batteryPercentage,
        position: {
          lat: device.latitude,
          lng: device.longitude,
          alt: device.altitude,
        },
      });
    }
  }

  private static async handleTelemetry(deviceSn: string, message: any) {
    const device = await deviceRepository.findOneBy({ sn: deviceSn });
    if (!device) return;

    // Update current position
    if (message.latitude && message.longitude) {
      device.latitude = message.latitude;
      device.longitude = message.longitude;
    }
    if (message.altitude !== undefined) device.altitude = message.altitude;
    if (message.height !== undefined) device.height = message.height;
    if (message.speed !== undefined) device.speed = message.speed;
    if (message.battery !== undefined) device.batteryPercentage = message.battery;

    await deviceRepository.save(device);

    // Add to current flight log if available
    if (message.timestamp && device.status === 'flying') {
      const activeFlight = await flightLogRepository.findOne({
        where: {
          device: { id: device.id },
          status: 'flying',
        },
        order: { startTime: 'DESC' },
      });

      if (activeFlight) {
        activeFlight.telemetryPoints.push({
          timestamp: message.timestamp,
          latitude: device.latitude!,
          longitude: device.longitude!,
          altitude: device.altitude!,
          height: device.height!,
          speed: device.speed!,
          battery: device.batteryPercentage!,
          heading: message.heading || 0,
        });

        // Keep only last 10000 points to avoid too big document
        if (activeFlight.telemetryPoints.length > 10000) {
          activeFlight.telemetryPoints = activeFlight.telemetryPoints.slice(-10000);
        }

        await flightLogRepository.save(activeFlight);
      }
    }

    // Broadcast to websocket
    if (socketio) {
      socketio.emit(`device:${deviceSn}:telemetry`, {
        timestamp: Date.now(),
        latitude: device.latitude,
        longitude: device.longitude,
        altitude: device.altitude,
        height: device.height,
        speed: device.speed,
        battery: device.batteryPercentage,
      });
    }
  }

  private static async handleFlightStarted(deviceSn: string, message: any) {
    const device = await deviceRepository.findOneBy({ sn: deviceSn });
    if (!device) return;

    device.status = 'flying';
    await deviceRepository.save(device);

    const flightLog = new FlightLog();
    flightLog.device = device;
    flightLog.status = 'flying';
    flightLog.startLatitude = device.latitude;
    flightLog.startLongitude = device.longitude;
    flightLog.startTime = new Date();
    flightLog.taskId = message.taskId || null;
    await flightLogRepository.save(flightLog);

    logger.info(`Flight started for device ${deviceSn}, flight log: ${flightLog.id}`);

    if (socketio) {
      socketio.emit('flight:started', { deviceSn, flightLogId: flightLog.id });
    }
  }

  private static async handleFlightEnded(deviceSn: string, message: any) {
    const device = await deviceRepository.findOneBy({ sn: deviceSn });
    if (!device) return;

    device.status = 'online';
    await deviceRepository.save(device);

    const activeFlight = await flightLogRepository.findOne({
      where: {
        device: { id: device.id },
        status: 'flying',
      },
      order: { startTime: 'DESC' },
    });

    if (activeFlight) {
      activeFlight.status = 'finished';
      activeFlight.endLatitude = device.latitude;
      activeFlight.endLongitude = device.longitude;
      activeFlight.endTime = new Date();
      if (activeFlight.startTime) {
        activeFlight.flightDuration = Math.round(
          (activeFlight.endTime.getTime() - activeFlight.startTime.getTime()) / 1000
        );
      }
      await flightLogRepository.save(activeFlight);

      logger.info(`Flight ended for ${deviceSn}, duration: ${activeFlight.flightDuration}s`);
    }

    if (socketio) {
      socketio.emit('flight:ended', { deviceSn });
    }
  }

  private static async handleTaskProgress(deviceSn: string, message: any) {
    const { taskId, progress } = message;
    if (!taskId) return;

    const task = await taskRepository.findOneBy({ id: taskId });
    if (!task) return;

    task.progress = progress;
    if (progress === 100) {
      task.status = 'completed';
      task.finishedAt = new Date();
    } else if (progress > 0) {
      task.status = 'executing';
    }
    await taskRepository.save(task);

    if (socketio) {
      socketio.emit(`task:${taskId}:progress`, { progress });
    }
  }

  private static async handleTaskFinished(deviceSn: string, message: any) {
    const { taskId, result, success } = message;
    if (!taskId) return;

    const task = await taskRepository.findOneBy({ id: taskId });
    if (!task) return;

    task.status = success ? 'completed' : 'failed';
    task.progress = 100;
    task.finishedAt = new Date();
    if (!success && message.error) {
      task.errorMessage = message.error;
    }
    if (result) {
      task.result = {
        photosCount: result.photosCount || 0,
        videosCount: result.videosCount || 0,
        distance: result.distance || 0,
        duration: result.duration || 0,
      };
    }
    await taskRepository.save(task);

    logger.info(`Task ${taskId} finished: ${success ? 'success' : 'failed'}`);

    if (socketio) {
      socketio.emit(`task:finished`, { taskId, success, result });
    }
  }

  private static async handleMediaFile(deviceSn: string, message: any) {
    // Handle media file upload notification
    // In a real implementation, you would download the file from DJI cloud
    logger.info(`Received media file from ${deviceSn}: ${message.fileName}`);

    const device = await deviceRepository.findOneBy({ sn: deviceSn });
    if (!device) return;

    // Find active flight and add to it
    const activeFlight = await flightLogRepository.findOne({
      where: {
        device: { id: device.id },
        status: 'flying',
      },
      order: { startTime: 'DESC' },
    });

    if (activeFlight && message.url) {
      if (!activeFlight.mediaFiles) activeFlight.mediaFiles = [];
      activeFlight.mediaFiles.push({
        index: activeFlight.mediaFiles.length + 1,
        type: message.type === 'video' ? 'video' : 'photo',
        url: message.url,
        filePath: message.fileName || '',
        fileSize: message.fileSize || 0,
        timestamp: message.timestamp || Date.now(),
        latitude: message.latitude || device.latitude || 0,
        longitude: message.longitude || device.longitude || 0,
        altitude: message.altitude || device.altitude || 0,
      });
      await flightLogRepository.save(activeFlight);
    }
  }

  private static async handleOsdUpdate(deviceSn: string, message: any) {
    // Handle on-screen display data update
    if (socketio) {
      socketio.emit(`device:${deviceSn}:osd`, message);
    }
  }

  private static async logDeviceMessage(
    deviceSn: string,
    method: string,
    message: any,
  ) {
    if (!config.isProduction()) {
      const log = new DeviceLog();
      log.deviceSn = deviceSn;
      log.level = 'debug';
      log.source = 'mqtt';
      log.message = `Received ${method}`;
      log.data = message;
      await deviceLogRepository.save(log);
    }
  }

  static async publish(deviceSn: string, method: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!client || !client.connected) {
        reject(new Error('MQTT client not connected'));
        return;
      }

      const topic = `/${config.dji.appId}/${config.dji.productId}/${deviceSn}/${method}`;
      const payload = JSON.stringify(data);

      client.publish(topic, payload, { qos: 1 }, (err) => {
        if (err) {
          logger.error(`Failed to publish ${method} to ${deviceSn}:`, err);
          reject(err);
        } else {
          logger.debug(`Published ${method} to ${deviceSn}`);
          resolve();
        }
      });
    });
  }

  static async publishTask(deviceSn: string, task: Task): Promise<void> {
    const taskData = {
      taskId: task.id,
      type: task.type,
      waypoints: task.waypoints,
      hotpoint: task.hotpoint,
      flightSpeed: task.flightSpeed,
      returnToHome: task.returnToHome,
    };

    await this.publish(deviceSn, 'task/execute', taskData);
  }

  static async publishCancel(deviceSn: string, taskId: string): Promise<void> {
    await this.publish(deviceSn, 'task/cancel', { taskId });
  }

  static async publishCommand(deviceSn: string, command: string, params: any = {}): Promise<void> {
    await this.publish(deviceSn, `command/${command}`, params);
  }

  static getClient(): mqtt.MqttClient | null {
    return client;
  }

  static disconnect(): void {
    if (client) {
      client.end();
      client = null;
    }
  }
}
