// EEG Tab - Dedicated EEG wave visualization

import React from 'react';
import { Activity, Brain, Zap } from 'lucide-react';
import EEGChart from './EEGChart';
import type { EEGChannelData } from '../types/muse';

interface EEGTabProps {
  data: EEGChannelData[];
  isReceivingData: boolean;
}

const EEGTab: React.FC<EEGTabProps> = ({ data, isReceivingData }) => {
  const activeChannels = data.filter(ch => ch.data.length > 0).length;
  const totalSamples = data.reduce((sum, ch) => sum + ch.data.length, 0);

  return (
    <div className="space-y-8">
      {/* EEG Status Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-6 border border-blue-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700">{activeChannels}/7</div>
              <div className="text-sm text-blue-600">Active Channels</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-2xl p-6 border border-emerald-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700">{totalSamples.toLocaleString()}</div>
              <div className="text-sm text-emerald-600">Total Samples</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-violet-100 rounded-2xl p-6 border border-purple-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className={`text-2xl font-bold ${isReceivingData ? 'text-green-600' : 'text-gray-600'}`}>
                {isReceivingData ? 'LIVE' : 'IDLE'}
              </div>
              <div className="text-sm text-purple-600">Signal Status</div>
            </div>
          </div>
        </div>
      </div>

      {/* Channel Status Grid */}
      <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full mr-4"></div>
          EEG Channel Status
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.map((channel) => {
            const isActive = channel.data.length > 0;
            const sampleCount = channel.data.length;
            
            return (
              <div
                key={channel.name}
                className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 shadow-lg'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`font-bold ${isActive ? 'text-green-700' : 'text-gray-500'}`}>
                    {channel.name}
                  </h3>
                  <div className={`w-3 h-3 rounded-full ${
                    isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                  }`} />
                </div>
                
                <div className={`text-lg font-semibold ${isActive ? 'text-green-600' : 'text-gray-400'}`}>
                  {sampleCount.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">samples</div>
                
                {isActive && (
                  <div className="mt-2 text-xs text-green-600 font-medium">
                    📡 Receiving data
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* EEG Waveform Chart */}
      <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full mr-4"></div>
            Real-time EEG Waveforms
          </h2>
          
          {isReceivingData && (
            <div className="flex items-center space-x-2 bg-green-100 text-green-700 px-4 py-2 rounded-xl">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="font-semibold">Live Stream</span>
            </div>
          )}
        </div>

        {activeChannels > 0 ? (
          <EEGChart 
            data={data}
            height={600}
            showLegend={true}
          />
        ) : (
          <div className="h-96 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <div className="text-xl font-semibold">No EEG Data</div>
              <div className="text-sm">Connect a device to start monitoring brain waves</div>
            </div>
          </div>
        )}

        {/* Channel Legend */}
        {activeChannels > 0 && (
          <div className="mt-6 p-4 bg-gray-50/80 rounded-xl">
            <h3 className="font-semibold text-gray-700 mb-3">Channel Locations</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 text-sm">
              {data.map((channel) => (
                <div key={channel.name} className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: channel.color || '#3B82F6' }}
                  />
                  <span className="font-medium text-gray-600">{channel.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EEGTab;