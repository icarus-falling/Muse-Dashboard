// REST API service for Muse backend communication

import type { DeviceInfo, SessionConfig, StreamingStatus, ApiResponse } from '../types/muse';

class MuseApiService {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:8000') {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return { data, success: true };

    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      return { 
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false 
      };
    }
  }

  async discoverDevices(): Promise<ApiResponse<DeviceInfo[]>> {
    return this.request<DeviceInfo[]>('/api/devices');
  }

  async connectDevice(
    deviceAddress: string, 
    config: SessionConfig
  ): Promise<ApiResponse<{ status: string; device_address: string }>> {
    return this.request(`/api/connect/${encodeURIComponent(deviceAddress)}`, {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async disconnectDevice(): Promise<ApiResponse<{ status: string }>> {
    return this.request('/api/disconnect', {
      method: 'POST',
    });
  }

  async getStatus(): Promise<ApiResponse<StreamingStatus>> {
    return this.request<StreamingStatus>('/api/status');
  }

  async ping(): Promise<ApiResponse<{ message: string; version: string; status: string }>> {
    return this.request('/');
  }
}

// Create singleton instance
export const museApi = new MuseApiService();

// Export class for testing or multiple instances
export { MuseApiService };