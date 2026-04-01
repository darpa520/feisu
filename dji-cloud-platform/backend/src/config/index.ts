import dotenv from 'dotenv';
dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '3000'),
    nodeEnv: process.env.NODE_ENV || 'development',
    apiPrefix: process.env.API_PREFIX || '/api/v1',
  },

  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'dji_cloud',
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB || '0'),
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '30d',
  },

  dji: {
    mqttHost: process.env.DJI_MQTT_HOST || 'mqtt.dji.net',
    mqttPort: parseInt(process.env.DJI_MQTT_PORT || '8883'),
    mqttUseSsl: process.env.DJI_MQTT_USE_SSL !== 'false',
    appId: process.env.DJI_APP_ID || '',
    appKey: process.env.DJI_APP_KEY || '',
    productId: process.env.DJI_PRODUCT_ID || '',
  },

  localMqtt: {
    host: process.env.LOCAL_MQTT_HOST || 'localhost',
    port: parseInt(process.env.LOCAL_MQTT_PORT || '1883'),
    username: process.env.LOCAL_MQTT_USER || '',
    password: process.env.LOCAL_MQTT_PASSWORD || '',
  },

  media: {
    rtspEnabled: process.env.RTSP_ENABLED !== 'false',
    rtspPort: parseInt(process.env.RTSP_SERVER_PORT || '8554'),
    webrtcEnabled: process.env.WEBRTC_ENABLED !== 'false',
    mediaPortMin: parseInt(process.env.MEDIA_PORT_MIN || '10000'),
    mediaPortMax: parseInt(process.env.MEDIA_PORT_MAX || '10100'),
  },

  storage: {
    uploadPath: process.env.UPLOAD_PATH || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || (100 * 1024 * 1024).toString()), // 100MB
  },

  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(','),
  },

  isProduction(): boolean {
    return this.server.nodeEnv === 'production';
  },
};
