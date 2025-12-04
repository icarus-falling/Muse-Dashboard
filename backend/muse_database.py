"""
Muse SQLite Database
Comprehensive database storage for all Muse S sensor data

Features:
- Efficient storage of EEG, PPG, IMU, and derived metrics
- Session management and metadata tracking
- Real-time data insertion with batching
- Query API for analysis and visualization
- Automatic database migrations and optimization
"""

import sqlite3
import datetime
from typing import Dict, List, Optional, Any, Tuple
import json
import threading
import queue
import time
import os
from contextlib import contextmanager
from dataclasses import dataclass, asdict
import logging

# Configure logging
logger = logging.getLogger(__name__)

@dataclass
class SessionInfo:
    """Session metadata"""
    session_id: str
    device_address: str
    device_name: str
    preset: str
    start_time: datetime.datetime
    end_time: Optional[datetime.datetime] = None
    total_packets: int = 0
    device_info: Optional[Dict] = None
    notes: str = ""
    
@dataclass
class EEGSample:
    """Single EEG sample"""
    session_id: str
    timestamp: datetime.datetime
    channel: str
    value: float
    sample_index: int
    packet_id: int
    
@dataclass
class PPGSample:
    """Single PPG sample"""
    session_id: str
    timestamp: datetime.datetime
    value: int
    sample_index: int
    packet_id: int
    
@dataclass
class IMUSample:
    """Single IMU sample"""
    session_id: str
    timestamp: datetime.datetime
    accel_x: float
    accel_y: float
    accel_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float
    packet_id: int
    
@dataclass
class HeartRateEvent:
    """Heart rate measurement"""
    session_id: str
    timestamp: datetime.datetime
    heart_rate: float
    confidence: float
    method: str = "ppg_peaks"

