# Muse Dashboard 🧠

**A comprehensive real-time EEG monitoring dashboard for Muse S headbands with SQLite database storage**

[![Python 3.9+](https://img.shields.io/badge/python-3.9+-blue.svg)](https://www.python.org/downloads/)
[![React 18](https://img.shields.io/badge/React-18-61dafb)](https://reactjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Complete Solution!** Real-time EEG monitoring with modern web dashboard, persistent data storage, and comprehensive analysis tools.

## ✨ Features

### 🎯 **Real-Time Monitoring**
- **7-Channel EEG**: TP9, AF7, AF8, TP10, FPz, AUX_R, AUX_L at 256 Hz
- **Heart Rate**: Real-time PPG-based BPM calculation with confidence metrics
- **IMU Data**: 3-axis accelerometer and gyroscope for motion tracking
- **Live Dashboard**: Interactive web interface with real-time charts

### 🗄️ **Data Storage & Management**
- **SQLite Database**: Persistent storage for all recording sessions
- **Session Tracking**: Complete metadata with device info and timing
- **RESTful API**: Easy programmatic access to historical data
- **Batch Processing**: Optimized high-throughput data insertion

### 🎨 **Modern Web Interface**
- **Tabbed Dashboard**: Organized interface (Dashboard, EEG, Heart Rate, Analytics, Settings)
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Real-Time Updates**: WebSocket streaming for instant data visualization
- **Clean Styling**: Modern UI with Tailwind CSS

### 🔧 **Developer Experience**
- **FastAPI Backend**: Automatic API documentation and validation
- **TypeScript Frontend**: Type-safe React components and hooks  
- **Hot Reload**: Development-friendly with instant updates
- **Comprehensive Testing**: Built-in test suite for reliability

## 🚀 Installation

### Prerequisites
- **Windows 10/11** with Bluetooth LE support
- **Python 3.9+** 
- **Node.js 16+** and npm
- **Muse S EEG headband**

### Setup Steps

1. **Clone the repository**
```bash
git clone https://github.com/icarus-falling/Muse-Dashboard.git
cd Muse-Dashboard
```

2. **Install Python dependencies**
```bash
cd backend
pip install -r requirements-web.txt
```

3. **Install and build frontend**
```bash
cd ../frontend
npm install
npm run build
```

4. **Start the complete dashboard**
```bash
cd ..
python start_dashboard.py
```

### Required Dependencies
**Backend (Python):**
- `fastapi>=0.104.0` - Web framework
- `uvicorn[standard]>=0.24.0` - ASGI server  
- `bleak>=0.21.0` - Bluetooth Low Energy
- `websockets>=12.0` - Real-time communication
- `numpy>=1.24.0` & `scipy>=1.10.0` - Signal processing

**Frontend (Node.js):**
- React 18 + TypeScript
- Vite (build tooling)
- Tailwind CSS v3.4.0 (styling)
- Recharts (data visualization)
- Lucide React (icons)

## 🚀 Quick Start

### 1. Start the Dashboard
```bash
# From project root directory
python start_dashboard.py
```

### 2. Access the Web Interface
- Open your browser to `http://localhost:8000`
- You'll see a clean, modern dashboard interface

### 3. Connect Your Muse S
1. **Turn on your Muse S headband** (blue blinking light = pairing mode)
2. **Click "Scan for Devices"** in the dashboard
3. **Select your device** from the discovered list
4. **Click "Connect"** to establish connection

### 4. Start Monitoring
1. **Choose sensor preset**: `p1035` (recommended for full sensors)
2. **Set duration**: 0 for continuous, or specific seconds
3. **Enable database storage** (default: enabled)
4. **Click "Start Streaming"**

### 5. Explore the Data
- **Dashboard Tab**: Connection status and overview metrics
- **EEG Tab**: Real-time brainwave visualization (7 channels)
- **Heart Rate Tab**: PPG-based cardiovascular monitoring
- **Analytics Tab**: Historical session data and trends

### 6. Access Your Data
All sessions are automatically saved to SQLite database:
```bash
# View recent sessions
curl http://localhost:8000/api/sessions

# Get specific session data
curl http://localhost:8000/api/sessions/{session_id}/eeg
```

## 🏗️ Architecture

### System Overview
```
Muse Dashboard Architecture
├── 🐍 Backend (Python FastAPI)
│   ├── BLE Communication (bleak)
│   ├── Real-time Data Decoding  
│   ├── SQLite Database Storage
│   ├── WebSocket Streaming
│   └── RESTful API Endpoints
│
├── ⚛️  Frontend (React + TypeScript)
│   ├── Real-time Dashboard
│   ├── Interactive Charts (Recharts)
│   ├── WebSocket Client
│   ├── Responsive Design (Tailwind)
│   └── Component-based Architecture
│
└── 🗃️  Data Layer
    ├── Session Management
    ├── Multi-table SQLite Schema
    ├── Batch Processing
    └── Historical Data Access
```

### Core Components

**Backend (`backend/`):**
- `muse_web_server.py` - FastAPI server with WebSocket support
- `muse_stream_client.py` - Bluetooth LE streaming client
- `muse_database.py` - SQLite database integration
- `muse_realtime_decoder.py` - Real-time packet decoding
- `muse_discovery.py` - Device discovery and management

**Frontend (`frontend/src/`):**
- `components/Dashboard.tsx` - Main dashboard orchestrator
- `components/TabNavigation.tsx` - Tabbed interface system
- `components/EEGTab.tsx` - EEG visualization component
- `components/HeartRateTab.tsx` - Heart rate monitoring
- `hooks/` - Custom React hooks for WebSocket and data management

## 📡 API Endpoints

### Device Management
```http
GET  /api/devices                 # Discover available Muse devices
POST /api/connect/{device_address} # Connect to device and start streaming
POST /api/disconnect              # Stop streaming and disconnect
GET  /api/status                  # Get current connection status
```

### Session Data Access  
```http
GET  /api/sessions                    # List recent recording sessions
GET  /api/sessions/{session_id}       # Get detailed session summary
GET  /api/sessions/{session_id}/eeg   # Get EEG data for session
GET  /api/sessions/{session_id}/ppg   # Get PPG data for session  
GET  /api/sessions/{session_id}/heart_rate # Get heart rate events
```

### Database Management
```http
GET    /api/database/stats            # Database statistics and storage info
DELETE /api/database/cleanup          # Clean up old sessions (admin)
```

### WebSocket Streaming
```
WS /ws                               # Real-time data streaming
```

## 📁 Project Structure

```
Muse-Dashboard/
├── 🐍 backend/                     # Python FastAPI backend
│   ├── muse_web_server.py          # Main web server & API
│   ├── muse_stream_client.py       # BLE streaming client
│   ├── muse_database.py            # SQLite database layer
│   ├── muse_realtime_decoder.py    # Packet decoding
│   ├── muse_discovery.py           # Device discovery
│   └── requirements-web.txt        # Python dependencies
│
├── ⚛️  frontend/                    # React TypeScript frontend  
│   ├── src/
│   │   ├── components/             # React components
│   │   │   ├── Dashboard.tsx       # Main dashboard
│   │   │   ├── TabNavigation.tsx   # Tab interface
│   │   │   ├── EEGTab.tsx         # EEG visualization
│   │   │   ├── HeartRateTab.tsx   # Heart rate monitoring
│   │   │   └── ControlPanel.tsx   # Device controls
│   │   ├── hooks/                 # Custom React hooks
│   │   └── utils/                 # Utility functions
│   ├── package.json               # Node dependencies
│   ├── tailwind.config.js         # Tailwind CSS config
│   └── vite.config.ts             # Vite build config
│
├── 📊 examples/                    # Usage examples & demos
├── 🧪 tests/                      # Test suite
├── 📖 docs/                       # Documentation files
├── 🚀 start_dashboard.py          # Quick start script  
├── 🔧 .gitignore                  # Git ignore rules
└── 📋 README.md                   # This file
```

## 💻 Development

### Backend Development
```bash
cd backend
python muse_web_server.py          # Start with auto-reload
```
- FastAPI automatic API docs at `http://localhost:8000/docs`
- WebSocket endpoint at `ws://localhost:8000/ws`
- Database auto-created at `muse_data.db`

### Frontend Development
```bash
cd frontend  
npm run dev                        # Hot reload development
```
- Development server at `http://localhost:5173`
- Production build: `npm run build`
- TypeScript type checking: `npm run type-check`

### Testing
```bash
# Test database functionality
cd backend && python muse_database.py

# Test streaming (requires Muse S device)
python -c "import asyncio; from backend.muse_stream_client import stream_only; asyncio.run(stream_only(30))"

# Test web server
curl http://localhost:8000/api/database/stats
```

## 🛠️ Configuration

### Sensor Presets
- **p21**: Basic EEG channels only
- **p1034**: Sleep mode with reduced sensors  
- **p1035**: Full sensor suite (recommended) - EEG + PPG + IMU

### Database Settings
- **Auto-storage**: Enabled by default for all sessions
- **Batch size**: 1000 samples per database write (configurable)
- **Cleanup**: Automatically remove sessions older than 30 days
- **File location**: `muse_data.db` (SQLite database)

### WebSocket Streaming
- **Real-time updates**: Every packet streamed to connected clients
- **Connection management**: Automatic reconnection handling
- **Data format**: JSON messages with timestamps

## 🔧 Troubleshooting

### Connection Issues
- **Bluetooth not found**: Enable Bluetooth and restart system
- **Device not discovered**: Put Muse S in pairing mode (blue light)
- **Connection fails**: Try restarting the Muse S headband
- **No data streaming**: Ensure `p1035` preset is selected

### Web Dashboard Issues  
- **Dashboard not loading**: Check if backend is running on port 8000
- **Charts not updating**: Verify WebSocket connection in browser console
- **Build errors**: Clear frontend cache: `cd frontend && npm cache clean --force`

### Database Issues
- **Database locked**: Close any other applications accessing the database
- **Large database size**: Use cleanup endpoint to remove old sessions
- **Query performance**: Database automatically optimized with indexes

### Development Issues
- **Python import errors**: Ensure all dependencies installed: `pip install -r requirements-web.txt`
- **Frontend won't build**: Update Node.js to 16+ and run `npm install`
- **Port conflicts**: Change ports in configuration if 8000/5173 are taken

## 📊 Data Format

### Session Metadata
```json
{
  "session_id": "session_20251204_131103_3330",
  "device_address": "AA:BB:CC:DD:EE:FF", 
  "device_name": "Muse S-1234",
  "preset": "p1035",
  "start_time": "2025-12-04T13:11:03.330332Z",
  "end_time": "2025-12-04T13:12:03.445521Z",
  "total_packets": 2847,
  "eeg_sample_count": 34164,
  "ppg_sample_count": 1823,
  "heart_rate_count": 47
}
```

### Real-time Data Streams
- **EEG**: 7 channels × 12 samples/packet × ~15 packets/second = ~1260 samples/second
- **PPG**: 6 samples/packet × ~15 packets/second = ~90 samples/second  
- **IMU**: 1 sample/packet × ~15 packets/second = ~15 samples/second
- **Heart Rate**: Calculated every ~2 seconds from PPG data

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository** on GitHub
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes** and test thoroughly
4. **Commit your changes**: `git commit -m 'Add amazing feature'`  
5. **Push to your branch**: `git push origin feature/amazing-feature`
6. **Open a Pull Request** with a clear description

### Areas for Contribution
- **Frontend enhancements**: Additional visualizations, improved UI/UX
- **Analysis tools**: Signal processing, frequency analysis, ML integration
- **Mobile support**: React Native or Progressive Web App
- **Documentation**: Tutorials, API docs, usage examples
- **Testing**: Unit tests, integration tests, device compatibility

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Muse S Hardware**: InteraXon's innovative EEG headband platform
- **FastAPI**: Modern, high-performance Python web framework
- **React**: Powerful user interface library with excellent ecosystem
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development  
- **Recharts**: Beautiful and composable charting library for React
- **Bleak**: Cross-platform Bluetooth Low Energy library for Python

## 📞 Support & Documentation

- **🐛 Issues**: [GitHub Issues](https://github.com/icarus-falling/Muse-Dashboard/issues)
- **📖 Setup Guide**: [SETUP_COMPLETE.md](SETUP_COMPLETE.md)
- **🗃️ Database Docs**: [DATABASE_INTEGRATION.md](DATABASE_INTEGRATION.md)  
- **🚀 Quick Start**: Follow the installation steps above
- **💬 Discussions**: Use GitHub Discussions for questions and feature requests

---

**Built with ❤️ for neuroscience research, EEG monitoring, and brain-computer interfaces**

*Real-time insights into the most complex system in the known universe - your brain! 🧠✨*