# Amused - Muse S Real-time Dashboard

**The first open-source BLE protocol implementation for Muse S EEG headsets with a modern web dashboard**

## 🎉 What's New - Web Dashboard

We've added a **React TypeScript web dashboard** for real-time EEG and biometric monitoring! Now you can:

- 🌐 **Web Interface**: Modern, responsive React dashboard  
- 📊 **Real-time Charts**: Live EEG waveforms and heart rate monitoring
- 📱 **Mobile Friendly**: Works on tablets and phones
- 🔗 **WebSocket Streaming**: Ultra-low latency data streaming
- 🎛️ **Device Control**: Connect/disconnect, configure presets
- 📈 **Data Visualization**: Multi-channel EEG, heart rate zones, signal quality

## Quick Start - Web Dashboard

### 1. Install Dependencies
```bash
# Install Python backend with web components
pip install -e .[web]

# Frontend dependencies are handled automatically
```

### 2. Start Dashboard
```bash
# Production mode (integrated server)
python start_dashboard.py

# Development mode (separate dev servers)  
python start_dashboard.py --dev
```

### 3. Open Browser
- **Dashboard**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **WebSocket**: ws://localhost:8000/ws

## Project Structure

```
muse/
├── backend/                    # Python backend
│   ├── muse_stream_client.py   # Core streaming client
│   ├── muse_web_server.py      # FastAPI web server  
│   ├── examples/               # Python examples
│   └── tests/                  # Test suite
├── frontend/                   # React TypeScript frontend
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── hooks/              # Custom hooks
│   │   ├── services/           # API/WebSocket services
│   │   └── types/              # TypeScript definitions
│   └── dist/                   # Built frontend
├── start_dashboard.py          # Dashboard launcher
└── pyproject.toml             # Project configuration
```

## Features

### Backend (Python)
- **Direct BLE Protocol**: No proprietary SDKs required
- **Real-time Processing**: EEG, PPG, IMU, heart rate extraction
- **WebSocket API**: Real-time data streaming to frontend
- **REST API**: Device discovery, session management
- **Binary Recording**: Efficient data storage and replay

### Frontend (React TypeScript)
- **Real-time Charts**: 7-channel EEG visualization with Recharts
- **Heart Rate Monitor**: Live BPM with zone indicators and trends
- **Device Control**: Scan, connect, configure presets
- **Connection Management**: Auto-reconnect, status monitoring
- **Responsive Design**: Works on desktop, tablet, and mobile

## Dashboard Usage

### 1. Device Connection
1. Click "Scan" to find your Muse S device
2. Select device from dropdown
3. Configure advanced settings if needed (preset, duration, etc.)
4. Click "Connect & Start"

### 2. Real-time Monitoring
- **EEG Charts**: 7 channels (TP9, AF7, AF8, TP10, FPz, AUX_R, AUX_L)
- **Heart Rate**: Current BPM, zone (Rest/Normal/Elevated/High), trend
- **Connection Status**: Signal quality, packet count, data flow indicators
- **Device Info**: Battery level, firmware version, connection quality

### 3. Data Status
- **Live Indicators**: Real-time data reception status
- **Channel Status**: Individual EEG channel activity
- **Quality Metrics**: Connection stability and signal quality
- **Statistics**: Packet counts, sample rates, session duration

## API Endpoints

### REST API
- `GET /api/devices` - Discover Muse devices
- `POST /api/connect/{address}` - Connect to device
- `POST /api/disconnect` - Disconnect device  
- `GET /api/status` - Get streaming status

### WebSocket Messages
- `eeg_data` - Real-time EEG samples
- `heart_rate` - Heart rate updates
- `ppg_data` - Photoplethysmography data
- `status_update` - Connection/streaming status

## Development

### Backend Development
```bash
cd backend
python muse_web_server.py
```

### Frontend Development  
```bash
cd frontend
npm run dev
```

### Full Development Mode
```bash
python start_dashboard.py --dev
```

## Original Features (Preserved)

All original Python functionality remains intact:

- **EEG Streaming**: 7 channels at 256 Hz (TP9, AF7, AF8, TP10, FPz, AUX_R, AUX_L)
- **PPG Heart Rate**: Real-time HR and HRV from photoplethysmography sensors  
- **IMU Motion**: 9-axis accelerometer + gyroscope
- **Binary Recording**: 10x more efficient than CSV with replay capability
- **PyQtGraph Visualization**: High-performance desktop visualization
- **No SDK Required**: Pure Python with BLE - no proprietary libraries!

## Example Usage

### Web Dashboard
```python
# Just run the launcher
python start_dashboard.py
```

### Python API (unchanged)
```python
import asyncio
from backend.muse_stream_client import MuseStreamClient
from backend.muse_discovery import find_muse_devices

async def stream():
    devices = await find_muse_devices()
    if not devices:
        return
    
    client = MuseStreamClient(save_raw=True, decode_realtime=True)
    await client.connect_and_stream(
        devices[0].address,
        duration_seconds=30,
        preset='p1035'
    )

asyncio.run(stream())
```

## Dependencies

### Backend
- `bleak>=0.21.0` - Bluetooth Low Energy
- `numpy>=1.20.0` - Numerical processing  
- `scipy>=1.7.0` - Signal processing
- `pandas>=1.3.0` - Data manipulation
- `fastapi>=0.104.0` - Web framework (optional)
- `uvicorn>=0.24.0` - ASGI server (optional)

### Frontend  
- `React 18` - UI framework
- `TypeScript` - Type safety
- `Vite` - Build tool
- `Recharts` - Chart library
- `Tailwind CSS` - Styling
- `Lucide React` - Icons

## Browser Compatibility

- **Chrome/Edge**: Full WebSocket and chart support
- **Firefox**: Full support
- **Safari**: Full support (macOS/iOS)
- **Mobile**: Responsive design works on all mobile browsers

## Troubleshooting

### Backend Issues
- **No devices found**: Ensure Muse S is in pairing mode, Bluetooth enabled
- **Connection fails**: Try `p1035` preset, check device is not connected elsewhere
- **No data**: Ensure `dc001` command is sent twice (handled automatically)

### Frontend Issues  
- **Build fails**: Check Node.js version (16+), run `npm install` in frontend/
- **Charts not showing**: Ensure backend is running and WebSocket connected
- **Connection timeout**: Check firewall, ensure ports 8000 accessible

### Web Specific
- **CORS errors**: Backend configured for localhost origins
- **WebSocket fails**: Check if port 8000 is available
- **Slow charts**: Reduce data points, check browser performance

## Examples Directory

The `backend/examples/` directory contains working examples:

1. `01_basic_streaming.py` - Simple EEG streaming
2. `06_heart_monitor.py` - PyQtGraph heart rate display  
3. `07_lsl_style_viz.py` - LSL-style visualization
4. `10_web_dashboard_example.py` - Web dashboard integration

## Contributing

This project combines:
- **Python Backend**: Mature, tested BLE protocol implementation
- **React Frontend**: Modern, responsive web interface  
- **WebSocket Streaming**: Real-time, low-latency data flow

Areas to explore:
- Mobile app integration
- Advanced signal processing  
- Machine learning pipelines
- Cloud deployment options

## License

MIT License - see LICENSE file

## Citation

```bibtex
@software{amused2025,
  title = {Amused: A Muse S Direct BLE Implementation with Web Dashboard},
  author = {Adrian Tadeusz Belmans},
  year = {2025},
  url = {https://github.com/nexon33/amused}
}
```

---

**From command-line to web dashboard - the complete Muse S solution for researchers and developers.**