// TypeScript definitions for Muse S data types

export interface DeviceInfo {
  address: string;
  name: string;
  rssi?: number;
}

export interface SessionConfig {
  preset: string;
  duration_seconds: number;
  save_raw: boolean;
  verbose: boolean;
}

export interface StreamingStatus {
  active: boolean;
  device_address?: string;
  device_name?: string;
  session_start?: string;
  packets_received: number;
  connection_quality: 'good' | 'fair' | 'poor' | 'unknown';
}

// Real-time data types
export interface EEGData {
  type: 'eeg_data';
  timestamp: string;
  channels: {
    [channelName: string]: number[];
  };
}

export interface HeartRateData {
  type: 'heart_rate';
  timestamp: string;
  value: number;
}

export interface PPGData {
  type: 'ppg_data';
  timestamp: string;
  samples: number[];
}

export interface IMUData {
  type: 'imu_data';
  timestamp: string;
  accel: number[];
  gyro: number[];
}

export interface StatusUpdate {
  type: 'status_update';
  timestamp: string;
  streaming_active: boolean;
  device_connected: boolean;
  connection_count: number;
  packets_received?: number;
  device_info?: any;
}

export interface ConnectionError {
  type: 'connection_error';
  message: string;
}

export interface WebSocketMessage {
  type: 'connected' | 'disconnected' | 'ping' | 'pong';
  timestamp: string;
  message?: string;
}

// Union type for all possible WebSocket messages
export type MuseWebSocketMessage =
  | EEGData
  | HeartRateData
  | PPGData
  | IMUData
  | StatusUpdate
  | ConnectionError
  | WebSocketMessage;

// Chart data types
export interface ChartDataPoint {
  timestamp: number;
  value: number;
  channel?: string;
}

export interface EEGChannelData {
  name: string;
  data: ChartDataPoint[];
  color: string;
}

export interface HeartRatePoint {
  timestamp: number;
  bpm: number;
  zone?: 'rest' | 'normal' | 'elevated' | 'high';
}

// Component prop types
export interface DashboardProps {
  className?: string;
}

export interface EEGChartProps {
  data: EEGChannelData[];
  height?: number;
  showLegend?: boolean;
}

export interface HeartRateChartProps {
  data: HeartRatePoint[];
  currentRate?: number;
  height?: number;
}

export interface ControlPanelProps {
  onConnect: (deviceAddress: string, config: SessionConfig) => void;
  onDisconnect: () => void;
  isConnected: boolean;
  isStreaming: boolean;
}

// API response types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  success: boolean;
}

// WebSocket connection states
export type WebSocketState = 'connecting' | 'connected' | 'disconnected' | 'error';

// Heart rate zones
export interface HeartRateZone {
  name: string;
  min: number;
  max: number;
  color: string;
}

export const HEART_RATE_ZONES: HeartRateZone[] = [
  { name: 'Rest', min: 0, max: 60, color: '#00BCD4' },
  { name: 'Normal', min: 60, max: 100, color: '#4CAF50' },
  { name: 'Elevated', min: 100, max: 140, color: '#FFC107' },
  { name: 'High', min: 140, max: 220, color: '#F44336' }
];

// EEG frequency bands
export interface FrequencyBand {
  name: string;
  min: number;
  max: number;
  color: string;
}

export const EEG_FREQUENCY_BANDS: FrequencyBand[] = [
  { name: 'Delta', min: 0.5, max: 4, color: '#9C27B0' },
  { name: 'Theta', min: 4, max: 8, color: '#3F51B5' },
  { name: 'Alpha', min: 8, max: 12, color: '#4CAF50' },
  { name: 'Beta', min: 12, max: 30, color: '#FF9800' },
  { name: 'Gamma', min: 30, max: 60, color: '#F44336' }
];

// Muse S channel information
export const MUSE_CHANNELS = [
  { name: 'TP9', position: 'left-temporal', color: '#FF6B6B' },
  { name: 'AF7', position: 'left-frontal', color: '#4ECDC4' },
  { name: 'AF8', position: 'right-frontal', color: '#45B7D1' },
  { name: 'TP10', position: 'right-temporal', color: '#96CEB4' },
  { name: 'FPz', position: 'center-frontal', color: '#FFA726' },
  { name: 'AUX_R', position: 'auxiliary-right', color: '#AB47BC' },
  { name: 'AUX_L', position: 'auxiliary-left', color: '#66BB6A' }
];