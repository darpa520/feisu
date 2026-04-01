import React from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  Table,
  Spin,
  Empty,
  Image,
} from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useQuery } from 'react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Polyline } from 'react-leaflet';
import { getFlightLog, FlightLog } from '../api/flightLogs';
import dayjs from 'dayjs';

const FlightLogDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery(
    ['flightLog', id],
    () => getFlightLog(id!)
  );

  if (isLoading) {
    return <Spin size="large" className="flex items-center justify-center p-20" />;
  }

  if (!data?.log) {
    return <Empty description="飞行记录不存在" />;
  }

  const log: FlightLog = data.log;

  const getPolylinePositions = () => {
    if (!log.telemetryPoints) return [];
    return log.telemetryPoints
      .filter(p => p.latitude && p.longitude)
      .map(p => [p.latitude, p.longitude] as [number, number]);
  };

  const positions = getPolylinePositions();
  const center = positions.length > 0
    ? positions[Math.floor(positions.length / 2)]
    : log.startLatitude && log.startLongitude
      ? [log.startLatitude, log.startLongitude]
      : [30, 120];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">飞行记录 #{log.id}</h1>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/flight-logs')}>
          返回列表
        </Button>
      </div>

      <Card title="飞行信息">
        <Descriptions column={{ xs: 1, md: 2 }} bordered>
          <Descriptions.Item label="设备">{log.deviceName}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={log.status === 'finished' ? 'green' : 'blue'}>
              {log.status === 'flying' ? '飞行中' : '已完成'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="飞行时长">
            {log.flightDuration ? `${log.flightDuration} 秒` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="轨迹点数">
            {log.telemetryPoints?.length || 0}
          </Descriptions.Item>
          <Descriptions.Item label="开始时间">
            {log.startTime ? dayjs(log.startTime).format('YYYY-MM-DD HH:mm:ss') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="结束时间">
            {log.endTime ? dayjs(log.endTime).format('YYYY-MM-DD HH:mm:ss') : '-'}
          </Descriptions.Item>
          {log.taskId && (
            <Descriptions.Item label="关联任务">任务 #{log.taskId}</Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {positions.length > 0 && (
        <Card title="飞行轨迹" className="h-[500px]">
          <MapContainer
            center={center as [number, number]}
            zoom={14}
            style={{ height: '100%', minHeight: 400 }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            <Polyline positions={positions} color="blue" weight={3} />
          </MapContainer>
        </Card>
      )}

      {log.mediaFiles && log.mediaFiles.length > 0 && (
        <Card title="媒体文件">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {log.mediaFiles.map((file, index) => (
              <Card key={index} size="small">
                {file.type === 'photo' && file.url && (
                  <Image src={file.url} alt={`Photo ${index + 1}`} />
                )}
                <div className="text-xs mt-2">
                  {file.type === 'photo' ? '照片' : '视频'} #{index + 1}
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}

      {log.telemetryPoints && log.telemetryPoints.length > 0 && (
        <Card title="遥测数据预览（最近 20 点）">
          <Table
            dataSource={log.telemetryPoints.slice(-20)}
            pagination={false}
            size="small"
          >
            <Table.Column
              title="时间"
              dataIndex="timestamp"
              render={(ts) => ts ? dayjs(ts).format('HH:mm:ss') : '-'}
            />
            <Table.Column title="纬度" dataIndex="latitude" render={v => v?.toFixed(6)} />
            <Table.Column title="经度" dataIndex="longitude" render={v => v?.toFixed(6)} />
            <Table.Column title="高度(m)" dataIndex="altitude" render={v => v?.toFixed(1)} />
            <Table.Column title="速度(m/s)" dataIndex="speed" render={v => v?.toFixed(1)} />
            <Table.Column title="电量(%)" dataIndex="battery" />
          </Table>
        </Card>
      )}
    </div>
  );
};

export default FlightLogDetailPage;
