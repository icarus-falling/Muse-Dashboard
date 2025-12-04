"""
Test script for Muse Database functionality
"""

import asyncio
import datetime
from backend.muse_database import MuseDatabase, SessionInfo, create_session_id

async def test_database():
    """Test the database functionality"""
    print("Testing Muse Database...")
    print("=" * 50)
    
    # Create database
    db = MuseDatabase("test_muse.db")
    
    # Create a test session
    session_info = SessionInfo(
        session_id=create_session_id(),
        device_address="AA:BB:CC:DD:EE:FF",
        device_name="Test Muse S",
        preset="p1035",
        start_time=datetime.datetime.now(),
        device_info={"firmware": "1.2.3", "battery": 85},
        notes="Test session"
    )
    
    print(f"Creating session: {session_info.session_id}")
    db.create_session(session_info)
    
    # Add sample data
    now = datetime.datetime.now()
    
    # Add EEG data
    print("Adding EEG samples...")
    for i in range(10):
        eeg_channels = {
            'TP9': [100 + i, 101 + i, 102 + i],
            'AF7': [95 + i, 96 + i, 97 + i], 
            'AF8': [103 + i, 104 + i, 105 + i],
            'TP10': [98 + i, 99 + i, 100 + i]
        }
        db.add_eeg_samples(session_info.session_id, now, eeg_channels, packet_id=i)
    
    # Add PPG data
    print("Adding PPG samples...")
    for i in range(10):
        ppg_samples = [1000 + i*10, 1005 + i*10, 1010 + i*10]
        db.add_ppg_samples(session_info.session_id, now, ppg_samples, packet_id=i)
    
    # Add IMU data
    print("Adding IMU samples...")
    for i in range(10):
        accel = [0.1 + i*0.01, 0.05 + i*0.01, 9.8 + i*0.01]
        gyro = [0.01 + i*0.001, -0.02 + i*0.001, 0.003 + i*0.001]
        db.add_imu_sample(session_info.session_id, now, accel, gyro, packet_id=i)
    
    # Add heart rate data
    print("Adding heart rate data...")
    for i in range(5):
        db.add_heart_rate(session_info.session_id, now, 70.0 + i)
    
    # Wait for batching
    print("Flushing data...")
    await asyncio.sleep(1)
    db.flush_all_batches()
    
    # Test queries
    print("\nTesting queries...")
    
    # Get sessions
    sessions = db.get_sessions(limit=10)
    print(f"Found {len(sessions)} sessions")
    
    # Get session summary
    summary = db.get_session_summary(session_info.session_id)
    print(f"Session summary:")
    print(f"  EEG samples: {summary.get('eeg_sample_count', 0)}")
    print(f"  PPG samples: {summary.get('ppg_sample_count', 0)}")
    print(f"  IMU samples: {summary.get('imu_sample_count', 0)}")
    print(f"  Heart rate events: {summary.get('heart_rate_count', 0)}")
    
    # Get EEG data
    eeg_data = db.get_eeg_data(session_info.session_id, limit=20)
    print(f"Retrieved {len(eeg_data)} EEG samples")
    
    # Get database stats
    stats = db.get_database_stats()
    print(f"\nDatabase statistics:")
    for key, value in stats.items():
        print(f"  {key}: {value}")
    
    # End session
    db.end_session(session_info.session_id, total_packets=30)
    print(f"\nSession ended: {session_info.session_id}")
    
    # Cleanup
    db.close()
    print("Database test completed!")

if __name__ == "__main__":
    asyncio.run(test_database())