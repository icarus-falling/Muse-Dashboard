// EEG Chart Component - Real-time brain wave visualization

import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';
import type { EEGChannelData } from '../types/muse';

interface EEGChartProps {
  data: EEGChannelData[];
  height?: number;
  showLegend?: boolean;
  className?: string;
}

const EEGChart: React.FC<EEGChartProps> = ({ 
  data, 
  height = 300, 
  showLegend = true,
  className = '' 
}) => {
  // Transform data for Recharts format
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Find the maximum number of data points across all channels
    const maxLength = Math.max(...data.map(channel => channel.data.length));
    if (maxLength === 0) return [];
    
    // Create combined data array
    const combined: any[] = [];
    
    // Take only the most recent 200 points for performance
    const displayPoints = Math.min(200, maxLength);
    const startIndex = Math.max(0, maxLength - displayPoints);
    
    for (let i = startIndex; i < maxLength; i++) {
      const point: any = { index: i - startIndex };
      
      data.forEach(channel => {
        if (i < channel.data.length) {
          point[channel.name] = channel.data[i]?.value || null;
        }
      });
      
      combined.push(point);
    }
    
    return combined;
  }, [data]);

  // Calculate Y-axis domain based on current data
  const yAxisDomain = useMemo(() => {
    if (chartData.length === 0) return [-100, 100];
    
    let min = Infinity;
    let max = -Infinity;
    
    data.forEach(channel => {
      channel.data.forEach(point => {
        if (point.value < min) min = point.value;
        if (point.value > max) max = point.value;
      });
    });
    
    if (min === Infinity) return [-100, 100];
    
    // Add 20% padding
    const padding = (max - min) * 0.2;
    return [min - padding, max + padding];
  }, [chartData, data]);

  if (!data || data.length === 0) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-gray-500">
          <div className="text-lg font-semibold">No EEG Data</div>
          <div className="text-sm">Waiting for device connection...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-lg p-4 ${className}`}>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          EEG Brain Waves
        </h3>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-600">
            Channels: {data.filter(ch => ch.data.length > 0).length}/7
          </div>
          <div className="text-sm text-gray-600">
            Points: {chartData.length}
          </div>
        </div>
      </div>
      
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
            domain={yAxisDomain}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: '#666' }}
            label={{ value: 'μV', angle: -90, position: 'insideLeft' }}
          />
          {showLegend && (
            <Legend 
              wrapperStyle={{ fontSize: '12px' }}
              iconType="line"
            />
          )}
          
          {data.map((channel) => (
            <Line
              key={channel.name}
              type="monotone"
              dataKey={channel.name}
              stroke={channel.color}
              strokeWidth={1.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false} // Disable animation for better performance
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      
      {/* Channel status indicators */}
      <div className="mt-4 grid grid-cols-7 gap-2">
        {data.map((channel) => (
          <div key={channel.name} className="text-center">
            <div 
              className={`w-3 h-3 rounded-full mx-auto mb-1 ${
                channel.data.length > 0 ? 'animate-pulse' : 'bg-gray-300'
              }`}
              style={{ 
                backgroundColor: channel.data.length > 0 ? channel.color : undefined
              }}
            />
            <div className="text-xs font-mono text-gray-600">
              {channel.name}
            </div>
            <div className="text-xs text-gray-500">
              {channel.data.length > 0 
                ? `${channel.data[channel.data.length - 1]?.value.toFixed(0)}μV`
                : '--'
              }
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EEGChart;