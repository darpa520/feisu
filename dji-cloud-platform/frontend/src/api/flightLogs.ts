import apiClient from './client';

export interface TelemetryPoint {
  timestamp: number;
  latitude: number;
  longitude: number;
  altitude: number;
  height: number;
  speed: number;
  battery: number;
  heading: number;
}

export interface MediaFile {
  index: number;
  type: 'photo' | 'video';
  url: string;
  filePath: string;
  fileSize: number;
  timestamp: number;
  latitude: number;
  longitude: number;
  altitude: number;
}

export interface FlightLog {
  id: string;
  deviceSn: string;
  deviceName: string;
  status: 'init' | 'takingoff' | 'flying' | 'landing' | 'finished' | 'cancelled';
  startLatitude: number;
  startLongitude: number;
  endLatitude: number;
  endLongitude: number;
  flightDuration: number;
  distance: number;
  maxAltitude: number;
  maxSpeed: number;
  telemetryPoints: TelemetryPoint[];
  mediaFiles: MediaFile[];
  taskId: string;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface FlightTrackResponse {
  track: Array<{
    lat: number;
    lng: number;
    alt: number;
    timestamp: number;
    speed: number;
  }>;
  start: { lat: number; lng: number } | null;
  end: { lat: number; lng: number } | null;
}

export interface FlightLogListResponse {
  logs: Array<{
    id: string;
    deviceSn: string;
    deviceName: string;
    status: string;
    flightDuration: number;
    distance: number;
    startTime: string;
    endTime: string;
    mediaCount: number;
    telemetryPointsCount: number;
    createdAt: string;
  }>;
  total: number;
  page: number;
  totalPages: number;
}

export const listFlightLogs = async (
  page: number = 1,
  limit: number = 20,
  deviceSn?: string
): Promise<FlightLogListResponse> => {
  const response = await apiClient.get('/flight-logs', {
    params: { page, limit, deviceSn },
  });
  return response.data;
};

export const getFlightLog = async (id: string): Promise<{ flightLog: FlightLog }> => {
  const response = await apiClient.get(`/flight-logs/${id}`);
  return response.data;
};

export const getFlightTrack = async (id: string): Promise<FlightTrackResponse> => {
  const response = await apiClient.get(`/flight-logs/${id}/track`);
  return response.data;
};

export const deleteFlightLog = async (id: string): Promise<{ message: string }> => {
  const response = await apiClient.delete(`/flight-logs/${id}`);
  return response.data;
};
