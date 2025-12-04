#!/usr/bin/env python3
"""
EEG + HRV Recorder for Muse S
Records EEG and heart rate data for up to 2 hours or until stopped.

Usage:
    python eeg_hrv_recorder.py                    # Auto-discover device
    python eeg_hrv_recorder.py --duration 7200    # Set max duration (2 hours)
    python eeg_hrv_recorder.py --address 00:55:DA:BA:00:86  # Specific device
"""

import asyncio
import argparse
import sys
import os
from datetime import datetime
import signal

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from muse_stream_client import MuseStreamClient
from muse_discovery import find_muse_devices

# Global variables for data collection
eeg_packet_count = 0
heart_rates = []
last_hr_time = None

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    print("\n\n⏹️  Stopping recording...")
    # The async loop will handle cleanup

def on_eeg_data(data):
    """Callback for EEG data - logs periodically"""
    global eeg_packet_count
    eeg_packet_count += 1

    # Log every 500 packets (~2 seconds at 256 Hz)
    if eeg_packet_count % 500 == 0:
        channels = data.get('channels', {})
        timestamp = data.get('timestamp', datetime.now())

        # Show which channels have data
        active_channels = [ch for ch, vals in channels.items() if vals is not None]
        print(f"  [EEG] Packet {eeg_packet_count:,} | Channels: {len(active_channels)} | Time: {timestamp.strftime('%H:%M:%S')}")

def on_heart_rate_data(hr):
    """Callback for heart rate - logs immediately"""
    global heart_rates, last_hr_time

    if hr and hr > 0:
        heart_rates.append(hr)
        last_hr_time = datetime.now()

        # Show recent statistics
        if len(heart_rates) >= 5:
            recent = heart_rates[-10:]  # Last 10 readings
            avg = sum(recent) / len(recent)

            # Simple HRV indicator (standard deviation of recent HRs)
            if len(recent) > 1:
                mean_hr = sum(recent) / len(recent)
                variance = sum((x - mean_hr) ** 2 for x in recent) / len(recent)
                std_dev = variance ** 0.5
                print(f"  ❤️  HR: {hr:.0f} BPM | Avg: {avg:.0f} BPM | Variability: {std_dev:.1f}")
            else:
                print(f"  ❤️  HR: {hr:.0f} BPM | Avg: {avg:.0f} BPM")
        else:
            print(f"  ❤️  HR: {hr:.0f} BPM (collecting baseline...)")

def compute_hrv_stats(heart_rates_list):
    """Compute basic HRV statistics from heart rate measurements"""
    if len(heart_rates_list) < 2:
        return None

    # Convert BPM to R-R intervals (milliseconds)
    # RR interval = 60000 / HR
    rr_intervals = [60000.0 / hr for hr in heart_rates_list]

    # SDNN: Standard deviation of R-R intervals
    n = len(rr_intervals)
    mean_rr = sum(rr_intervals) / n
    variance = sum((x - mean_rr) ** 2 for x in rr_intervals) / n
    sdnn = variance ** 0.5

    # RMSSD: Root mean square of successive differences
    if n > 1:
        successive_diffs = [(rr_intervals[i+1] - rr_intervals[i]) ** 2 
                           for i in range(n-1)]
        rmssd = (sum(successive_diffs) / len(successive_diffs)) ** 0.5
    else:
        rmssd = 0

    return {
        'mean_hr': sum(heart_rates_list) / len(heart_rates_list),
        'min_hr': min(heart_rates_list),
        'max_hr': max(heart_rates_list),
        'mean_rr': mean_rr,
        'sdnn': sdnn,
        'rmssd': rmssd,
        'samples': len(heart_rates_list)
    }

