#!/usr/bin/env python3
"""
Comprehensive Muse Data Recorder
Records ALL available data from Muse S/Athena EEG band with full control.

Features:
- Records EEG (all 7 channels)
- Records PPG (photoplethysmography for heart rate)
- Records IMU (accelerometer + gyroscope)
- Saves raw binary data (efficient, ~10x smaller than CSV)
- Real-time decoding and display
- Continuous recording with keyboard interrupt support
- Automatic file naming with timestamps
- Session statistics and battery monitoring

Usage:
    python comprehensive_recorder.py --duration 3600  # Record for 1 hour
    python comprehensive_recorder.py --continuous     # Record until stopped (Ctrl+C)
    python comprehensive_recorder.py --address 00:55:DA:BA:00:86 --duration 600
"""

import asyncio
import argparse
import sys
import os
from datetime import datetime
from typing import Optional
import signal

# Add parent directory to path if running from examples folder
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from muse_stream_client import MuseStreamClient
from muse_discovery import find_muse_devices

# Global flag for graceful shutdown
stop_recording = False

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    global stop_recording
    print("\n\nStopping recording gracefully...")
    stop_recording = True

class ComprehensiveRecorder:
    """Comprehensive recorder with full control over all Muse data streams"""

    def __init__(self, save_dir: str = "comprehensive_recordings", verbose: bool = True):
        self.save_dir = save_dir
        self.verbose = verbose
        os.makedirs(save_dir, exist_ok=True)

        # Statistics
        self.eeg_count = 0
        self.ppg_count = 0
        self.imu_count = 0
        self.heart_rates = []

    def on_eeg_callback(self, data):
        """Handle EEG data"""
        self.eeg_count += 1
        if self.verbose and self.eeg_count % 100 == 0:
            channels = data.get('channels', {})
            print(f"  EEG: {self.eeg_count} packets | Channels: {len(channels)}")

    def on_ppg_callback(self, data):
        """Handle PPG data"""
        self.ppg_count += 1
        if self.verbose and self.ppg_count % 50 == 0:
            samples = data.get('samples', [])
            print(f"  PPG: {self.ppg_count} packets | Samples: {len(samples)}")

    def on_imu_callback(self, data):
        """Handle IMU data"""
        self.imu_count += 1
        if self.verbose and self.imu_count % 50 == 0:
            accel = data.get('accel', [0, 0, 0])
            gyro = data.get('gyro', [0, 0, 0])
            print(f"  IMU: {self.imu_count} packets | Accel: {accel[:3]}")

    def on_heart_rate_callback(self, hr):
        """Handle heart rate"""
        if hr and hr > 0:
            self.heart_rates.append(hr)
            if self.verbose:
                avg_hr = sum(self.heart_rates) / len(self.heart_rates)
                print(f"  ❤️  Heart Rate: {hr:.0f} BPM | Avg: {avg_hr:.0f} BPM | Total readings: {len(self.heart_rates)}")

    async def record(self, 
                    device_address: Optional[str] = None,
                    duration: Optional[int] = None,
                    continuous: bool = False,
                    preset: str = 'p1035'):
        """
        Record all sensor data

        Args:
            device_address: MAC address of device (None to auto-discover)
            duration: Recording duration in seconds (None for continuous)
            continuous: If True, record until Ctrl+C
            preset: Sensor preset ('p1035' for full sensors, 'p1034' for sleep mode)
        """
        global stop_recording

        print("=" * 70)
        print("COMPREHENSIVE MUSE RECORDER")
        print("=" * 70)
        print(f"Save directory: {self.save_dir}")
        print(f"Preset: {preset} (full sensor suite)")

        # Find device if not specified
        if not device_address:
            print("\nSearching for Muse device...")
            devices = await find_muse_devices(timeout=5.0)
            if not devices:
                print("❌ No Muse device found!")
                print("\nTroubleshooting:")
                print("  1. Make sure your Muse S is turned on")
                print("  2. Ensure Bluetooth is enabled on your computer")
                print("  3. Try placing the device in pairing mode")
                return False

            device = devices[0]
            device_address = device.address
            print(f"✓ Found: {device.name} ({device.address})")

        # Create client with ALL features enabled
        client = MuseStreamClient(
            save_raw=True,              # Save binary data
            decode_realtime=True,       # Decode in real-time for callbacks
            data_dir=self.save_dir,     # Where to save files
            verbose=self.verbose        # Print status
        )

        # Register ALL callbacks for full monitoring
        print("\nRegistering data callbacks...")
        client.on_eeg(self.on_eeg_callback)
        client.on_ppg(self.on_ppg_callback)
        client.on_imu(self.on_imu_callback)
        client.on_heart_rate(self.on_heart_rate_callback)

        # Determine recording duration
        if continuous or duration is None:
            duration_seconds = 0  # 0 means continuous
            print(f"\n⏺️  Recording CONTINUOUSLY (press Ctrl+C to stop)")
        else:
            duration_seconds = duration
            print(f"\n⏺️  Recording for {duration_seconds} seconds ({duration_seconds/60:.1f} minutes)")

        print("\n" + "=" * 70)
        print("RECORDING STARTED")
        print("=" * 70)
        print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print()

        # Start recording
        try:
            success = await client.connect_and_stream(
                device_address,
                duration_seconds=duration_seconds,
                preset=preset
            )

            if success:
                print("\n" + "=" * 70)
                print("RECORDING COMPLETED SUCCESSFULLY")
                print("=" * 70)

                # Get and display summary
                summary = client.get_summary()
                self.print_summary(summary)

                return True
            else:
                print("\n❌ Recording failed. Check device connection.")
                return False

        except KeyboardInterrupt:
            print("\n\n" + "=" * 70)
            print("RECORDING STOPPED BY USER")
            print("=" * 70)

            # Get summary even for interrupted recording
            summary = client.get_summary()
            self.print_summary(summary)

            return True

    def print_summary(self, summary):
        """Print detailed session summary"""
        print(f"\nSession Summary:")
        print(f"  Total packets: {summary.get('packets_received', 0):,}")

        # Data type breakdown
        if 'eeg_samples' in summary:
            print(f"  EEG samples: {summary['eeg_samples']:,}")
        if 'ppg_samples' in summary:
            print(f"  PPG samples: {summary['ppg_samples']:,}")
        if 'imu_samples' in summary:
            print(f"  IMU samples: {summary['imu_samples']:,}")

        # Heart rate statistics
        if self.heart_rates:
            print(f"\n  Heart Rate Statistics:")
            print(f"    Measurements: {len(self.heart_rates)}")
            print(f"    Average: {sum(self.heart_rates)/len(self.heart_rates):.0f} BPM")
            print(f"    Min: {min(self.heart_rates):.0f} BPM")
            print(f"    Max: {max(self.heart_rates):.0f} BPM")

        # File information
        if 'file_info' in summary:
            info = summary['file_info']
            print(f"\n  File Information:")
            print(f"    Path: {info['filepath']}")
            print(f"    Size: {info['file_size_mb']:.2f} MB")
            print(f"    Packets: {info.get('packet_count', 0):,}")

        # Device information
        if 'device_info' in summary:
            device = summary['device_info']
            if 'bp' in device:
                print(f"\n  Device Status:")
                print(f"    Battery: {device['bp']}%")
            if 'fw' in device:
                print(f"    Firmware: {device['fw']}")

        print("\n" + "=" * 70)
        print("Data saved successfully! You can now:")
        print("  1. Replay the recording with 05_save_and_replay.py")
        print("  2. Parse and analyze with 03_parse_data.py")
        print("  3. Visualize with 07_lsl_style_viz.py or 09_frequency_display.py")
        print("=" * 70)

