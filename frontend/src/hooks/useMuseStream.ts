// Custom React hooks for Muse data streaming

import { useState, useEffect, useRef, useCallback } from 'react';
import type { 
  MuseWebSocketMessage, 
  WebSocketState, 
  EEGData, 
  HeartRateData, 
  PPGData,
  StatusUpdate,
  ChartDataPoint,
  EEGChannelData,
  HeartRatePoint,
  StreamingStatus
} from '../types/muse';
import { MUSE_CHANNELS } from '../types/muse';
import { museWebSocket } from '../services/websocket';
import { museApi } from '../services/api';

// WebSocket connection hook
export const useWebSocket = () => {
  const [state, setState] = useState<WebSocketState>('disconnected');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeState = museWebSocket.onStateChange((newState) => {
      setState(newState);
      if (newState === 'error') {
        setError('Connection failed');
      } else {
        setError(null);
      }
    });

    // Auto-connect on mount
    museWebSocket.connect().catch((err) => {
      setError(err.message);
    });

    return () => {
      unsubscribeState();
      museWebSocket.disconnect();
    };
  }, []);

  const connect = useCallback(() => {
    setError(null);
    return museWebSocket.connect().catch((err) => {
      setError(err.message);
      throw err;
    });
  }, []);

  const disconnect = useCallback(() => {
    museWebSocket.disconnect();
  }, []);

  return { state, error, connect, disconnect };
};

// EEG data management hook
export const useEEGData = (maxDataPoints: number = 500) => {
  const [channelData, setChannelData] = useState<EEGChannelData[]>(() =>
    MUSE_CHANNELS.map(channel => ({
      name: channel.name,
      data: [],
      color: channel.color
    }))
  );
  const [isReceivingData, setIsReceivingData] = useState(false);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    const unsubscribe = museWebSocket.on('eeg_data', (message: MuseWebSocketMessage) => {
      if (message.type !== 'eeg_data') return;
      
      const eegMessage = message as EEGData;
      const timestamp = Date.now();
      
      // Throttle updates to avoid overwhelming the UI
      if (timestamp - lastUpdateRef.current < 50) return; // Max 20 FPS
      lastUpdateRef.current = timestamp;

      setChannelData(prev => {
        return prev.map(channel => {
          const samples = eegMessage.channels[channel.name];
          if (!samples || samples.length === 0) return channel;

          // Convert samples to chart data points
          const newPoints: ChartDataPoint[] = samples.map((value, index) => ({
            timestamp: timestamp + index,
            value: value
          }));

          // Merge with existing data and limit size
          const updatedData = [...channel.data, ...newPoints];
          if (updatedData.length > maxDataPoints) {
            updatedData.splice(0, updatedData.length - maxDataPoints);
          }

          return {
            ...channel,
            data: updatedData
          };
        });
      });

      setIsReceivingData(true);
    });

    // Reset data receiving flag after timeout
    const dataTimeout = setInterval(() => {
      if (Date.now() - lastUpdateRef.current > 2000) {
        setIsReceivingData(false);
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(dataTimeout);
    };
  }, [maxDataPoints]);

  const clearData = useCallback(() => {
    setChannelData(prev => 
      prev.map(channel => ({
        ...channel,
        data: []
      }))
    );
  }, []);

  return { channelData, isReceivingData, clearData };
};