class MuseDatabase:
    """
    SQLite database for Muse S data storage
    
    Features:
    - Thread-safe operations
    - Batched insertions for performance
    - Automatic schema migrations
    - Comprehensive querying API
    """
    
    def __init__(self, db_path: str = "muse_data.db", batch_size: int = 1000):
        """
        Initialize database
        
        Args:
            db_path: Path to SQLite database file
            batch_size: Number of samples to batch before insertion
        """
        self.db_path = db_path
        self.batch_size = batch_size
        
        # Create database directory if needed
        db_dir = os.path.dirname(os.path.abspath(db_path))
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir)
        
        # Thread safety
        self._lock = threading.Lock()
        self._write_queue = queue.Queue()
        self._batch_buffers = {
            'eeg': [],
            'ppg': [],
            'imu': [],
            'heart_rate': []
        }
        
        # Background writer thread
        self._writer_thread = None
        self._stop_writer = threading.Event()
        
        # Initialize database
        self._init_database()
        self._start_writer_thread()
        
    def _init_database(self):
        """Initialize database schema"""
        with self._get_connection() as conn:
            # Enable WAL mode for better concurrent access
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA synchronous=NORMAL")
            conn.execute("PRAGMA cache_size=10000")
            conn.execute("PRAGMA temp_store=memory")
            
            # Sessions table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS sessions (
                    session_id TEXT PRIMARY KEY,
                    device_address TEXT NOT NULL,
                    device_name TEXT,
                    preset TEXT,
                    start_time TEXT NOT NULL,
                    end_time TEXT,
                    total_packets INTEGER DEFAULT 0,
                    device_info TEXT,  -- JSON
                    notes TEXT,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            # EEG data table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS eeg_samples (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    channel TEXT NOT NULL,
                    value REAL NOT NULL,
                    sample_index INTEGER NOT NULL,
                    packet_id INTEGER NOT NULL,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)
            
            # PPG data table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS ppg_samples (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    value INTEGER NOT NULL,
                    sample_index INTEGER NOT NULL,
                    packet_id INTEGER NOT NULL,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)
            
            # IMU data table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS imu_samples (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    accel_x REAL NOT NULL,
                    accel_y REAL NOT NULL,
                    accel_z REAL NOT NULL,
                    gyro_x REAL NOT NULL,
                    gyro_y REAL NOT NULL,
                    gyro_z REAL NOT NULL,
                    packet_id INTEGER NOT NULL,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)
            
            # Heart rate events table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS heart_rate_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    heart_rate REAL NOT NULL,
                    confidence REAL DEFAULT 1.0,
                    method TEXT DEFAULT 'ppg_peaks',
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)
            
            # Raw packets table (optional, for debugging)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS raw_packets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    packet_type TEXT,
                    packet_data BLOB,
                    packet_size INTEGER,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)
            
            # Create indexes for performance
            indexes = [
                "CREATE INDEX IF NOT EXISTS idx_eeg_session_time ON eeg_samples(session_id, timestamp)",
                "CREATE INDEX IF NOT EXISTS idx_eeg_channel ON eeg_samples(channel)",
                "CREATE INDEX IF NOT EXISTS idx_ppg_session_time ON ppg_samples(session_id, timestamp)",
                "CREATE INDEX IF NOT EXISTS idx_imu_session_time ON imu_samples(session_id, timestamp)",
                "CREATE INDEX IF NOT EXISTS idx_hr_session_time ON heart_rate_events(session_id, timestamp)",
                "CREATE INDEX IF NOT EXISTS idx_sessions_start_time ON sessions(start_time)",
            ]
            
            for index_sql in indexes:
                conn.execute(index_sql)
            
            conn.commit()
            logger.info(f"Database initialized: {self.db_path}")
    
    @contextmanager
    def _get_connection(self):
        """Get database connection with proper cleanup"""
        conn = sqlite3.connect(self.db_path, timeout=30.0)
        conn.row_factory = sqlite3.Row  # Enable dict-like access
        try:
            yield conn
        finally:
            conn.close()
    
    def _start_writer_thread(self):
        """Start background writer thread"""
        if self._writer_thread and self._writer_thread.is_alive():
            return
            
        self._stop_writer.clear()
        self._writer_thread = threading.Thread(target=self._writer_loop, daemon=True)
        self._writer_thread.start()
        logger.info("Database writer thread started")
    
    def _writer_loop(self):
        """Background writer loop for batched insertions"""
        while not self._stop_writer.is_set():
            try:
                # Process write queue
                items_processed = 0
                while not self._write_queue.empty() and items_processed < 100:
                    try:
                        item = self._write_queue.get_nowait()
                        self._process_write_item(item)
                        items_processed += 1
                    except queue.Empty:
                        break
                
                # Flush batches if they're getting full
                self._flush_full_batches()
                
                # Sleep briefly
                time.sleep(0.1)
                
            except Exception as e:
                logger.error(f"Writer loop error: {e}")
                time.sleep(1)
    
    def _process_write_item(self, item):
        """Process a single write item"""
        data_type, data = item
        
        with self._lock:
            self._batch_buffers[data_type].append(data)
            
            # Flush if batch is full
            if len(self._batch_buffers[data_type]) >= self.batch_size:
                self._flush_batch(data_type)
    
    def _flush_full_batches(self):
        """Flush batches that are getting full"""
        with self._lock:
            for data_type, batch in self._batch_buffers.items():
                if len(batch) >= self.batch_size * 0.8:  # Flush at 80% capacity
                    self._flush_batch(data_type)
    
    def _flush_batch(self, data_type: str):
        """Flush a specific batch to database"""
        if not self._batch_buffers[data_type]:
            return
        
        batch = self._batch_buffers[data_type].copy()
        self._batch_buffers[data_type].clear()
        
        try:
            with self._get_connection() as conn:
                if data_type == 'eeg':
                    conn.executemany("""
                        INSERT INTO eeg_samples (session_id, timestamp, channel, value, sample_index, packet_id)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, [(s.session_id, s.timestamp.isoformat(), s.channel, s.value, s.sample_index, s.packet_id) 
                          for s in batch])
                
                elif data_type == 'ppg':
                    conn.executemany("""
                        INSERT INTO ppg_samples (session_id, timestamp, value, sample_index, packet_id)
                        VALUES (?, ?, ?, ?, ?)
                    """, [(s.session_id, s.timestamp.isoformat(), s.value, s.sample_index, s.packet_id) 
                          for s in batch])
                
                elif data_type == 'imu':
                    conn.executemany("""
                        INSERT INTO imu_samples (session_id, timestamp, accel_x, accel_y, accel_z, gyro_x, gyro_y, gyro_z, packet_id)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, [(s.session_id, s.timestamp.isoformat(), s.accel_x, s.accel_y, s.accel_z, 
                           s.gyro_x, s.gyro_y, s.gyro_z, s.packet_id) for s in batch])
                
                elif data_type == 'heart_rate':
                    conn.executemany("""
                        INSERT INTO heart_rate_events (session_id, timestamp, heart_rate, confidence, method)
                        VALUES (?, ?, ?, ?, ?)
                    """, [(h.session_id, h.timestamp.isoformat(), h.heart_rate, h.confidence, h.method) 
                          for h in batch])
                
                conn.commit()
                logger.debug(f"Flushed {len(batch)} {data_type} samples to database")
                
        except Exception as e:
            logger.error(f"Failed to flush {data_type} batch: {e}")
            # Put items back in buffer
            with self._lock:
                self._batch_buffers[data_type] = batch + self._batch_buffers[data_type]
    
    # Public API methods
    
    def create_session(self, session_info: SessionInfo) -> str:
        """
        Create a new recording session
        
        Args:
            session_info: Session metadata
            
        Returns:
            Session ID
        """
        with self._get_connection() as conn:
            conn.execute("""
                INSERT INTO sessions (session_id, device_address, device_name, preset, start_time, device_info, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                session_info.session_id,
                session_info.device_address,
                session_info.device_name,
                session_info.preset,
                session_info.start_time.isoformat(),
                json.dumps(session_info.device_info) if session_info.device_info else None,
                session_info.notes
            ))
            conn.commit()
        
        logger.info(f"Created session: {session_info.session_id}")
        return session_info.session_id
    
    def end_session(self, session_id: str, total_packets: int = 0):
        """Mark session as complete"""
        with self._get_connection() as conn:
            conn.execute("""
                UPDATE sessions 
                SET end_time = ?, total_packets = ?
                WHERE session_id = ?
            """, (datetime.datetime.now().isoformat(), total_packets, session_id))
            conn.commit()
        
        logger.info(f"Ended session: {session_id}")
    
    def add_eeg_samples(self, session_id: str, timestamp: datetime.datetime, 
                       channels: Dict[str, List[float]], packet_id: int):
        """
        Add EEG samples (batched)
        
        Args:
            session_id: Session identifier
            timestamp: Sample timestamp
            channels: Dictionary of channel_name -> [samples]
            packet_id: Packet identifier
        """
        samples = []
        for channel, values in channels.items():
            for i, value in enumerate(values):
                sample = EEGSample(
                    session_id=session_id,
                    timestamp=timestamp,
                    channel=channel,
                    value=value,
                    sample_index=i,
                    packet_id=packet_id
                )
                samples.append(sample)
        
        # Add to write queue
        for sample in samples:
            self._write_queue.put(('eeg', sample))
    
    def add_ppg_samples(self, session_id: str, timestamp: datetime.datetime,
                       samples: List[int], packet_id: int):
        """Add PPG samples (batched)"""
        ppg_samples = []
        for i, value in enumerate(samples):
            sample = PPGSample(
                session_id=session_id,
                timestamp=timestamp,
                value=value,
                sample_index=i,
                packet_id=packet_id
            )
            ppg_samples.append(sample)
        
        for sample in ppg_samples:
            self._write_queue.put(('ppg', sample))
    
    def add_imu_sample(self, session_id: str, timestamp: datetime.datetime,
                      accel: List[float], gyro: List[float], packet_id: int):
        """Add IMU sample (batched)"""
        sample = IMUSample(
            session_id=session_id,
            timestamp=timestamp,
            accel_x=accel[0],
            accel_y=accel[1],
            accel_z=accel[2],
            gyro_x=gyro[0],
            gyro_y=gyro[1],
            gyro_z=gyro[2],
            packet_id=packet_id
        )
        
        self._write_queue.put(('imu', sample))
    
    def add_heart_rate(self, session_id: str, timestamp: datetime.datetime,
                      heart_rate: float, confidence: float = 1.0, method: str = "ppg_peaks"):
        """Add heart rate measurement"""
        event = HeartRateEvent(
            session_id=session_id,
            timestamp=timestamp,
            heart_rate=heart_rate,
            confidence=confidence,
            method=method
        )
        
        self._write_queue.put(('heart_rate', event))
    
    def flush_all_batches(self):
        """Force flush all pending batches"""
        with self._lock:
            for data_type in self._batch_buffers:
                if self._batch_buffers[data_type]:
                    self._flush_batch(data_type)
    
    def get_sessions(self, limit: int = 100) -> List[Dict]:
        """Get recent sessions"""
        with self._get_connection() as conn:
            cursor = conn.execute("""
                SELECT * FROM sessions 
                ORDER BY start_time DESC 
                LIMIT ?
            """, (limit,))
            
            sessions = []
            for row in cursor:
                session = dict(row)
                if session['device_info']:
                    session['device_info'] = json.loads(session['device_info'])
                sessions.append(session)
            
            return sessions
    
    def get_session_summary(self, session_id: str) -> Optional[Dict]:
        """Get comprehensive session summary"""
        with self._get_connection() as conn:
            # Get session info
            cursor = conn.execute("""
                SELECT * FROM sessions WHERE session_id = ?
            """, (session_id,))
            session_row = cursor.fetchone()
            
            if not session_row:
                return None
            
            session = dict(session_row)
            if session['device_info']:
                session['device_info'] = json.loads(session['device_info'])
            
            # Get sample counts
            cursor = conn.execute("""
                SELECT COUNT(*) as count FROM eeg_samples WHERE session_id = ?
            """, (session_id,))
            session['eeg_sample_count'] = cursor.fetchone()['count']
            
            cursor = conn.execute("""
                SELECT COUNT(*) as count FROM ppg_samples WHERE session_id = ?
            """, (session_id,))
            session['ppg_sample_count'] = cursor.fetchone()['count']
            
            cursor = conn.execute("""
                SELECT COUNT(*) as count FROM imu_samples WHERE session_id = ?
            """, (session_id,))
            session['imu_sample_count'] = cursor.fetchone()['count']
            
            cursor = conn.execute("""
                SELECT COUNT(*) as count FROM heart_rate_events WHERE session_id = ?
            """, (session_id,))
            session['heart_rate_count'] = cursor.fetchone()['count']
            
            # Get latest heart rate
            cursor = conn.execute("""
                SELECT heart_rate FROM heart_rate_events 
                WHERE session_id = ? 
                ORDER BY timestamp DESC 
                LIMIT 1
            """, (session_id,))
            hr_row = cursor.fetchone()
            session['latest_heart_rate'] = hr_row['heart_rate'] if hr_row else None
            
            return session
    
    def get_eeg_data(self, session_id: str, start_time: Optional[str] = None, 
                    end_time: Optional[str] = None, limit: int = 10000) -> List[Dict]:
        """Get EEG data for session"""
        query = "SELECT * FROM eeg_samples WHERE session_id = ?"
        params = [session_id]
        
        if start_time:
            query += " AND timestamp >= ?"
            params.append(start_time)
        
        if end_time:
            query += " AND timestamp <= ?"
            params.append(end_time)
        
        query += " ORDER BY timestamp ASC LIMIT ?"
        params.append(limit)
        
        with self._get_connection() as conn:
            cursor = conn.execute(query, params)
            return [dict(row) for row in cursor]
    
    def get_ppg_data(self, session_id: str, start_time: Optional[str] = None,
                    end_time: Optional[str] = None, limit: int = 10000) -> List[Dict]:
        """Get PPG data for session"""
        query = "SELECT * FROM ppg_samples WHERE session_id = ?"
        params = [session_id]
        
        if start_time:
            query += " AND timestamp >= ?"
            params.append(start_time)
        
        if end_time:
            query += " AND timestamp <= ?"
            params.append(end_time)
        
        query += " ORDER BY timestamp ASC LIMIT ?"
        params.append(limit)
        
        with self._get_connection() as conn:
            cursor = conn.execute(query, params)
            return [dict(row) for row in cursor]
    
    def get_heart_rate_data(self, session_id: str, start_time: Optional[str] = None,
                           end_time: Optional[str] = None) -> List[Dict]:
        """Get heart rate data for session"""
        query = "SELECT * FROM heart_rate_events WHERE session_id = ?"
        params = [session_id]
        
        if start_time:
            query += " AND timestamp >= ?"
            params.append(start_time)
        
        if end_time:
            query += " AND timestamp <= ?"
            params.append(end_time)
        
        query += " ORDER BY timestamp ASC"
        
        with self._get_connection() as conn:
            cursor = conn.execute(query, params)
            return [dict(row) for row in cursor]
    
    def get_database_stats(self) -> Dict[str, Any]:
        """Get database statistics"""
        with self._get_connection() as conn:
            stats = {}
            
            # Table sizes
            for table in ['sessions', 'eeg_samples', 'ppg_samples', 'imu_samples', 'heart_rate_events']:
                cursor = conn.execute(f"SELECT COUNT(*) as count FROM {table}")
                stats[f'{table}_count'] = cursor.fetchone()['count']
            
            # Database file size
            stats['db_size_mb'] = os.path.getsize(self.db_path) / 1024 / 1024
            
            # Recent activity
            cursor = conn.execute("""
                SELECT COUNT(*) as count FROM sessions 
                WHERE start_time >= datetime('now', '-7 days')
            """)
            stats['sessions_last_7_days'] = cursor.fetchone()['count']
            
            return stats
    
    def cleanup_old_sessions(self, days_old: int = 30):
        """Clean up sessions older than specified days"""
        with self._get_connection() as conn:
            cutoff_date = datetime.datetime.now() - datetime.timedelta(days=days_old)
            
            # Get sessions to delete
            cursor = conn.execute("""
                SELECT session_id FROM sessions 
                WHERE start_time < ?
            """, (cutoff_date.isoformat(),))
            
            old_sessions = [row['session_id'] for row in cursor]
            
            if old_sessions:
                # Delete related data
                for session_id in old_sessions:
                    conn.execute("DELETE FROM eeg_samples WHERE session_id = ?", (session_id,))
                    conn.execute("DELETE FROM ppg_samples WHERE session_id = ?", (session_id,))
                    conn.execute("DELETE FROM imu_samples WHERE session_id = ?", (session_id,))
                    conn.execute("DELETE FROM heart_rate_events WHERE session_id = ?", (session_id,))
                    conn.execute("DELETE FROM raw_packets WHERE session_id = ?", (session_id,))
                
                # Delete sessions
                conn.execute("DELETE FROM sessions WHERE session_id IN ({})".format(
                    ','.join('?' * len(old_sessions))
                ), old_sessions)
                
                conn.commit()
                logger.info(f"Cleaned up {len(old_sessions)} old sessions")
            
            # Vacuum database
            conn.execute("VACUUM")
    
    def close(self):
        """Close database and cleanup"""
        logger.info("Closing database...")
        
        # Stop writer thread
        self._stop_writer.set()
        if self._writer_thread and self._writer_thread.is_alive():
            self._writer_thread.join(timeout=5)
        
        # Flush all pending data
        self.flush_all_batches()
        
        logger.info("Database closed")

# Convenience functions

def create_session_id() -> str:
    """Generate unique session ID"""
    return f"session_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}_{int(time.time() * 1000) % 10000}"

# Example usage
if __name__ == "__main__":
    # Example database usage
    db = MuseDatabase("test_muse.db")
    
    # Create a session
    session_info = SessionInfo(
        session_id=create_session_id(),
        device_address="AA:BB:CC:DD:EE:FF",
        device_name="Muse S-1234",
        preset="p1035",
        start_time=datetime.datetime.now(),
        device_info={"firmware": "1.2.3", "battery": 85}
    )
    
    session_id = db.create_session(session_info)
    print(f"Created session: {session_id}")
    
    # Add some sample data
    now = datetime.datetime.now()
    
    # EEG data
    eeg_channels = {
        'TP9': [100.5, 101.2, 102.0],
        'AF7': [95.3, 96.1, 97.2],
        'AF8': [103.1, 104.5, 105.0],
        'TP10': [98.7, 99.3, 100.1]
    }
    db.add_eeg_samples(session_id, now, eeg_channels, packet_id=1)
    
    # PPG data
    ppg_samples = [1000, 1005, 1010, 1008, 1003]
    db.add_ppg_samples(session_id, now, ppg_samples, packet_id=1)
    
    # IMU data
    accel = [0.1, 0.05, 9.8]
    gyro = [0.01, -0.02, 0.003]
    db.add_imu_sample(session_id, now, accel, gyro, packet_id=1)
    
    # Heart rate
    db.add_heart_rate(session_id, now, 72.5)
    
    # Force flush
    time.sleep(0.5)
    db.flush_all_batches()
    
    # Get summary
    summary = db.get_session_summary(session_id)
    print(f"Session summary: {summary}")
    
    # Get stats
    stats = db.get_database_stats()
    print(f"Database stats: {stats}")
    
    # End session
    db.end_session(session_id, total_packets=1)
    
    # Cleanup
    db.close()