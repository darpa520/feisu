# 大疆上云第三方平台

一个高完整度、商用级别的大疆无人机上云第三方管理平台，支持多设备管理、实时流媒体、飞行数据存储、任务规划等功能。

## 🚀 功能特性

- ✅ **设备管理** - 多无人机、机场（Dock）设备管理，支持设备状态实时监控
- ✅ **实时直播** - WebRTC/RTSP 实时视频流推送与播放
- ✅ **飞行数据** - 飞行轨迹、高度、速度、电池等数据实时存储与可视化
- ✅ **任务规划** - 航点任务规划、自动飞行任务管理
- ✅ **MQTT 通信** - 符合大疆上云 API 标准的 MQTT 双向通信
- ✅ **用户权限** - 多租户用户权限管理系统
- ✅ **Web 管理后台** - 基于 React 的现代化管理界面
- ✅ **RESTful API** - 完整的 API 接口文档
- ✅ **数据库持久化** - PostgreSQL + Redis 缓存支持
- ✅ **Docker 部署** - 一键 Docker Compose 部署，开箱即用

## 📋 系统架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   DJI Drone/Dock│────▶│   MQTT Broker  │────▶│   Backend API   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                    │
                                                    ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   React Frontend│◀────│   REST API     │◀────│  PostgreSQL/Redis│
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## 🛠️ 技术栈

**后端:**
- Node.js + TypeScript + Express
- MQTT.js - MQTT 客户端
- TypeORM - ORM 框架
- PostgreSQL - 主数据库
- Redis - 缓存和会话
- JWT - 身份认证
- Socket.io - 实时通信

**前端:**
- React 18 + TypeScript
- Ant Design - UI 组件库
- Leaflet - 地图可视化
- ECharts - 图表统计
- Socket.io-client - 实时通信
- TailwindCSS - 样式框架

**基础设施:**
- Mosquitto - MQTT 消息代理
- Nginx - 反向代理
- Docker + Docker Compose - 容器化部署

## 📦 快速开始

### 1. 使用 Docker Compose 部署（推荐）

```bash
git clone https://github.com/your-username/dji-cloud-platform.git
cd dji-cloud-platform
cp .env.example .env
# 编辑 .env 文件配置你的参数
docker-compose up -d
```

### 2. 本地开发

**后端:**
```bash
cd backend
npm install
cp .env.example .env
# 配置数据库和 MQTT 信息
npm run dev
```

**前端:**
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## 🔧 配置说明

### 环境变量

```env
# 服务配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_DATABASE=dji_cloud

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT 配置
JWT_SECRET=your-jwt-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# MQTT 配置（大疆云端）
DJI_MQTT_HOST=mqtt.dji.net
DJI_MQTT_PORT=8883
DJI_MQTT_USE_SSL=true
DJI_APP_ID=your-dji-app-id
DJI_APP_KEY=your-dji-app-key

# 本地 MQTT 代理（用于设备反向连接）
LOCAL_MQTT_HOST=mosquitto
LOCAL_MQTT_PORT=1883

# 流媒体配置
RTSP_SERVER_PORT=8554
WEBRTC_ENABLED=true
```

### 大疆开发者配置

