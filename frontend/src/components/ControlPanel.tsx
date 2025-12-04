// Control Panel Component - Device connection and session management

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Square, 
  Wifi, 
  WifiOff, 
  Search, 
  Settings,
  RefreshCw,
  CheckCircle,
  XCircle
} from 'lucide-react';
import type { DeviceInfo, SessionConfig, StreamingStatus } from '../types/muse';
import { museApi } from '../services/api';

interface ControlPanelProps {
  onConnect: (deviceAddress: string, config: SessionConfig) => Promise<void>;
  onDisconnect: () => Promise<void>;
  status: StreamingStatus;
  isConnected: boolean;
  className?: string;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  onConnect,
  onDisconnect,
  status,
  isConnected,
  className = ''
}) => {
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  
  // Session configuration
  const [config, setConfig] = useState<SessionConfig>({
    preset: 'p1035',
    duration_seconds: 0,
    save_raw: false,
    verbose: false
  });

  // Scan for devices
  const scanForDevices = async () => {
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
  };

  // Connect to selected device
  const handleConnect = async () => {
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
  };

  // Disconnect from device
  const handleDisconnect = async () => {
    setError(null);
    try {
      await onDisconnect();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disconnect failed');
    }
  };

  // Auto-scan on mount
  useEffect(() => {
    scanForDevices();
  }, []);

  // Get connection status color and icon
  const getStatusIndicator = () => {
    if (status.active && isConnected) {
      return { icon: CheckCircle, color: 'text-green-500', text: 'Streaming' };
    } else if (isConnected) {
      return { icon: Wifi, color: 'text-yellow-500', text: 'Connected' };
    } else if (isConnecting) {
      return { icon: RefreshCw, color: 'text-blue-500', text: 'Connecting...' };
    } else {
      return { icon: WifiOff, color: 'text-gray-500', text: 'Disconnected' };
    }
  };

  const statusIndicator = getStatusIndicator();
  const StatusIcon = statusIndicator.icon;

  return (
    <div className={`bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-2 h-8 bg-gradient-to-b from-indigo-500 to-purple-600 rounded-full"></div>
          <h2 className="text-2xl font-bold text-gray-800">Muse Control</h2>
        </div>
        <div className="flex items-center space-x-3 px-4 py-2 rounded-xl shadow-lg">
          <StatusIcon 
            className={`w-5 h-5 ${statusIndicator.color} ${isConnecting ? 'animate-spin' : ''}`} 
          />
          <span className={`font-semibold ${statusIndicator.color}`}>
            {statusIndicator.text}
          </span>
        </div>
      </div>

      {/* Error display */}
      {error && (
        <div className="mb-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-xl shadow-lg">
          <div className="flex items-center">
            <div className="p-1 bg-red-100 rounded-full mr-3">
              <XCircle className="w-4 h-4 text-red-600" />
            </div>
            <span className="font-medium text-red-700">{error}</span>
          </div>
        </div>
      )}

      {!isConnected ? (
        <>
          {/* Device Selection */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <label className="block font-semibold text-gray-700">
                Select Device
              </label>
              <button
                onClick={scanForDevices}
                disabled={isScanning}
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 shadow-lg font-medium transition-all duration-200"
              >
                <Search className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning...' : 'Scan'}</span>
              </button>
            </div>
            
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm shadow-sm font-medium"
              disabled={isScanning}
            >
              <option value="">Select a Muse device...</option>
              {devices.map((device) => (
                <option key={device.address} value={device.address}>
                  {device.name} ({device.address})
                  {device.rssi && ` - ${device.rssi}dBm`}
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

          {/* Settings */}
          <div className="mb-8">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 font-medium transition-colors duration-200"
            >
              <Settings className="w-5 h-5" />
              <span>Advanced Settings</span>
            </button>
            
            {showSettings && (
              <div className="mt-4 p-5 bg-gradient-to-br from-gray-50 to-slate-100 rounded-xl border border-gray-200 space-y-4 shadow-inner">
                <div>
                  <label className="block font-medium text-gray-700 mb-2">
                    Preset Mode
                  </label>
                  <select
                    value={config.preset}
                    onChange={(e) => setConfig(prev => ({ ...prev, preset: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="p21">Basic EEG (p21)</option>
                    <option value="p1034">Sleep Mode 1 (p1034)</option>
                    <option value="p1035">Full Sensors (p1035)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block font-medium text-gray-700 mb-2">
                    Duration (seconds, 0 = continuous)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={config.duration_seconds}
                    onChange={(e) => setConfig(prev => ({ 
                      ...prev, 
                      duration_seconds: parseInt(e.target.value) || 0 
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div className="grid grid-cols-1 gap-3">
                  <label className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/50 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.save_raw}
                      onChange={(e) => setConfig(prev => ({ 
                        ...prev, 
                        save_raw: e.target.checked 
                      }))}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-700">Save raw data</span>
                  </label>
                  
                  <label className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/50 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.verbose}
                      onChange={(e) => setConfig(prev => ({ 
                        ...prev, 
                        verbose: e.target.checked 
                      }))}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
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
            className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
          >
            <Play className={`w-6 h-6 ${isConnecting ? 'animate-pulse' : ''}`} />
            <span>{isConnecting ? 'Connecting...' : 'Connect & Start'}</span>
          </button>
        </>
      ) : (
        <>
          {/* Connected Status */}
          <div className="mb-8 p-6 bg-gradient-to-br from-green-50 to-emerald-100 border border-green-200/50 rounded-xl shadow-lg">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <h3 className="font-bold text-green-800 text-lg">Device Connected</h3>
                </div>
                <p className="text-green-700 font-medium mb-3">
                  {devices.find(d => d.address === selectedDevice)?.name || selectedDevice}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/60 p-3 rounded-lg">
                    <span className="text-gray-600 text-sm">Packets</span>
                    <div className="font-bold text-lg text-gray-800">{status.packets_received.toLocaleString()}</div>
                  </div>
                  <div className="bg-white/60 p-3 rounded-lg">
                    <span className="text-gray-600 text-sm">Quality</span>
                    <div className={`font-bold text-lg capitalize ${
                      status.connection_quality === 'good' ? 'text-green-600' :
                      status.connection_quality === 'fair' ? 'text-yellow-600' :
                      status.connection_quality === 'poor' ? 'text-red-600' :
                      'text-gray-600'
                    }`}>
                      {status.connection_quality}
                    </div>
                  </div>
                </div>
              </div>
              
              {status.active && (
                <div className="flex items-center space-x-2 bg-green-500 text-white px-3 py-2 rounded-lg shadow-lg">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  <span className="font-semibold">LIVE</span>
                </div>
              )}
            </div>
          </div>

          {/* Disconnect Button */}
          <button
            onClick={handleDisconnect}
            className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl hover:from-red-600 hover:to-rose-700 shadow-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
          >
            <Square className="w-6 h-6" />
            <span>Disconnect</span>
          </button>
        </>
      )}

      {/* Quick Info */}
      <div className="mt-8 pt-6 border-t border-gray-200/50">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-xl text-center border border-blue-200">
            <div className="text-xl font-bold text-blue-700">
              {status.packets_received.toLocaleString()}
            </div>
            <div className="text-xs font-medium text-blue-600 mt-1">Packets</div>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-xl text-center border border-purple-200">
            <div className="text-xl font-bold text-purple-700">
              {devices.length}
            </div>
            <div className="text-xs font-medium text-purple-600 mt-1">Devices</div>
          </div>
          <div className={`p-3 rounded-xl text-center border ${
            status.connection_quality === 'good' ? 'bg-gradient-to-br from-green-50 to-green-100 border-green-200' :
            status.connection_quality === 'fair' ? 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200' :
            status.connection_quality === 'poor' ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-200' :
            'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200'
          }`}>
            <div className={`text-xl font-bold ${
              status.connection_quality === 'good' ? 'text-green-700' :
              status.connection_quality === 'fair' ? 'text-yellow-700' :
              status.connection_quality === 'poor' ? 'text-red-700' :
              'text-gray-700'
            }`}>
              {status.connection_quality === 'unknown' ? '--' : 
               status.connection_quality.charAt(0).toUpperCase() + status.connection_quality.slice(1)}
            </div>
            <div className={`text-xs font-medium mt-1 ${
              status.connection_quality === 'good' ? 'text-green-600' :
              status.connection_quality === 'fair' ? 'text-yellow-600' :
              status.connection_quality === 'poor' ? 'text-red-600' :
              'text-gray-600'
            }`}>Quality</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;