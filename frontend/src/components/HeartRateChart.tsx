// Heart Rate Chart Component - Real-time heart rate monitoring with zones

import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine, Tooltip } from 'recharts';
import type { HeartRatePoint } from '../types/muse';
import { HEART_RATE_ZONES } from '../types/muse';
import { Heart, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface HeartRateChartProps {
  data: HeartRatePoint[];
  currentRate?: number | null;
  height?: number;
  className?: string;
}

const HeartRateChart: React.FC<HeartRateChartProps> = ({
  data,
  currentRate,
  height = 200,
  className = ''
}) => {
  // Transform data for chart
  const chartData = useMemo(() => {
    return data.map((point, index) => ({
      index,
      bpm: point.bpm,
      timestamp: new Date(point.timestamp).toLocaleTimeString(),
      zone: point.zone
    }));
  }, [data]);

  // Calculate current zone
  const currentZone = useMemo(() => {
    if (!currentRate) return null;
    return HEART_RATE_ZONES.find(zone => 
      currentRate >= zone.min && currentRate < zone.max
    );
  }, [currentRate]);

  // Calculate trend (last 5 readings)
  const trend = useMemo(() => {
    if (data.length < 5) return 'stable';
    
    const recent = data.slice(-5);
    const avg1 = recent.slice(0, 2).reduce((sum, p) => sum + p.bpm, 0) / 2;
    const avg2 = recent.slice(-2).reduce((sum, p) => sum + p.bpm, 0) / 2;
    
    if (avg2 > avg1 + 3) return 'up';
    if (avg2 < avg1 - 3) return 'down';
    return 'stable';
  }, [data]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-2 border rounded shadow">
          <p className="font-semibold">{`${data.bpm} BPM`}</p>
          <p className="text-sm text-gray-600">{data.timestamp}</p>
          <p className="text-sm capitalize" style={{ color: currentZone?.color }}>
            {data.zone} zone
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg p-4 ${className}`}>
      {/* Header with current heart rate */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-3">
          <Heart 
            className={`w-6 h-6 ${currentRate ? 'text-red-500 animate-pulse' : 'text-gray-400'}`} 
          />
          <h3 className="text-lg font-semibold text-gray-800">Heart Rate</h3>
        </div>
        
        {/* Current rate display */}
        <div className="text-right">
          <div className="text-3xl font-bold" style={{ color: currentZone?.color || '#666' }}>
            {currentRate ? Math.round(currentRate) : '--'}
          </div>
          <div className="text-sm text-gray-600">BPM</div>
        </div>
      </div>

      {/* Zone and trend indicators */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-4">
          {/* Current zone */}
          <div className="flex items-center space-x-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: currentZone?.color || '#ccc' }}
            />
            <span className="text-sm font-medium capitalize">
              {currentZone?.name || 'Unknown'} Zone
            </span>
          </div>
          
          {/* Trend indicator */}
          <div className="flex items-center space-x-1">
            {trend === 'up' && <TrendingUp className="w-4 h-4 text-red-500" />}
            {trend === 'down' && <TrendingDown className="w-4 h-4 text-green-500" />}
            {trend === 'stable' && <Minus className="w-4 h-4 text-gray-500" />}
            <span className="text-sm text-gray-600 capitalize">{trend}</span>
          </div>
        </div>
        
        {/* Data info */}
        <div className="text-sm text-gray-500">
          {data.length} readings
        </div>
      </div>

      {/* Chart */}
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="index"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#666' }}
            />
            <YAxis 
              domain={[40, 180]}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#666' }}
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Zone reference lines */}
            {HEART_RATE_ZONES.map((zone) => (
              <ReferenceLine 
                key={zone.name}
                y={zone.max}
                stroke={zone.color}
                strokeDasharray="2 2"
                strokeOpacity={0.5}
              />
            ))}
            
            <Line
              type="monotone"
              dataKey="bpm"
              stroke="#e53e3e"
              strokeWidth={2}
              dot={{ fill: '#e53e3e', strokeWidth: 0, r: 3 }}
              activeDot={{ r: 5, stroke: '#e53e3e', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center" style={{ height }}>
          <div className="text-center text-gray-500">
            <Heart className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <div className="text-sm">No heart rate data</div>
            <div className="text-xs">Waiting for PPG signal...</div>
          </div>
        </div>
      )}

      {/* Heart rate zones legend */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        {HEART_RATE_ZONES.map((zone) => (
          <div key={zone.name} className="text-center">
            <div 
              className="w-full h-2 rounded mb-1"
              style={{ backgroundColor: zone.color }}
            />
            <div className="text-xs font-medium">{zone.name}</div>
            <div className="text-xs text-gray-500">
              {zone.min}-{zone.max}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HeartRateChart;