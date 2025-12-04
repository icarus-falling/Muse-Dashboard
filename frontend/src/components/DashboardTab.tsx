// Dashboard Tab - Device control and overview

import React, { useState, useCallback } from 'react';
import { 
  Brain, 
  Wifi, 
 
  Activity, 
  Heart, 
  Search,
  Play,
  Square,
  Settings,
  CheckCircle,
  XCircle
} from 'lucide-react';
import type { DeviceInfo, SessionConfig, StreamingStatus } from '../types/muse';
import { museApi } from '../services/api';

interface DashboardTabProps {
  onConnect: (deviceAddress: string, config: SessionConfig) => Promise<void>;
  onDisconnect: () => Promise<void>;
  status: StreamingStatus;
  isConnected: boolean;
  websocketState: 'connecting' | 'connected' | 'disconnected' | 'error';
  dataStatus: {
    eeg: boolean;
    heartRate: boolean;
    websocket: boolean;
  };
}

const DashboardTab: React.FC<DashboardTabProps> = ({
  onConnect,
  onDisconnect,
  status,
  isConnected,
  websocketState,
  dataStatus
}) => {
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const [config, setConfig] = useState<SessionConfig>({
    preset: 'p1035',
    duration_seconds: 0,
    save_raw: false,
    verbose: false
  });

  // Scan for devices
  const scanForDevices = useCallback(async () => {
    setIsScanning(true);
    setError(null);
    
    try {
      const response = await museApi.discoverDevices();
      if (response.success && response.data) {
        setDevices(response.data);
        if (response.data.length === 1) {
          setSelectedDevice(response.data[0].address);
        }
      } else {
        setError(response.error || 'Failed to scan for devices');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scanning failed');
    } finally {
      setIsScanning(false);
    }
  }, []);

  // Connect to device
  const handleConnect = useCallback(async () => {
    if (!selectedDevice) {
      setError('Please select a device');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      await onConnect(selectedDevice, config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setIsConnecting(false);
    }
  }, [selectedDevice, config, onConnect]);

  // Auto-scan on mount
  React.useEffect(() => {
    scanForDevices();
  }, [scanForDevices]);

  return (
    <div className="space-y-8">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-6 border border-blue-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
              <Wifi className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700">
                {websocketState.charAt(0).toUpperCase() + websocketState.slice(1)}
              </div>
              <div className="text-sm text-blue-600">Connection Status</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-2xl p-6 border border-emerald-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700">
                {status.packets_received.toLocaleString()}
              </div>
              <div className="text-sm text-emerald-600">Packets Received</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-yellow-100 rounded-2xl p-6 border border-amber-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-xl">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                status.connection_quality === 'good' ? 'text-green-600' :
                status.connection_quality === 'fair' ? 'text-yellow-600' :
                status.connection_quality === 'poor' ? 'text-red-600' :
                'text-gray-600'
              }`}>
                {status.connection_quality.charAt(0).toUpperCase() + status.connection_quality.slice(1)}
              </div>
              <div className="text-sm text-amber-600">Signal Quality</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Device Connection */}
        <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
            <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full mr-4"></div>
            Device Connection
          </h2>

          {error && (
            <div className="mb-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-xl">
              <div className="flex items-center">
                <XCircle className="w-5 h-5 text-red-600 mr-3" />
                <span className="font-medium text-red-700">{error}</span>
              </div>
            </div>
          )}

          {!isConnected ? (
            <div className="space-y-6">
              {/* Device Selection */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <label className="block font-semibold text-gray-700">Select Device</label>
                  <button
                    onClick={scanForDevices}
                    disabled={isScanning}
                    className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 font-medium transition-all duration-200"
                  >
                    <Search className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                    <span>{isScanning ? 'Scanning...' : 'Scan'}</span>
                  </button>
                </div>
                
                <select
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm font-medium"
                  disabled={isScanning}
                >
                  <option value="">Select a Muse device...</option>
                  {devices.map((device) => (
                    <option key={device.address} value={device.address}>
                      {device.name} - {device.address}
                      {device.rssi && ` (${device.rssi}dBm)`}
                    </option>
                  ))}
                </select>

                {devices.length === 0 && !isScanning && (
                  <div className="mt-4 p-3 bg-amber-50/80 border border-amber-200/50 rounded-xl">
                    <p className="text-sm text-amber-700 font-medium">
                      No devices found. Make sure your Muse S is in pairing mode.
                    </p>
                  </div>
                )}
              </div>

              {/* Advanced Settings */}
              <div>
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 font-medium"
                >
                  <Settings className="w-5 h-5" />
                  <span>Advanced Settings</span>
                </button>
                
                {showAdvanced && (
                  <div className="mt-4 p-6 bg-gray-50/80 rounded-xl space-y-4">
                    <div>
                      <label className="block font-medium text-gray-700 mb-2">Preset Mode</label>
                      <select
                        value={config.preset}
                        onChange={(e) => setConfig(prev => ({ ...prev, preset: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="p21">Basic EEG (p21)</option>
                        <option value="p1034">Sleep Mode (p1034)</option>
                        <option value="p1035">Full Sensors (p1035)</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block font-medium text-gray-700 mb-2">Duration (0 = continuous)</label>
                      <input
                        type="number"
                        min="0"
                        value={config.duration_seconds}
                        onChange={(e) => setConfig(prev => ({ 
                          ...prev, 
                          duration_seconds: parseInt(e.target.value) || 0 
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                        placeholder="Seconds"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.save_raw}
                          onChange={(e) => setConfig(prev => ({ ...prev, save_raw: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span className="font-medium text-gray-700">Save raw data</span>
                      </label>
                      
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.verbose}
                          onChange={(e) => setConfig(prev => ({ ...prev, verbose: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span className="font-medium text-gray-700">Verbose logging</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Connect Button */}
              <button
                onClick={handleConnect}
                disabled={!selectedDevice || isConnecting}
                className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
              >
                <Play className={`w-6 h-6 ${isConnecting ? 'animate-pulse' : ''}`} />
                <span>{isConnecting ? 'Connecting...' : 'Connect & Start Session'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Connected Status */}
              <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-100 border border-green-200/50 rounded-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <h3 className="font-bold text-green-800 text-xl">Device Connected</h3>
                  {status.active && (
                    <div className="ml-auto flex items-center space-x-2 bg-green-500 text-white px-3 py-1 rounded-lg">
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      <span className="font-semibold text-sm">LIVE</span>
                    </div>
                  )}
                </div>
                <p className="text-green-700 font-medium mb-4">
                  {devices.find(d => d.address === selectedDevice)?.name || selectedDevice}
                </p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/70 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-gray-800">{status.packets_received.toLocaleString()}</div>
                    <div className="text-sm text-gray-600">Total Packets</div>
                  </div>
                  <div className="bg-white/70 p-4 rounded-lg text-center">
                    <div className={`text-2xl font-bold capitalize ${
                      status.connection_quality === 'good' ? 'text-green-600' :
                      status.connection_quality === 'fair' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {status.connection_quality}
                    </div>
                    <div className="text-sm text-gray-600">Signal Quality</div>
                  </div>
                </div>
              </div>

              {/* Disconnect Button */}
              <button
                onClick={onDisconnect}
                className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl hover:from-red-600 hover:to-rose-700 shadow-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
              >
                <Square className="w-6 h-6" />
                <span>Disconnect Device</span>
              </button>
            </div>
          )}
        </div>

        {/* Data Status */}
        <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
            <div className="w-1 h-8 bg-gradient-to-b from-emerald-500 to-teal-600 rounded-full mr-4"></div>
            Data Streams
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-gray-700">EEG Channels</div>
                  <div className="text-sm text-blue-600">Brain wave signals</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full shadow-lg ${
                  dataStatus.eeg ? 'bg-gradient-to-r from-green-400 to-emerald-500 animate-pulse' : 'bg-gray-300'
                }`} />
                <span className="font-bold text-gray-800">7 Active</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-rose-50 rounded-xl border border-red-100">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-red-400 to-red-600 rounded-lg">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-gray-700">Heart Rate</div>
                  <div className="text-sm text-red-600">PPG sensor data</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full shadow-lg ${
                  dataStatus.heartRate ? 'bg-gradient-to-r from-red-400 to-rose-500 animate-pulse' : 'bg-gray-300'
                }`} />
                <span className="font-bold text-gray-800">-- BPM</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-100">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-lg">
                  <Wifi className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-gray-700">WebSocket</div>
                  <div className="text-sm text-emerald-600">Real-time connection</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full shadow-lg ${
                  dataStatus.websocket ? 'bg-gradient-to-r from-green-400 to-emerald-500' : 'bg-gray-300'
                }`} />
                <span className={`font-bold capitalize ${
                  dataStatus.websocket ? 'text-emerald-600' : 'text-gray-600'
                }`}>
                  {websocketState}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardTab;