// Heart Rate Tab - Dedicated heart rate monitoring

import React from 'react';
import { Heart, Activity, TrendingUp } from 'lucide-react';
import HeartRateChart from './HeartRateChart';
import type { HeartRatePoint } from '../types/muse';

interface HeartRateTabProps {
  data: HeartRatePoint[];
  currentRate?: number;
  isReceivingData: boolean;
}

const HeartRateTab: React.FC<HeartRateTabProps> = ({ 
  data, 
  currentRate, 
  isReceivingData 
}) => {
  const averageRate = data.length > 0 
    ? Math.round(data.reduce((sum, point) => sum + point.bpm, 0) / data.length)
    : 0;

  const maxRate = data.length > 0 ? Math.max(...data.map(point => point.bpm)) : 0;
  const minRate = data.length > 0 ? Math.min(...data.map(point => point.bpm)) : 0;

  const getHRZone = (rate: number) => {
    if (rate === 0) return { zone: 'No Data', color: 'text-gray-500', bg: 'bg-gray-100' };
    if (rate < 60) return { zone: 'Rest', color: 'text-blue-600', bg: 'bg-blue-100' };
    if (rate < 100) return { zone: 'Normal', color: 'text-green-600', bg: 'bg-green-100' };
    if (rate < 140) return { zone: 'Elevated', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    if (rate < 180) return { zone: 'High', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { zone: 'Maximum', color: 'text-red-600', bg: 'bg-red-100' };
  };

  const currentZone = getHRZone(currentRate || 0);

  return (
    <div className="space-y-8">
      {/* Heart Rate Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-red-50 to-rose-100 rounded-2xl p-6 border border-red-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700">
                {currentRate ? Math.round(currentRate) : '--'}
              </div>
              <div className="text-sm text-red-600">Current BPM</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-6 border border-blue-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700">{averageRate || '--'}</div>
              <div className="text-sm text-blue-600">Average BPM</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-2xl p-6 border border-emerald-200">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700">{maxRate || '--'}</div>
              <div className="text-sm text-emerald-600">Peak BPM</div>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl p-6 border-2 ${currentZone.bg} border-opacity-50`}>
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-xl ${currentZone.bg}`}>
              <Heart className={`w-6 h-6 ${currentZone.color}`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${currentZone.color}`}>{currentZone.zone}</div>
              <div className="text-sm text-gray-600">HR Zone</div>
            </div>
          </div>
        </div>
      </div>

      {/* Heart Rate Zones Guide */}
      <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <div className="w-1 h-8 bg-gradient-to-b from-red-500 to-rose-600 rounded-full mr-4"></div>
          Heart Rate Zones
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-700">Rest</div>
              <div className="text-sm text-blue-600">&lt; 60 BPM</div>
              <div className="text-xs text-gray-500 mt-1">Recovery & Sleep</div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200">
            <div className="text-center">
              <div className="text-lg font-bold text-green-700">Normal</div>
              <div className="text-sm text-green-600">60-100 BPM</div>
              <div className="text-xs text-gray-500 mt-1">Everyday Activities</div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl border border-yellow-200">
            <div className="text-center">
              <div className="text-lg font-bold text-yellow-700">Elevated</div>
              <div className="text-sm text-yellow-600">100-140 BPM</div>
              <div className="text-xs text-gray-500 mt-1">Light Exercise</div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200">
            <div className="text-center">
              <div className="text-lg font-bold text-orange-700">High</div>
              <div className="text-sm text-orange-600">140-180 BPM</div>
              <div className="text-xs text-gray-500 mt-1">Intense Exercise</div>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-xl border border-red-200">
            <div className="text-center">
              <div className="text-lg font-bold text-red-700">Maximum</div>
              <div className="text-sm text-red-600">&gt; 180 BPM</div>
              <div className="text-xs text-gray-500 mt-1">Peak Performance</div>
            </div>
          </div>
        </div>
      </div>

      {/* Heart Rate Chart */}
      <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <div className="w-1 h-8 bg-gradient-to-b from-red-500 to-rose-600 rounded-full mr-4"></div>
            Heart Rate Trend
          </h2>
          
          {isReceivingData && (
            <div className="flex items-center space-x-2 bg-red-100 text-red-700 px-4 py-2 rounded-xl">
              <Heart className="w-4 h-4 animate-pulse" />
              <span className="font-semibold">Live Monitor</span>
            </div>
          )}
        </div>

        {data.length > 0 ? (
          <div>
            <HeartRateChart
              data={data}
              currentRate={currentRate}
              height={400}
            />
            
            {/* Session Summary */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-50/80 rounded-xl text-center">
                <div className="text-lg font-bold text-gray-700">{data.length}</div>
                <div className="text-sm text-gray-500">Data Points</div>
              </div>
              
              <div className="p-4 bg-gray-50/80 rounded-xl text-center">
                <div className="text-lg font-bold text-gray-700">{minRate}</div>
                <div className="text-sm text-gray-500">Minimum BPM</div>
              </div>
              
              <div className="p-4 bg-gray-50/80 rounded-xl text-center">
                <div className="text-lg font-bold text-gray-700">
                  {data.length > 1 ? Math.round((data[data.length - 1].timestamp - data[0].timestamp) / 1000) : 0}s
                </div>
                <div className="text-sm text-gray-500">Session Duration</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-96 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <div className="text-xl font-semibold">No Heart Rate Data</div>
              <div className="text-sm">Connect a device to start monitoring heart rate</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeartRateTab;