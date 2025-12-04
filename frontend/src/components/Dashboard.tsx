// Main Dashboard Component - Modern tabbed interface for Muse S data visualization

import React, { useState, useCallback } from 'react';
import { Brain } from 'lucide-react';
import type { SessionConfig } from '../types/muse';
import { museApi } from '../services/api';
import { useMuseDashboard } from '../hooks/useMuseStream';
import TabNavigation, { type TabType } from './TabNavigation';
import DashboardTab from './DashboardTab';
import EEGTab from './EEGTab';
import HeartRateTab from './HeartRateTab';

const Dashboard: React.FC = () => {
  const {
    websocket,
    eegData,
    heartRateData,
    streamingStatus,
    clearAllData
  } = useMuseDashboard();

  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  // Handle device connection
  const handleConnect = useCallback(async (deviceAddress: string, config: SessionConfig) => {
    setError(null);
    clearAllData();
    
    try {
      const response = await museApi.connectDevice(deviceAddress, config);
      if (!response.success) {
        throw new Error(response.error || 'Connection failed');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Connection failed';
      setError(errorMsg);
      throw err; // Re-throw so ControlPanel can handle it too
    }
  }, [clearAllData]);

  // Handle device disconnection
  const handleDisconnect = useCallback(async () => {
    setError(null);
    
    try {
      const response = await museApi.disconnectDevice();
      if (!response.success) {
        throw new Error(response.error || 'Disconnect failed');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Disconnect failed';
      setError(errorMsg);
      throw err;
    }
  }, []);

  // Calculate data reception status
  const dataStatus = {
    eeg: eegData.isReceivingData,
    heartRate: heartRateData.isReceivingData,
    websocket: websocket.state === 'connected'
  };

  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardTab
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
            status={streamingStatus.status}
            isConnected={streamingStatus.isConnected}
            websocketState={websocket.state}
            dataStatus={dataStatus}
          />
        );
      case 'eeg':
        return (
          <EEGTab
            data={eegData.channelData}
            isReceivingData={eegData.isReceivingData}
          />
        );
      case 'heart-rate':
        return (
          <HeartRateTab
            data={heartRateData.heartRateData}
            currentRate={heartRateData.currentRate || undefined}
            isReceivingData={heartRateData.isReceivingData}
          />
        );
      case 'analytics':
        return (
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-12 text-center">
            <div className="text-gray-500">
              <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <div className="text-xl font-semibold">Analytics Coming Soon</div>
              <div className="text-sm">Advanced data analysis and insights will be available here</div>
            </div>
          </div>
        );
      case 'settings':
        return (
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-12 text-center">
            <div className="text-gray-500">
              <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <div className="text-xl font-semibold">Settings Coming Soon</div>
              <div className="text-sm">Configuration options will be available here</div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="p-6 pb-4">
        <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                  Muse S Dashboard
                </h1>
                <p className="text-gray-500 text-lg mt-1">Real-time EEG and biometric monitoring</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Global error display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="text-red-700 font-medium">
                <strong>Error:</strong> {error}
              </div>
            </div>
          </div>
        )}
        
        {/* WebSocket error display */}
        {websocket.error && (
          <div className="mt-4 p-4 bg-amber-50/80 backdrop-blur-sm border border-amber-200/50 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="text-amber-700 font-medium">
                <strong>Connection Issue:</strong> {websocket.error}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Tab Navigation */}
      <div className="px-6 pb-6">
        <TabNavigation 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
        />
      </div>

      {/* Tab Content */}
      <div className="px-6 pb-8">
        {renderTabContent()}
      </div>

    </div>
  );
};

export default Dashboard;