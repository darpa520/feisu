import React from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Button } from 'antd';
import {
  DashboardOutlined,
  RobotOutlined,
  CarryOutOutlined,
  HistoryOutlined,
  UserOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '../api/auth';

const { Header } = Layout;

interface AppLayoutProps {
  user: User;
  children: React.ReactNode;
  onLogout: () => void;
}

const AppLayout: React.FC<AppLayoutProps> = ({ user, children, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    onLogout();
    navigate('/login');
  };

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表盘',
    },
    {
      key: '/devices',
      icon: <RobotOutlined />,
      label: '设备管理',
    },
    {
      key: '/tasks',
      icon: <CarryOutOutlined />,
      label: '任务管理',
    },
    {
      key: '/flight-logs',
      icon: <HistoryOutlined />,
      label: '飞行记录',
    },
  ];

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <Layout>
      <Header className="flex items-center justify-between bg-white shadow-sm px-6 h-16 sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <div className="text-xl font-bold text-blue-600">
            大疆上云平台
          </div>
          <Menu
            mode="horizontal"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            className="border-none min-w-[400px]"
          />
        </div>
        <div>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Button type="text" className="flex items-center gap-2 h-16">
              <Avatar icon={<UserOutlined />} />
              <span>{user.fullName}</span>
            </Button>
          </Dropdown>
        </div>
      </Header>
      {children}
    </Layout>
  );
};

export default AppLayout;