async def record_session(device_address=None, max_duration=7200):
    """
    Record EEG and HRV data

    Args:
        device_address: MAC address of Muse device (None = auto-discover)
        max_duration: Maximum recording duration in seconds (0 = unlimited)
    """
    print("=" * 70)
    print("EEG + HRV RECORDER")
    print("=" * 70)
    print()

    # Find device if not specified
    if not device_address:
        print("🔍 Searching for Muse device...")
        devices = await find_muse_devices(timeout=5.0)

        if not devices:
            print("❌ No Muse device found!")
            print()
            print("Troubleshooting:")
            print("  1. Make sure Muse S is turned on")
            print("  2. Check Bluetooth is enabled")
            print("  3. Move device closer to computer")
            print("  4. Try again")
            return False

        device = devices[0]
        device_address = device.address
        print(f"✓ Found: {device.name} ({device.address})")
        print()

    # Create client with full recording
    print("⚙️  Initializing recorder...")
    client = MuseStreamClient(
        save_raw=True,              # Save binary data
        decode_realtime=True,       # Enable real-time callbacks
        data_dir="eeg_recordings",  # Output directory
        verbose=False               # We'll handle our own logging
    )

    # Register callbacks
    client.on_eeg(on_eeg_data)
    client.on_heart_rate(on_heart_rate_data)

    print(f"📁 Data will be saved to: eeg_recordings/")
    print()
    print("=" * 70)
    print("RECORDING STARTED")
    print("=" * 70)
    print(f"⏰ Start time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    if max_duration > 0:
        print(f"⏱️  Max duration: {max_duration} seconds ({max_duration/60:.0f} minutes)")
    else:
        print(f"⏱️  Duration: Until you press Ctrl+C")

    print()
    print("Press Ctrl+C to stop recording")
    print("=" * 70)
    print()

    # Record
    try:
        success = await client.connect_and_stream(
            device_address,
            duration_seconds=max_duration,
            preset='p1035'  # Full sensor suite (EEG + PPG)
        )

        if success:
            print_summary(client)
            return True
        else:
            print("❌ Recording failed")
            return False

    except KeyboardInterrupt:
        print("\n\n⏹️  Recording stopped by user")
        print_summary(client)
        return True

    except Exception as e:
        print(f"\n\n❌ Error during recording: {e}")
        import traceback
        traceback.print_exc()
        return False

def print_summary(client):
    """Print recording summary"""
    summary = client.get_summary()

    print()
    print("=" * 70)
    print("RECORDING COMPLETE")
    print("=" * 70)

    # Duration
    if summary.get('session_start'):
        duration = (datetime.now() - summary['session_start']).total_seconds()
        print(f"⏱️  Duration: {duration:.0f} seconds ({duration/60:.1f} minutes)")

    # Data collected
    print()
    print("📊 Data Collected:")
    print(f"   Total packets: {summary.get('packets_received', 0):,}")

    if 'eeg_samples' in summary:
        eeg_samples = summary['eeg_samples']
        print(f"   EEG samples: {eeg_samples:,}")
        if duration > 0:
            print(f"   EEG rate: ~{eeg_samples/duration:.0f} Hz")

    if 'ppg_samples' in summary:
        print(f"   PPG samples: {summary['ppg_samples']:,}")

    # Heart rate statistics
    if heart_rates:
        print()
        print("❤️  Heart Rate Summary:")
        print(f"   Measurements: {len(heart_rates)}")
        print(f"   Mean: {sum(heart_rates)/len(heart_rates):.0f} BPM")
        print(f"   Range: {min(heart_rates):.0f} - {max(heart_rates):.0f} BPM")

        # HRV metrics
        hrv = compute_hrv_stats(heart_rates)
        if hrv:
            print()
            print("📈 HRV Metrics (preliminary):")
            print(f"   Mean R-R: {hrv['mean_rr']:.0f} ms")
            print(f"   SDNN: {hrv['sdnn']:.1f} ms  (standard deviation of R-R)")
            print(f"   RMSSD: {hrv['rmssd']:.1f} ms  (successive difference)")
            print()
            print("   Note: For accurate HRV, analyze the saved data offline")

    # File information
    if 'file_info' in summary:
        info = summary['file_info']
        print()
        print("💾 Saved Files:")
        print(f"   Location: {info['filepath']}")
        print(f"   Size: {info['file_size_mb']:.2f} MB")
        print(f"   Packets: {info.get('packet_count', 0):,}")

    # Device info
    if 'device_info' in summary:
        device = summary['device_info']
        print()
        print("🔋 Device Status:")
        if 'bp' in device:
            battery = device['bp']
            print(f"   Battery: {battery}%", end="")
            if battery < 20:
                print(" ⚠️  LOW")
            elif battery < 50:
                print(" ⚡")
            else:
                print(" ✓")
        if 'fw' in device:
            print(f"   Firmware: {device['fw']}")

    print()
    print("=" * 70)
    print()
    print("✅ Recording saved successfully!")
    print()
    print("Next steps:")
    print("  1. Parse data: python 03_parse_data.py")
    print("  2. Replay: python 05_save_and_replay.py")
    print("  3. Analyze EEG offline with your preferred tools")
    print()
    print("=" * 70)

async def main():
    """Main entry point"""
    parser = argparse.ArgumentParser(
        description='Record EEG and HRV data from Muse S',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Auto-discover and record until Ctrl+C
  python eeg_hrv_recorder.py

  # Record for 30 minutes
  python eeg_hrv_recorder.py --duration 1800

  # Record for 2 hours
  python eeg_hrv_recorder.py --duration 7200

  # Specific device address
  python eeg_hrv_recorder.py --address 00:55:DA:BA:00:86

  # Record for 1 hour with specific device
  python eeg_hrv_recorder.py --address 00:55:DA:BA:00:86 --duration 3600
        """
    )

    parser.add_argument('--address', '-a',
                       help='Device MAC address (auto-discovers if not specified)')
    parser.add_argument('--duration', '-d', type=int, default=0,
                       help='Max recording duration in seconds (0 = until Ctrl+C)')
    parser.add_argument('--output-dir', '-o', default='eeg_recordings',
                       help='Output directory for recordings')

    args = parser.parse_args()

    # Setup signal handler
    signal.signal(signal.SIGINT, signal_handler)

    # Validate duration
    if args.duration > 7200:
        print("⚠️  Warning: Duration > 2 hours may drain battery")
        print()

    # Record
    success = await record_session(
        device_address=args.address,
        max_duration=args.duration
    )

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n\nExiting...")
    except Exception as e:
        print(f"\n\nFatal error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