// Heart rate data management hook
export const useHeartRateData = (maxDataPoints: number = 120) => {
  const [heartRateData, setHeartRateData] = useState<HeartRatePoint[]>([]);
  const [currentRate, setCurrentRate] = useState<number | null>(null);
  const [isReceivingData, setIsReceivingData] = useState(false);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    const unsubscribe = museWebSocket.on('heart_rate', (message: MuseWebSocketMessage) => {
      if (message.type !== 'heart_rate') return;
      
      const hrMessage = message as HeartRateData;
      const timestamp = Date.now();
      
      // Throttle updates
      if (timestamp - lastUpdateRef.current < 1000) return; // Max 1 Hz for heart rate
      lastUpdateRef.current = timestamp;

      const bpm = hrMessage.value;
      setCurrentRate(bpm);

      // Determine heart rate zone
      let zone: 'rest' | 'normal' | 'elevated' | 'high' = 'normal';
      if (bpm < 60) zone = 'rest';
      else if (bpm < 100) zone = 'normal';
      else if (bpm < 140) zone = 'elevated';
      else zone = 'high';

      const newPoint: HeartRatePoint = {
        timestamp,
        bpm,
        zone
      };

      setHeartRateData(prev => {
        const updated = [...prev, newPoint];
        if (updated.length > maxDataPoints) {
          updated.splice(0, updated.length - maxDataPoints);
        }
        return updated;
      });

      setIsReceivingData(true);
    });

    // Reset data receiving flag after timeout
    const dataTimeout = setInterval(() => {
      if (Date.now() - lastUpdateRef.current > 5000) {
        setIsReceivingData(false);
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(dataTimeout);
    };
  }, [maxDataPoints]);

  const clearData = useCallback(() => {
    setHeartRateData([]);
    setCurrentRate(null);
  }, []);

  return { heartRateData, currentRate, isReceivingData, clearData };
};

// PPG data management hook
export const usePPGData = (maxDataPoints: number = 300) => {
  const [ppgData, setPPGData] = useState<ChartDataPoint[]>([]);
  const [isReceivingData, setIsReceivingData] = useState(false);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    const unsubscribe = museWebSocket.on('ppg_data', (message: MuseWebSocketMessage) => {
      if (message.type !== 'ppg_data') return;
      
      const ppgMessage = message as PPGData;
      const timestamp = Date.now();
      
      // Throttle updates
      if (timestamp - lastUpdateRef.current < 100) return; // Max 10 FPS
      lastUpdateRef.current = timestamp;

      const samples = ppgMessage.samples;
      if (!samples || samples.length === 0) return;

      const newPoints: ChartDataPoint[] = samples.map((value, index) => ({
        timestamp: timestamp + index,
        value: value
      }));

      setPPGData(prev => {
        const updated = [...prev, ...newPoints];
        if (updated.length > maxDataPoints) {
          updated.splice(0, updated.length - maxDataPoints);
        }
        return updated;
      });

      setIsReceivingData(true);
    });

    // Reset data receiving flag after timeout
    const dataTimeout = setInterval(() => {
      if (Date.now() - lastUpdateRef.current > 2000) {
        setIsReceivingData(false);
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(dataTimeout);
    };
  }, [maxDataPoints]);

  const clearData = useCallback(() => {
    setPPGData([]);
  }, []);

  return { ppgData, isReceivingData, clearData };
};

// Streaming status hook
export const useStreamingStatus = () => {
  const [status, setStatus] = useState<StreamingStatus>({
    active: false,
    packets_received: 0,
    connection_quality: 'unknown'
  });
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubscribe = museWebSocket.on('status_update', (message: MuseWebSocketMessage) => {
      if (message.type !== 'status_update') return;
      
      const statusMessage = message as StatusUpdate;
      setStatus(prev => ({
        ...prev,
        active: statusMessage.streaming_active,
        packets_received: statusMessage.packets_received || prev.packets_received
      }));
      
      setIsConnected(statusMessage.device_connected);
    });

    // Periodically fetch status from API
    const statusInterval = setInterval(async () => {
      try {
        const response = await museApi.getStatus();
        if (response.success && response.data) {
          setStatus(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch status:', error);
      }
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(statusInterval);
    };
  }, []);

  return { status, isConnected };
};

// Combined data hook for dashboard
export const useMuseDashboard = () => {
  const websocket = useWebSocket();
  const eegData = useEEGData();
  const heartRateData = useHeartRateData();
  const ppgData = usePPGData();
  const streamingStatus = useStreamingStatus();

  const clearAllData = useCallback(() => {
    eegData.clearData();
    heartRateData.clearData();
    ppgData.clearData();
  }, [eegData.clearData, heartRateData.clearData, ppgData.clearData]);

  return {
    websocket,
    eegData,
    heartRateData,
    ppgData,
    streamingStatus,
    clearAllData
  };
};