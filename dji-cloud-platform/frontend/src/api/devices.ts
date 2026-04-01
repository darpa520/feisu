import apiClient from './client';

export interface Device {
  id: string;
  sn: string;
  name: string;
  type: 'drone' | 'dock' | 'handheld';
  model: string;
  status: 'offline' | 'online' | 'flying' | 'charging' | 'waiting';
  isConnected: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  height: number;
  speed: number;
  batteryPercentage: number;
  batteryVoltage: number;
  homeLatitude: number;
  homeLongitude: number;
  lastConnectedAt: string;
  firmwareVersion: string;
  createdAt: string;
  owner: {
    id: string;
    fullName: string;
  };
}

export interface CreateDeviceRequest {
  sn: string;
  name: string;
  model: string;
  type: 'drone' | 'dock' | 'handheld';
}

export interface DeviceListResponse {
  devices: Device[];
  total: number;
  page: number;
  totalPages: number;
}

export interface DeviceStatus {
  sn: string;
  name: string;
  model: string;
  type: string;
  status: string;
  isConnected: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  height: number;
  speed: number;
  batteryPercentage: number;
  batteryVoltage: number;
  homeLatitude: number;
  homeLongitude: number;
  lastConnectedAt: string;
  firmwareVersion: string;
}

export const listDevices = async (
  page: number = 1,
  limit: number = 20
): Promise<DeviceListResponse> => {
  const response = await apiClient.get('/devices', {
    params: { page, limit },
  });
  return response.data;
};

export const getDevice = async (sn: string): Promise<{ device: Device }> => {
  const response = await apiClient.get(`/devices/${sn}`);
  return response.data;
};

export const getDeviceStatus = async (sn: string): Promise<DeviceStatus> => {
  const response = await apiClient.get(`/devices/${sn}/status`);
  return response.data;
};

export const createDevice = async (data: CreateDeviceRequest): Promise<{ device: Device }> => {
  const response = await apiClient.post('/devices', data);
  return response.data;
};

export const updateDevice = async (
  id: string,
  data: Partial<CreateDeviceRequest>
): Promise<{ message: string; device: Device }> => {
  const response = await apiClient.put(`/devices/${id}`, data);
  return response.data;
};

export const deleteDevice = async (id: string): Promise<{ message: string }> => {
  const response = await apiClient.delete(`/devices/${id}`);
  return response.data;
};
