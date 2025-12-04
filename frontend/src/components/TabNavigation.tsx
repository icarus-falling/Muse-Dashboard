// Tab Navigation Component - Modern tabbed interface

import React from 'react';
import { Brain, Activity, Heart, Settings, BarChart3 } from 'lucide-react';

export type TabType = 'dashboard' | 'eeg' | 'heart-rate' | 'analytics' | 'settings';

interface Tab {
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const tabs: Tab[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: Brain,
    description: 'Overview and device control'
  },
  {
    id: 'eeg',
    label: 'EEG Waves',
    icon: Activity,
    description: 'Real-time brain wave monitoring'
  },
  {
    id: 'heart-rate',
    label: 'Heart Rate',
    icon: Heart,
    description: 'PPG heart rate analysis'
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    description: 'Session data and insights'
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    description: 'Configuration and preferences'
  }
];

const TabNavigation: React.FC<TabNavigationProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-2">
      <div className="flex space-x-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                flex items-center space-x-3 px-6 py-4 rounded-xl font-medium transition-all duration-200 flex-1
                ${isActive 
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg transform scale-105' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                }
              `}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
              <div className="text-left">
                <div className="font-semibold">{tab.label}</div>
                <div className={`text-xs ${isActive ? 'text-blue-100' : 'text-gray-400'}`}>
                  {tab.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TabNavigation;