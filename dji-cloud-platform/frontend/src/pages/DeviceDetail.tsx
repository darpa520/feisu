import React, { useEffect, useState } from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  Table,
  Spin,
  Empty,
  Progress,
  Alert,
} from 'antd';
import {
  PoweroffOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from 'react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Popup } from 'react-leaflet';
import { getDevice, Device } from '../api/devices';
import { listFlightLogs } from '../api/flightLogs';
import { getSocket } from '../utils/socket';

const DeviceDetailPage: React.FC = () => {
  const { sn } = useParams<{ sn: string }>();
  const navigate = useNavigate();
  const [currentTelemetry, setCurrentTelemetry] = useState<any>(null);

  const { data, isLoading } = useQuery(
    ['device', sn],
    () => getDevice(sn!)
  );

  const { data: flightLogsData } = useQuery(
    ['deviceFlightLogs', sn],
    () => listFlightLogs(1, 20, sn!)
  );

  useEffect(() => {
    const socket = getSocket();

    if (socket && sn) {
      socket.on(`device:${sn}:telemetry`, (data) => {
        setCurrentTelemetry(data);
      });
    }

    return () => {
      if (socket) {
        socket.off(`device:${sn}:telemetry`);
      }
    };
  }, [sn]);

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

  if (isLoading) {
    return <Spin size="large" className="flex items-center justify-center p-20" />;
  }

  if (!data?.device) {
    return <Empty description="设备不存在" />;
  }

  const device: Device = data.device;
  const telemetry = currentTelemetry || device;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">{device.name}</h1>
        <Button onClick={() => navigate('/devices')}>返回列表</Button>
      </div>

      {!device.isConnected && (
        <Alert message="设备当前离线" type="warning" showIcon />
      )}

      <Card title="基本信息">
        <Descriptions column={{ xs: 1, md: 2 }} bordered>
          <Descriptions.Item label="设备名称">{device.name}</Descriptions.Item>
          <Descriptions.Item label="SN">{device.sn}</Descriptions.Item>
          <Descriptions.Item label="型号">{device.model}</Descriptions.Item>
          <Descriptions.Item label="类型">
            {device.type === 'drone' ? '无人机' : '机场'}
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={getStatusColor(device.status)}>
              {getStatusText(device.status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="电量">
            {device.batteryPercentage !== undefined ? (
              <div className="w-32">
                <Progress
                  percent={device.batteryPercentage}
                  status={device.batteryPercentage < 20 ? 'exception' : 'normal'}
                />
              </div>
            ) : (
              '-'
            )}
          </Descriptions.Item>
          <Descriptions.Item label="固件版本">
            {device.firmwareVersion || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="最后连接时间">
            {device.lastConnectedAt ? new Date(device.lastConnectedAt).toLocaleString() : '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {device.latitude && device.longitude && (
        <Card title="当前位置" className="h-[400px]">
          <MapContainer
            center={[device.latitude, device.longitude]}
            zoom={15}
            style={{ height: '100%', minHeight: 300 }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            <Popup position={[device.latitude, device.longitude]}>
              <div>
                <strong>{device.name}</strong>
                <br />
                高度: {telemetry.altitude?.toFixed(1)}m
                <br />
                速度: {telemetry.speed?.toFixed(1)}m/s
              </div>
            </Popup>
          </MapContainer>
        </Card>
      )}

      {device.isConnected && (
        <Card title="设备操作">
          <Space wrap>
            <Button type="primary" icon={<PlayCircleOutlined />} onClick={() => navigate('/tasks/create?deviceSn=' + device.sn)}>
              创建并执行任务
            </Button>
            <Button icon={<PoweroffOutlined />} danger>
              关闭设备
            </Button>
          </Space>
        </Card>
      )}

      <Card title="最近飞行记录">
        {flightLogsData?.logs && flightLogsData.logs.length > 0 ? (
          <Table
            dataSource={flightLogsData.logs}
            rowKey="id"
            pagination={{ pageSize: 5 }}
            onRow={(record) => ({
              onClick: () => navigate(`/flight-logs/${record.id}`),
              style: { cursor: 'pointer' },
            })}
          >
            <Table.Column title="ID" dataIndex="id" width={80} />
            <Table.Column
              title="状态"
              dataIndex="status"
              render={(status) => (
                <Tag color={status === 'finished' ? 'green' : 'blue'}>
                  {status === 'flying' ? '飞行中' : '已完成'}
                </Tag>
              )}
            />
            <Table.Column
              title="飞行时长"
              dataIndex="flightDuration"
              render={(duration) => duration ? `${duration}s` : '-'}
            />
            <Table.Column
              title="开始时间"
              dataIndex="startTime"
              render={(time) => time ? new Date(time).toLocaleString() : '-'}
            />
            <Table.Column
              title="航点数量"
              dataIndex={['telemetryPoints', 'length']}
            />
          </Table>
        ) : (
          <Empty description="暂无飞行记录" />
        )}
      </Card>
    </div>
  );
};

export default DeviceDetailPage;
