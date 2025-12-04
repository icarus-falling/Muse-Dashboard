"""
Muse Web Server - FastAPI Backend for React Frontend
Provides WebSocket streaming and REST API for Muse S data
"""

import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Dict, List, Optional, Set
import uvicorn
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os

# Import Muse components
from muse_stream_client import MuseStreamClient
from muse_discovery import find_muse_devices
from muse_realtime_decoder import DecodedData
try:
    from .muse_database import MuseDatabase
except ImportError:
    from muse_database import MuseDatabase

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global state
connected_websockets: Set[WebSocket] = set()
current_muse_client: Optional[MuseStreamClient] = None
streaming_active = False
device_info = {}
database: Optional[MuseDatabase] = None


class DeviceInfo(BaseModel):
    """Device information model"""
    address: str
    name: str
    rssi: Optional[int] = None


class SessionConfig(BaseModel):
    """Session configuration model"""
    preset: str = "p1035"
    duration_seconds: int = 0  # 0 = continuous
    save_raw: bool = False
    verbose: bool = False
    use_database: bool = True


class StreamingStatus(BaseModel):
    """Streaming status model"""
    active: bool
    device_address: Optional[str] = None
    device_name: Optional[str] = None
    session_start: Optional[str] = None
    packets_received: int = 0
    connection_quality: str = "unknown"


