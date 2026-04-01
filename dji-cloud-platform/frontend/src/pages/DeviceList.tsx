import React, { useState } from 'react';
import {
  Table,
  Card,
  Tag,
  Button,
  Space,
  Input,
  Popconfirm,
  message,
  Spin,
  Empty,
} from 'antd';
import { SearchOutlined, EyeOutlined, PoweroffOutlined, RocketOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { listDevices, Device, updateDevice, deleteDevice } from '../api/devices';

const DeviceListPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState('');

  const { data, isLoading } = useQuery(
    ['devices', 1, 100],
    () => listDevices(1, 100)
  );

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

  const handleDelete = async (id: string) => {
    try {
      await deleteDevice(id);
      message.success('删除成功');
      queryClient.invalidateQueries(['devices']);
    } catch (error) {
      message.error('删除失败');
    }
  };

  const filteredDevices = data?.devices.filter(device =>
    device.name.toLowerCase().includes(searchText.toLowerCase()) ||
    device.sn.toLowerCase().includes(searchText.toLowerCase()) ||
    device.model.toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Device) => (
        <div>
          <div className="font-medium">{text}</div>
          <div className="text-gray-500 text-sm">{record.model}</div>
        </div>
      ),
    },
    {
      title: 'SN',
      dataIndex: 'sn',
      key: 'sn',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag>{type === 'drone' ? '无人机' : '机场'}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record: Device) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
          {!record.isConnected && ' (断开)'}
        </Tag>
      ),
    },
    {
      title: '电量',
      dataIndex: 'batteryPercentage',
      key: 'batteryPercentage',
      render: (value?: number) => {
        if (value === undefined) return '-';
        return (
          <span className={value < 20 ? 'text-red-500' : ''}>
            {value}%
          </span>
        );
      },
    },
    {
      title: '位置',
      key: 'position',
      render: (_: any, record: Device) => {
        if (!record.latitude || !record.longitude) return '-';
        return `${record.latitude.toFixed(6)}, ${record.longitude.toFixed(6)}`;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Device) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/devices/${record.sn}`)}
          >
            详情
          </Button>
          <Popconfirm
            title="确定删除该设备吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">设备管理</h2>
          <Input
            placeholder="搜索设备名称/SN/型号"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-64"
            allowClear
          />
        </div>

        <Spin spinning={isLoading}>
          {filteredDevices && filteredDevices.length > 0 ? (
            <Table
              dataSource={filteredDevices}
              columns={columns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <Empty description="暂无设备" />
          )}
        </Spin>
      </Card>
    </div>
  );
};

export default DeviceListPage;
