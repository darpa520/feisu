import React, { useState } from 'react';
import {
  Table,
  Card,
  Tag,
  Button,
  Space,
  Input,
  Modal,
  Form,
  Select,
  message,
  Spin,
  Empty,
  Progress,
} from 'antd';
import { SearchOutlined, PlusOutlined, PlayCircleOutlined, StopOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { listDevices } from '../api/devices';
import { listTasks, createTask, Task, executeTask, cancelTask } from '../api/tasks';

const TaskListPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');

  const { data: tasksData, isLoading: tasksLoading } = useQuery(
    ['tasks', 1, 100],
    () => listTasks(1, 100)
  );

  const { data: devicesData } = useQuery(
    ['devices', 1, 100],
    () => listDevices(1, 100)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'green';
      case 'executing':
        return 'blue';
      case 'pending':
        return 'orange';
      case 'failed':
        return 'red';
      case 'canceled':
        return 'default';
      default:
        return 'orange';
    }
  };

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      pending: '待执行',
      executing: '执行中',
      completed: '已完成',
      failed: '失败',
      canceled: '已取消',
    };
    return map[status] || status;
  };

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      await createTask(values);
      message.success('创建成功');
      setCreateModalVisible(false);
      form.resetFields();
      queryClient.invalidateQueries(['tasks']);
    } catch (error) {
      message.error('创建失败');
    }
  };

  const handleExecute = async (task: Task) => {
    try {
      await executeTask(task.id);
      message.success('任务已下发');
      queryClient.invalidateQueries(['tasks']);
    } catch (error) {
      message.error('下发失败');
    }
  };

  const handleCancel = async (task: Task) => {
    try {
      await cancelTask(task.id);
      message.success('已取消任务');
      queryClient.invalidateQueries(['tasks']);
    } catch (error) {
      message.error('取消失败');
    }
  };

  const filteredTasks = tasksData?.tasks.filter(task =>
    task.name.toLowerCase().includes(searchText.toLowerCase()) ||
    (task.device?.name || '').toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '设备',
      dataIndex: ['device', 'name'],
      key: 'device',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag>{type === 'waypoint' ? '航点任务' : type === 'hotpoint' ? '热点任务' : type}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record: Task) => (
        <div className="flex items-center gap-2">
          <Tag color={getStatusColor(status)}>
            {getStatusText(status)}
          </Tag>
          {status === 'executing' && (
            <Progress percent={record.progress} size="small" className="w-24" />
          )}
        </div>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => date ? new Date(date).toLocaleString() : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Task) => (
        <Space size="middle">
          {record.status === 'pending' && (
            <Button
              type="link"
              icon={<PlayCircleOutlined />}
              onClick={() => handleExecute(record)}
            >
              执行
            </Button>
          )}
          {record.status === 'executing' && (
            <Button
              type="link"
              danger
              icon={<StopOutlined />}
              onClick={() => handleCancel(record)}
            >
              取消
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">任务管理</h2>
          <div className="flex gap-2">
            <Input
              placeholder="搜索任务名称/设备"
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-64"
              allowClear
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
              创建任务
            </Button>
          </div>
        </div>

        <Spin spinning={tasksLoading}>
          {filteredTasks && filteredTasks.length > 0 ? (
            <Table
              dataSource={filteredTasks}
              columns={columns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <Empty description="暂无任务" />
          )}
        </Spin>
      </Card>

      <Modal
        title="创建新任务"
        open={createModalVisible}
        onOk={handleCreate}
        onCancel={() => {
          setCreateModalVisible(false);
          form.resetFields();
        }}
        okText="创建"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="任务名称"
            rules={[{ required: true, message: '请输入任务名称' }]}
          >
            <Input placeholder="请输入任务名称" />
          </Form.Item>

          <Form.Item
            name="deviceSn"
            label="执行设备"
            rules={[{ required: true, message: '请选择设备' }]}
          >
            <Select placeholder="请选择设备">
              {devicesData?.devices.filter(d => d.isConnected).map(device => (
                <Select.Option key={device.sn} value={device.sn}>
                  {device.name} ({device.sn})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="type"
            label="任务类型"
            initialValue="waypoint"
            rules={[{ required: true }]}
          >
            <Select>
              <Select.Option value="waypoint">航点任务</Select.Option>
              <Select.Option value="hotpoint">热点环绕</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="flightSpeed"
            label="飞行速度 (m/s)"
            initialValue={5}
            rules={[{ required: true }]}
          >
            <Input type="number" min={1} max={15} />
          </Form.Item>

          <Form.Item
            name="returnToHome"
            label="执行完成后返航"
            initialValue={true}
            valuePropName="checked"
          >
            <Select>
              <Select.Option value={true}>是</Select.Option>
              <Select.Option value={false}>否</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TaskListPage;
