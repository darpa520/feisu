import React, { useState } from 'react';
import {
  Table,
  Card,
  Tag,
  Button,
  Space,
  Input,
  Spin,
  Empty,
} from 'antd';
import { SearchOutlined, EyeOutlined } from '@ant-design/icons';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { listFlightLogs, FlightLog } from '../api/flightLogs';

const FlightLogListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');

  const { data, isLoading } = useQuery(
    ['flightLogs', 1, 100],
    () => listFlightLogs(1, 100)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'finished':
        return 'green';
      case 'flying':
        return 'blue';
      default:
        return 'default';
    }
  };

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      flying: '飞行中',
      finished: '已完成',
    };
    return map[status] || status;
  };

  const filteredLogs = data?.logs.filter(log =>
    (log.deviceName || '').toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '设备',
      dataIndex: 'deviceName',
      key: 'deviceName',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '飞行时长',
      dataIndex: 'flightDuration',
      key: 'flightDuration',
      render: (duration?: number) => {
        if (!duration) return '-';
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        return `${minutes}m ${seconds}s`;
      },
    },
    {
      title: '轨迹点数',
      dataIndex: ['telemetryPoints', 'length'],
      key: 'points',
      render: (length?: number) => length || 0,
    },
    {
      title: '媒体文件',
      dataIndex: ['mediaFiles', 'length'],
      key: 'media',
      render: (length?: number) => length || 0,
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      key: 'startTime',
      render: (time: string) => time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (log: FlightLog) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/flight-logs/${log.id}`)}
        >
          查看轨迹
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">飞行记录</h2>
          <Input
            placeholder="搜索设备名称"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-64"
            allowClear
          />
        </div>

        <Spin spinning={isLoading}>
          {filteredLogs && filteredLogs.length > 0 ? (
            <Table
              dataSource={filteredLogs}
              columns={columns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <Empty description="暂无飞行记录" />
          )}
        </Spin>
      </Card>
    </div>
  );
};

export default FlightLogListPage;