async def main():
    """Main entry point"""
    parser = argparse.ArgumentParser(
        description='Comprehensive Muse S/Athena EEG Band Recorder',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Record for 30 minutes
  python comprehensive_recorder.py --duration 1800

  # Record continuously until stopped
  python comprehensive_recorder.py --continuous

  # Record with specific device address
  python comprehensive_recorder.py --address 00:55:DA:BA:00:86 --duration 600

  # Record for 8 hours (overnight)
  python comprehensive_recorder.py --duration 28800
        """
    )

    parser.add_argument('--address', '-a', 
                       help='Device MAC address (auto-discovers if not specified)')
    parser.add_argument('--duration', '-d', type=int,
                       help='Recording duration in seconds')
    parser.add_argument('--continuous', '-c', action='store_true',
                       help='Record continuously until Ctrl+C')
    parser.add_argument('--preset', '-p', default='p1035',
                       choices=['p1035', 'p1034', 'p21'],
                       help='Sensor preset (p1035=full sensors, p1034=sleep mode)')
    parser.add_argument('--output-dir', '-o', default='comprehensive_recordings',
                       help='Output directory for recordings')
    parser.add_argument('--quiet', '-q', action='store_true',
                       help='Minimize output (only show essential info)')

    args = parser.parse_args()

    # Setup signal handler for graceful shutdown
    signal.signal(signal.SIGINT, signal_handler)

    # Validate arguments
    if not args.continuous and not args.duration:
        print("Error: Either --duration or --continuous must be specified")
        parser.print_help()
        return

    # Create recorder
    recorder = ComprehensiveRecorder(
        save_dir=args.output_dir,
        verbose=not args.quiet
    )

    # Start recording
    success = await recorder.record(
        device_address=args.address,
        duration=args.duration,
        continuous=args.continuous,
        preset=args.preset
    )

    if success:
        print("\n✓ Recording session completed successfully")
    else:
        print("\n✗ Recording session failed")
        sys.exit(1)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n\nRecording interrupted by user")
    except Exception as e:
        print(f"\n\nFatal error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
