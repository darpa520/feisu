import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, List, Tag, Button, Spin, Empty } from 'antd';
import { RobotOutlined, BatteryTwoTone, RocketOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { listDevices, Device } from '../api/devices';
import { listTasks, Task } from '../api/tasks';
import { listFlightLogs } from '../api/flightLogs';
import { User } from '../api/auth';
import { MapContainer, TileLayer, Circle, Popup } from 'react-leaflet';

const { Countdown } = Statistic;

interface DashboardPageProps {
  user: User;
}

const DashboardPage: React.FC<DashboardPageProps> = ({ user }) => {
  const navigate = useNavigate();
  const [center, setCenter] = useState<[number, number]>([30, 120]);

  const { data: devicesData, isLoading: devicesLoading } = useQuery(
    ['devices', 1, 100],
    () => listDevices(1, 100)
  );

  const { data: tasksData, isLoading: tasksLoading } = useQuery(
    ['tasks', 1, 10],
    () => listTasks(1, 10, undefined, undefined)
  );

  const { data: flightsData, isLoading: flightsLoading } = useQuery(
    ['flightLogs', 1, 10],
    () => listFlightLogs(1, 10)
  );

  const onlineDevices = devicesData?.devices.filter(d => d.isConnected) || [];
  const offlineDevices = devicesData?.devices.filter(d => !d.isConnected) || [];
  const activeTasks = tasksData?.tasks.filter(t => ['pending', 'executing'].includes(t.status)) || [];

  useEffect(() => {
    // If we have devices with location, center map on first one
    if (devicesData?.devices && devicesData.devices.length > 0) {
      const firstDeviceWithLocation = devicesData.devices.find(
        d => d.latitude && d.longitude
      );
      if (firstDeviceWithLocation && firstDeviceWithLocation.latitude && firstDeviceWithLocation.longitude) {
        setCenter([firstDeviceWithLocation.latitude, firstDeviceWithLocation.longitude]);
      }
    }
  }, [devicesData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
      case 'flying':
        return 'green';
      case 'charging':
        return 'blue';
      case 'offline':
        return 'default';
      default:
        return 'orange';
    }
  };

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      offline: '离线',
      online: '在线',
      flying: '飞行中',
      charging: '充电中',
      waiting: '等待中',
    };
    return map[status] || status;
  };

  if (devicesLoading && tasksLoading && flightsLoading) {
    return <Spin size="large" className="flex items-center justify-center p-20" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold mb-6">欢迎回来，{user.fullName} 👋</h1>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="总设备数"
              value={devicesData?.total || 0}
              prefix={<RobotOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="在线设备"
              value={onlineDevices.length}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="执行中任务"
              value={activeTasks.length}
              prefix={<RocketOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="总飞行次数"
              value={flightsData?.total || 0}
              prefix={<BatteryTwoTone />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="设备位置" className="h-[400px]">
            {devicesData?.devices.some(d => d.latitude && d.longitude) ? (
              <MapContainer
                center={center}
                zoom={13}
                style={{ height: '100%', minHeight: '330px' }}
              >
                <TileLayer
                  url={import.meta.env.VITE_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
                  attribution={import.meta.env.VITE_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors'}
                />
                {devicesData?.devices
                  .filter(d => d.latitude && d.longitude && d.isConnected)
                  .map(device => (
                    <Circle
                      key={device.id}
                      center={[device.latitude!, device.longitude!]}
                      radius={50}
                      color={device.status === 'flying' ? '#faad14' : '#1890ff'}
                      fillColor={device.status === 'flying' ? '#faad14' : '#1890ff'}
                      fillOpacity={0.3}
                    >
                      <Popup>
                        <div>
                          <strong>{device.name}</strong>
                          <br />
                          SN: {device.sn}
                          <br />
                          状态: {getStatusText(device.status)}
                          <br />
                          电量: {device.batteryPercentage}%
                          <br />
                          高度: {device.altitude?.toFixed(1)}m
                        </div>
                      </Popup>
                    </Circle>
                  ))}
              </MapContainer>
            ) : (
              <Empty description="暂无设备位置数据" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title="最近设备"
            extra={<Button type="link" onClick={() => navigate('/devices')}>查看全部</Button>}
          >
            <List
              loading={devicesLoading}
              dataSource={devicesData?.devices.slice(0, 5) || []}
              renderItem={(item: Device) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <div className="flex items-center gap-2">
                        <span>{item.name}</span>
                        <Tag color={getStatusColor(item.status)}>
                          {getStatusText(item.status)}
                        </Tag>
                      </div>
                    }
                    description={`${item.model} · SN: ${item.sn}`}
                  />
                  <div className="text-right">
                    {item.batteryPercentage !== undefined && (
                      <div className={`text-sm ${item.batteryPercentage < 20 ? 'text-red-500' : 'text-gray-500'}`}>
                        电量 {item.batteryPercentage}%
                      </div>
                    )}
                    <Button type="link" size="small" onClick={() => navigate(`/devices/${item.sn}`)}>
                      详情
                    </Button>
                  </div>
                </List.Item>
              )}
            />
          </Card>

          <Card
            title="执行中任务"
            extra={<Button type="link" onClick={() => navigate('/tasks')}>查看全部</Button>}
            className="mt-4"
          >
            <List
              loading={tasksLoading}
              dataSource={activeTasks.slice(0, 5) || []}
              renderItem={(item: Task) => (
                <List.Item>
                  <List.Item.Meta
                    title={item.name}
                    description={`设备: ${item.device?.name} · ${item.progress}%`}
                  />
                  <Tag color="orange">{item.progress}%</Tag>
                </List.Item>
              )}
            />
            {activeTasks.length === 0 && <Empty description="当前没有执行中的任务" />}
          </Card>
        </Col>
      </Row>

      <Card
        title="最近飞行记录"
        extra={<Button type="link" onClick={() => navigate('/flight-logs')}>查看全部</Button>}
      >
        <List
          loading={flightsLoading}
          dataSource={flightsData?.logs.slice(0, 5) || []}
          renderItem={(log) => (
            <List.Item>
              <List.Item.Meta
                title={`${log.deviceName} · ${log.status === 'finished' ? '已完成' : log.status}`}
                description={log.startTime ? dayjs(log.startTime).format('YYYY-MM-DD HH:mm') : ''}
              />
              <div>
                <span className="mr-4 text-gray-500">{log.flightDuration}s</span>
                <Button type="link" size="small" onClick={() => navigate(`/flight-logs/${log.id}`)}>
                  查看轨迹
                </Button>
              </div>
            </List.Item>
          )}
        />
        {flightsData?.total === 0 && <Empty description="暂无飞行记录" />}
      </Card>
    </div>
  );
};

export default DashboardPage;