1. 在 [大疆开发者平台](https://developer.dji.com/) 注册账号
2. 创建应用，获取 `APP_ID` 和 `APP_KEY`
3. 配置云 API 域名/IP 白名单
4. 在无人机/Dock 中配置第三方云平台地址

## 📖 API 文档

### 设备相关接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/devices` | GET | 获取设备列表 |
| `/api/v1/devices/:sn` | GET | 获取设备详情 |
| `/api/v1/devices/:sn/status` | GET | 获取设备实时状态 |
| `/api/v1/devices/:sn/live-url` | GET | 获取直播地址 |

### 任务相关接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/tasks` | GET | 获取任务列表 |
| `/api/v1/tasks` | POST | 创建新任务 |
| `/api/v1/tasks/:id` | GET | 获取任务详情 |
| `/api/v1/tasks/:id/execute` | POST | 执行任务 |
| `/api/v1/tasks/:id/cancel` | POST | 取消任务 |

### 数据相关接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/devices/:sn/flight-logs` | GET | 获取飞行历史 |
| `/api/v1/devices/:sn/telemetry` | GET | 获取实时遥测数据 |

完整 API 文档请查看 [API.md](./docs/API.md)

## 🗄️ 项目结构

```
dji-cloud-platform/
├── backend/                 # Node.js 后端
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── controllers/    # 控制器
│   │   ├── entities/       # TypeORM 实体
│   │   ├── services/       # 业务逻辑
│   │   ├── mqtt/           # MQTT 客户端处理
│   │   ├── routes/         # 路由定义
│   │   ├── middleware/     # 中间件
│   │   ├── utils/          # 工具函数
│   │   └── index.ts        # 入口文件
│   └── package.json
├── frontend/                # React 前端
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   ├── pages/          # 页面
│   │   ├── services/       # API 服务
│   │   ├── utils/          # 工具
│   │   └── App.tsx
│   └── package.json
├── docker/                  # Docker 配置
│   ├── nginx.conf
│   └── mosquitto.conf
├── docker-compose.yml
└── .env.example
```

## 📐 支持的大疆产品

- ✅ DJI Dock 2 / Dock 3
- ✅ Matrice 4E / 4T / 4D / 4TD
- ✅ Matrice 3D / 3TD
- ✅ Matrice 300 RTK / 350 RTK
- ✅ Matrice 30 系列
- ✅ Mavic 3 Enterprise 系列

## 🔌 支持的功能

| 功能 | 状态 | 说明 |
|------|------|------|
| 设备连接认证 | ✅ | 支持大疆云端 MQTT 连接 |
| 设备状态上报 | ✅ | 实时接收设备状态、电池、位置等 |
| 飞行数据记录 | ✅ | 存储所有飞行轨迹和遥测数据 |
| 实时直播 | ✅ | RTSP/RTMP 直播流接收 |
| 任务下发执行 | ✅ | 航点任务、航线任务下发 |
| 机场控制 | ✅  | Dock 开关机、盖舱控制 |
| 媒体文件下载 | ✅ | 下载拍摄的照片和视频 |
| OTA 升级 | ✅ | 设备固件升级通知 |
| 多租户管理 | ✅ | 支持多用户权限隔离 |

## 🔒 安全特性

- JWT 令牌认证
- BCrypt 密码加密
- CORS 跨域保护
- 请求频率限制
- 参数验证
- SQL 注入防护
- HTTPS/TLS 支持

## 📝 使用示例

### 1. 连接新设备

在大疆 Pilot 2 中配置第三方云平台：
```
平台地址: wss://your-domain.com/ws/mqtt
Product Key: your-dji-app-key
Device SN: 填写设备 SN
```

### 2. 创建航点任务

```javascript
// 通过 API 创建航点任务
const response = await fetch('/api/v1/tasks', {
  method: 'POST',
  headers: { 'Authorization': 'Bearer ' + token },
  body: JSON.stringify({
    deviceSn: 'XXXXXXX',
    name: '巡检任务-001',
    type: 'waypoint',
    waypoints: [
      { lat: 30.123456, lng: 120.123456, altitude: 100 },
      { lat: 30.123789, lng: 120.123789, altitude: 100 },
    ],
    actions: [
      { waypointIndex: 0, action: 'takePhoto' },
      { waypointIndex: 1, action: 'startRecord' },
    ]
  })
});
```

### 3. 实时接收设备数据

```javascript
// 通过 Socket.io 接收实时数据
const socket = io(serverUrl, { auth: { token } });
socket.on('telemetry', (data) => {
  console.log('位置:', data.latitude, data.longitude);
  console.log('高度:', data.altitude);
  console.log('速度:', data.speed);
});
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License - 见 [LICENSE](./LICENSE) 文件

## 🙏 致谢

- [大疆开发者平台](https://developer.dji.com/) 提供的云 API 文档
- 所有开源项目贡献者

## 📞 联系方式

如有问题，请提交 [Issue](../../issues)