# WebSocket connection manager
class ConnectionManager:
    """Manages WebSocket connections"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")
    
    async def send_to_all(self, message: dict):
        """Send message to all connected clients"""
        if not self.active_connections:
            return
        
        message_str = json.dumps(message)
        disconnected = set()
        
        for connection in self.active_connections:
            try:
                await connection.send_text(message_str)
            except Exception as e:
                logger.warning(f"Failed to send to WebSocket: {e}")
                disconnected.add(connection)
        
        # Remove disconnected connections
        for connection in disconnected:
            self.disconnect(connection)


manager = ConnectionManager()


# Data callbacks for streaming
def on_eeg_data(data):
    """Handle EEG data from Muse client"""
    if not manager.active_connections:
        return
    
    # Convert to frontend format
    message = {
        "type": "eeg_data",
        "timestamp": data['timestamp'].isoformat() if hasattr(data['timestamp'], 'isoformat') else str(data['timestamp']),
        "channels": data['channels']
    }
    
    # Send asynchronously
    asyncio.create_task(manager.send_to_all(message))


def on_heart_rate_data(hr):
    """Handle heart rate data from Muse client"""
    if not manager.active_connections or not hr:
        return
    
    message = {
        "type": "heart_rate",
        "timestamp": datetime.now().isoformat(),
        "value": hr
    }
    
    asyncio.create_task(manager.send_to_all(message))


def on_ppg_data(data):
    """Handle PPG data from Muse client"""
    if not manager.active_connections:
        return
    
    message = {
        "type": "ppg_data",
        "timestamp": data['timestamp'].isoformat() if hasattr(data['timestamp'], 'isoformat') else str(data['timestamp']),
        "samples": data['samples']
    }
    
    asyncio.create_task(manager.send_to_all(message))


def on_imu_data(data):
    """Handle IMU data from Muse client"""
    if not manager.active_connections:
        return
    
    message = {
        "type": "imu_data",
        "timestamp": data['timestamp'].isoformat() if hasattr(data['timestamp'], 'isoformat') else str(data['timestamp']),
        "accel": data.get('accel', []),
        "gyro": data.get('gyro', [])
    }
    
    asyncio.create_task(manager.send_to_all(message))


async def send_status_update():
    """Send periodic status updates"""
    global current_muse_client, streaming_active
    
    status = {
        "type": "status_update",
        "timestamp": datetime.now().isoformat(),
        "streaming_active": streaming_active,
        "device_connected": current_muse_client is not None,
        "connection_count": len(manager.active_connections)
    }
    
    if current_muse_client:
        try:
            summary = current_muse_client.get_summary()
            status.update({
                "packets_received": summary.get('packets_received', 0),
                "device_info": summary.get('device_info', {})
            })
        except:
            pass
    
    await manager.send_to_all(status)


# App lifespan management
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting Muse Web Server...")
    
    # Initialize database
    global database
    database = MuseDatabase("muse_data.db")
    logger.info("Database initialized")
    
    # Start periodic status updates
    async def status_loop():
        while True:
            await asyncio.sleep(2)  # Send status every 2 seconds
            await send_status_update()
    
    status_task = asyncio.create_task(status_loop())
    
    yield
    
    # Shutdown
    logger.info("Shutting down Muse Web Server...")
    status_task.cancel()
    
    # Stop any active streaming
    global current_muse_client, streaming_active
    if current_muse_client and streaming_active:
        streaming_active = False
        # The client will handle cleanup automatically
    
    # Close database
    if database:
        database.close()
        logger.info("Database closed")


# Create FastAPI app
app = FastAPI(
    title="Muse Web Server",
    description="REST API and WebSocket server for Muse S EEG streaming",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# REST API Endpoints

@app.get("/api")
async def root():
    """API root endpoint"""
    return {"message": "Muse Web Server", "version": "1.0.0", "status": "running"}


@app.get("/api/devices", response_model=List[DeviceInfo])
async def discover_devices():
    """Discover available Muse devices"""
    try:
        logger.info("Starting device discovery...")
        devices = await find_muse_devices(timeout=5.0)
        
        device_list = []
        for device in devices:
            device_list.append(DeviceInfo(
                address=device.address,
                name=device.name or "Unknown Muse Device",
                rssi=getattr(device, 'rssi', None)
            ))
        
        logger.info(f"Found {len(device_list)} devices")
        return device_list
        
    except Exception as e:
        logger.error(f"Device discovery failed: {e}")
        raise HTTPException(status_code=500, detail=f"Device discovery failed: {str(e)}")


@app.post("/api/connect/{device_address}")
async def connect_device(device_address: str, config: SessionConfig):
    """Connect to a Muse device and start streaming"""
    global current_muse_client, streaming_active
    
    try:
        # Stop any existing connection
        if current_muse_client:
            streaming_active = False
            await asyncio.sleep(1)  # Give time for cleanup
        
        logger.info(f"Connecting to device: {device_address}")
        
        # Create new client
        current_muse_client = MuseStreamClient(
            save_raw=config.save_raw,
            decode_realtime=True,
            verbose=config.verbose,
            use_database=config.use_database
        )
        
        # Register callbacks
        current_muse_client.on_eeg(on_eeg_data)
        current_muse_client.on_heart_rate(on_heart_rate_data)
        current_muse_client.on_ppg(on_ppg_data)
        current_muse_client.on_imu(on_imu_data)
        
        # Start streaming in background
        streaming_active = True
        
        async def stream_task():
            global streaming_active
            try:
                success = await current_muse_client.connect_and_stream(
                    device_address,
                    duration_seconds=config.duration_seconds,
                    preset=config.preset
                )
                if not success:
                    streaming_active = False
                    await manager.send_to_all({
                        "type": "connection_error",
                        "message": "Failed to connect to device"
                    })
            except Exception as e:
                streaming_active = False
                logger.error(f"Streaming error: {e}")
                await manager.send_to_all({
                    "type": "connection_error",
                    "message": str(e)
                })
        
        asyncio.create_task(stream_task())
        
        return {"status": "connecting", "device_address": device_address}
        
    except Exception as e:
        logger.error(f"Connection failed: {e}")
        streaming_active = False
        raise HTTPException(status_code=500, detail=f"Connection failed: {str(e)}")


@app.post("/api/disconnect")
async def disconnect_device():
    """Disconnect from current device"""
    global current_muse_client, streaming_active
    
    streaming_active = False
    
    if current_muse_client:
        # The client will handle cleanup automatically
        current_muse_client = None
    
    await manager.send_to_all({
        "type": "disconnected",
        "timestamp": datetime.now().isoformat()
    })
    
    return {"status": "disconnected"}


@app.get("/api/status", response_model=StreamingStatus)
async def get_status():
    """Get current streaming status"""
    global current_muse_client, streaming_active
    
    status = StreamingStatus(
        active=streaming_active,
        packets_received=0,
        connection_quality="unknown"
    )
    
    if current_muse_client:
        try:
            summary = current_muse_client.get_summary()
            status.packets_received = summary.get('packets_received', 0)
            
            # Determine connection quality based on packet rate
            if status.packets_received > 50:
                status.connection_quality = "good"
            elif status.packets_received > 10:
                status.connection_quality = "fair"
            elif status.packets_received > 0:
                status.connection_quality = "poor"
                
        except Exception as e:
            logger.warning(f"Failed to get client summary: {e}")
    
    return status


# Database API Endpoints

@app.get("/api/sessions")
async def get_sessions(limit: int = 50):
    """Get recent recording sessions"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        sessions = database.get_sessions(limit=limit)
        return {"sessions": sessions}
    except Exception as e:
        logger.error(f"Failed to get sessions: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.get("/api/sessions/{session_id}")
async def get_session_summary(session_id: str):
    """Get detailed summary for a specific session"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        summary = database.get_session_summary(session_id)
        if not summary:
            raise HTTPException(status_code=404, detail="Session not found")
        return summary
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get session summary: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.get("/api/sessions/{session_id}/eeg")
async def get_session_eeg_data(session_id: str, start_time: str = None, end_time: str = None, limit: int = 1000):
    """Get EEG data for a session"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        data = database.get_eeg_data(session_id, start_time, end_time, limit)
        return {"eeg_data": data}
    except Exception as e:
        logger.error(f"Failed to get EEG data: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.get("/api/sessions/{session_id}/ppg")
async def get_session_ppg_data(session_id: str, start_time: str = None, end_time: str = None, limit: int = 1000):
    """Get PPG data for a session"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        data = database.get_ppg_data(session_id, start_time, end_time, limit)
        return {"ppg_data": data}
    except Exception as e:
        logger.error(f"Failed to get PPG data: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.get("/api/sessions/{session_id}/heart_rate")
async def get_session_heart_rate_data(session_id: str, start_time: str = None, end_time: str = None):
    """Get heart rate data for a session"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        data = database.get_heart_rate_data(session_id, start_time, end_time)
        return {"heart_rate_data": data}
    except Exception as e:
        logger.error(f"Failed to get heart rate data: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.get("/api/database/stats")
async def get_database_stats():
    """Get database statistics"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        stats = database.get_database_stats()
        return {"database_stats": stats}
    except Exception as e:
        logger.error(f"Failed to get database stats: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@app.delete("/api/database/cleanup")
async def cleanup_old_sessions(days_old: int = 30):
    """Clean up old sessions (admin endpoint)"""
    if not database:
        raise HTTPException(status_code=503, detail="Database not available")
    
    try:
        database.cleanup_old_sessions(days_old)
        return {"message": f"Cleaned up sessions older than {days_old} days"}
    except Exception as e:
        logger.error(f"Failed to cleanup database: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


# WebSocket endpoint
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time data streaming"""
    await manager.connect(websocket)
    
    try:
        # Send initial status
        await websocket.send_text(json.dumps({
            "type": "connected",
            "timestamp": datetime.now().isoformat(),
            "message": "WebSocket connected successfully"
        }))
        
        # Keep connection alive and handle incoming messages
        while True:
            try:
                # Wait for messages from client
                message = await websocket.receive_text()
                data = json.loads(message)
                
                # Handle client requests
                if data.get("type") == "ping":
                    await websocket.send_text(json.dumps({
                        "type": "pong",
                        "timestamp": datetime.now().isoformat()
                    }))
                
            except WebSocketDisconnect:
                break
            except Exception as e:
                logger.error(f"WebSocket message error: {e}")
                break
                
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        manager.disconnect(websocket)


# Serve React frontend in production
# Get the directory where this script is located
script_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(script_dir)  # Go up one level from backend/
frontend_dist = os.path.join(project_root, "frontend", "dist")

if os.path.exists(frontend_dist):
    # Mount static assets first
    app.mount("/assets", StaticFiles(directory=f"{frontend_dist}/assets"), name="assets")
    
    # Serve index.html for all non-API routes
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str = ""):
        """Serve React frontend for all non-API routes"""
        # API and WebSocket routes should not be handled here
        if full_path.startswith("api") or full_path.startswith("ws"):
            raise HTTPException(status_code=404, detail="Not found")
        
        # For root or any other path, serve the React app
        index_file = f"{frontend_dist}/index.html"
        if os.path.exists(index_file):
            return FileResponse(index_file, media_type="text/html")
        else:
            raise HTTPException(status_code=404, detail="Frontend not built")
else:
    @app.get("/")
    async def no_frontend():
        return {
            "message": "Muse Web Server - Frontend not available",
            "note": "Run 'npm run build' in the frontend directory to build the React app"
        }


def main():
    """Main entry point"""
    print("=" * 60)
    print("🧠 Muse Web Server Starting...")
    print("=" * 60)
    print(f"📡 WebSocket endpoint: ws://localhost:8000/ws")
    print(f"🌐 REST API: http://localhost:8000/api")
    print(f"📊 Frontend: http://localhost:8000")
    print("=" * 60)
    
    # Run server
    uvicorn.run(
        "muse_web_server:app",
        host="127.0.0.1",
        port=8000,
        reload=False,  # Disable in production
        log_level="info"
    )


if __name__ == "__main__":
    main()