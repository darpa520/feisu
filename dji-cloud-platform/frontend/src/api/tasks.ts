import apiClient from './client';
import { Device } from './devices';

export type TaskType = 'waypoint' | 'hotpoint' | 'mapping' | 'inspection' | 'custom';
export type TaskStatus = 'draft' | 'pending' | 'executing' | 'completed' | 'failed' | 'cancelled';

export interface Waypoint {
  latitude: number;
  longitude: number;
  altitude: number;
  heading?: number;
  gimbalPitch?: number;
  actions?: Array<{
    actionType: 'takePhoto' | 'startRecord' | 'stopRecord' | 'hover' | 'rotate';
    param?: number;
  }>;
}

export interface Hotpoint {
  latitude: number;
  longitude: number;
  radius: number;
  altitude: number;
  rotationDirection: number;
}

export interface Task {
  id: string;
  name: string;
  type: TaskType;
  status: TaskStatus;
  device: Device;
  waypoints?: Waypoint[];
  hotpoint?: Hotpoint;
  repeatCount: number;
  flightSpeed: number;
  returnToHome: boolean;
  missionId?: string;
  errorMessage?: string;
  progress: number;
  startedAt?: string;
  finishedAt?: string;
  result?: {
    photosCount: number;
    videosCount: number;
    distance: number;
    duration: number;
  };
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  name: string;
  type: TaskType;
  deviceId: string;
  waypoints?: Waypoint[];
  hotpoint?: Hotpoint;
  flightSpeed?: number;
  returnToHome?: boolean;
  description?: string;
}

export interface TaskListResponse {
  tasks: Task[];
  total: number;
  page: number;
  totalPages: number;
}

export const listTasks = async (
  page: number = 1,
  limit: number = 20,
  deviceId?: string,
  status?: TaskStatus
): Promise<TaskListResponse> => {
  const response = await apiClient.get('/tasks', {
    params: { page, limit, deviceId, status },
  });
  return response.data;
};

export const getTask = async (id: string): Promise<{ task: Task }> => {
  const response = await apiClient.get(`/tasks/${id}`);
  return response.data;
};

export const createTask = async (data: CreateTaskRequest): Promise<{ task: Task }> => {
  const response = await apiClient.post('/tasks', data);
  return response.data;
};

export const executeTask = async (id: string): Promise<{ message: string; task: Task }> => {
  const response = await apiClient.post(`/tasks/${id}/execute`);
  return response.data;
};

export const cancelTask = async (id: string): Promise<{ message: string; task: Task }> => {
  const response = await apiClient.post(`/tasks/${id}/cancel`);
  return response.data;
};

export const deleteTask = async (id: string): Promise<{ message: string }> => {
  const response = await apiClient.delete(`/tasks/${id}`);
  return response.data;
};
