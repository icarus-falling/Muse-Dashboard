# SQLite Database Integration for Muse S Data Collection

## Overview

We have successfully implemented a comprehensive SQLite database system to store all Muse S sensor data collected during sessions. This provides persistent storage, data analysis capabilities, and session management.

## Database Features

### 🗃️ **Database Schema**
- **Sessions Table**: Metadata for each recording session
- **EEG Samples**: High-resolution EEG data from all channels (TP9, AF7, AF8, TP10, FPz, AUX_R, AUX_L)
- **PPG Samples**: Photoplethysmography data for heart rate analysis
- **IMU Samples**: Accelerometer and gyroscope data
- **Heart Rate Events**: Calculated heart rate measurements
- **Raw Packets**: Optional storage for debugging

### ⚡ **Performance Optimizations**
- **Batched Insertions**: Groups samples for efficient database writes
- **Background Writer Thread**: Non-blocking data storage
- **SQLite WAL Mode**: Better concurrent access
- **Indexed Queries**: Fast data retrieval by session and time
- **Automatic Cleanup**: Configurable old session removal

### 📊 **Data Collection**
All sensor data is automatically stored when streaming:
- **EEG**: Each channel's microvolts with timestamps
- **PPG**: Raw photoplethysmography samples
- **IMU**: 3-axis accelerometer and gyroscope data
- **Heart Rate**: Real-time calculated BPM values
- **Session Metadata**: Device info, presets, timing

## API Endpoints

### 📋 **Session Management**
```
GET /api/sessions
    - Get list of recent recording sessions
    - Parameters: ?limit=50

GET /api/sessions/{session_id}
    - Get detailed session summary
    - Includes sample counts and latest metrics

GET /api/sessions/{session_id}/eeg
    - Get EEG data for specific session
    - Parameters: ?start_time=ISO_DATE&end_time=ISO_DATE&limit=1000

GET /api/sessions/{session_id}/ppg
    - Get PPG data for specific session
    - Parameters: ?start_time=ISO_DATE&end_time=ISO_DATE&limit=1000

GET /api/sessions/{session_id}/heart_rate
    - Get heart rate measurements for session
    - Parameters: ?start_time=ISO_DATE&end_time=ISO_DATE
```

### 🔧 **Database Management**
```
GET /api/database/stats
    - Get database statistics and storage info

DELETE /api/database/cleanup?days_old=30
    - Remove old sessions (admin endpoint)
```

## File Structure

### 📁 **New Files**
- `backend/muse_database.py` - Core database implementation
- `test_database.py` - Database functionality testing
- Database files created automatically:
  - `muse_data.db` - Main SQLite database
  - `muse_data.db-wal` - Write-ahead log (WAL mode)
  - `muse_data.db-shm` - Shared memory file

### 🔄 **Modified Files**
- `backend/muse_stream_client.py` - Added database integration
- `backend/muse_web_server.py` - Added database API endpoints

## Usage Examples

### 🎯 **Automatic Storage**
Data is automatically stored when using the stream client:
```python
# Database storage enabled by default
client = MuseStreamClient(use_database=True)
await client.connect_and_stream(device_address, duration_seconds=60)
# All sensor data automatically saved to database
```

### 📊 **Data Analysis**
Access stored data via web API:
```python
import requests

# Get recent sessions
sessions = requests.get('http://localhost:8000/api/sessions').json()

# Get EEG data for analysis
session_id = sessions['sessions'][0]['session_id']
eeg_data = requests.get(f'http://localhost:8000/api/sessions/{session_id}/eeg').json()

# Analyze heart rate trends
hr_data = requests.get(f'http://localhost:8000/api/sessions/{session_id}/heart_rate').json()
```

### 🧹 **Database Maintenance**
```python
# Get database statistics
stats = requests.get('http://localhost:8000/api/database/stats').json()
print(f"Database size: {stats['database_stats']['db_size_mb']:.1f} MB")
print(f"Total sessions: {stats['database_stats']['sessions_count']}")

# Cleanup old sessions (admin)
requests.delete('http://localhost:8000/api/database/cleanup?days_old=30')
```

## Session Data Example

### 📋 **Session Information**
```json
{
  "session_id": "session_20251204_131103_3330",
  "device_address": "AA:BB:CC:DD:EE:FF",
  "device_name": "Muse S-1234",
  "preset": "p1035",
  "start_time": "2025-12-04T13:11:03.330332",
  "end_time": "2025-12-04T13:12:03.445521",
  "total_packets": 2847,
  "eeg_sample_count": 34164,
  "ppg_sample_count": 1823,
  "imu_sample_count": 568,
  "heart_rate_count": 47,
  "latest_heart_rate": 72.5
}
```

## Benefits

### 🎯 **For Researchers**
- **Persistent Data**: Never lose recording sessions
- **Batch Analysis**: Query multiple sessions efficiently  
- **Time Series**: Easy temporal analysis with timestamps
- **Metadata**: Full context with device info and settings

### 💻 **For Developers**
- **RESTful API**: Standard HTTP access to all data
- **JSON Format**: Easy integration with analysis tools
- **Scalable**: SQLite handles millions of samples efficiently
- **Portable**: Single database file, easy backup/sharing

### 📊 **For Analysis**
- **All Channels**: Complete EEG data from all 7 channels
- **High Resolution**: Individual samples with microsecond timestamps
- **Multi-Modal**: EEG, PPG, IMU, and derived metrics in one database
- **Quality Metrics**: Heart rate confidence and connection quality

## Next Steps

1. **Frontend Integration**: Add database session browser to React frontend
2. **Export Features**: CSV/MATLAB export for analysis tools
3. **Real-time Charts**: Historical data overlays in dashboard
4. **Analysis Tools**: Built-in frequency analysis and event detection
5. **Data Compression**: Optimize storage for long-term recordings

## Technical Details

- **Database**: SQLite 3 with WAL mode
- **Python**: Threading for non-blocking writes
- **Batching**: 1000 samples per batch (configurable)
- **Indexing**: Optimized for time-range queries
- **Memory**: Efficient with large datasets
- **Cross-Platform**: Works on Windows, Mac, Linux

The database system is production-ready and automatically handles all aspects of data storage and retrieval for the Muse S monitoring system.