import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout, Spin } from 'antd';
import { User } from './api/auth';
import { getMe } from './api/auth';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import DeviceListPage from './pages/DeviceList';
import DeviceDetailPage from './pages/DeviceDetail';
import TaskListPage from './pages/TaskList';
import FlightLogListPage from './pages/FlightLogList';
import FlightLogDetailPage from './pages/FlightLogDetail';
import AppLayout from './components/AppLayout';
import './App.css';

const { Content } = Layout;

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      getMe()
        .then((data) => {
          setUser(data);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setUser(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <Layout className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </Layout>
    );
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <AppLayout user={user} onLogout={() => setUser(null)}>
      <Content className="bg-gray-50 min-h-[calc(100vh-64px)] p-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage user={user} />} />
          <Route path="/devices" element={<DeviceListPage />} />
          <Route path="/devices/:sn" element={<DeviceDetailPage />} />
          <Route path="/tasks" element={<TaskListPage />} />
          <Route path="/flight-logs" element={<FlightLogListPage />} />
          <Route path="/flight-logs/:id" element={<FlightLogDetailPage />} />
        </Routes>
      </Content>
    </AppLayout>
  );
}

export default App;
