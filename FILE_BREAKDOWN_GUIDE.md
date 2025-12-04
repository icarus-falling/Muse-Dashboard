# AMUSED-PY FILE BREAKDOWN AND USAGE GUIDE
# Complete Reference for Muse S/Athena EEG Band Data Recording

## QUICK START - YOUR MAIN FILES

### For Recording Data:
**comprehensive_recorder.py** (NEW - USE THIS!)
- Records ALL sensors simultaneously
- Usage: `python comprehensive_recorder.py --duration 3600  # 1 hour`
- Usage: `python comprehensive_recorder.py --continuous   # Until stopped`
- Best for: Any serious data collection session

**02_full_sensors.py** - Simple 30-second recording example
- Records EEG, PPG, IMU to binary file
- Good for: Testing if everything works

**05_save_and_replay.py** - Record and replay functionality
- Records data and shows how to replay it
- Good for: Understanding the workflow

---

## COMPLETE FILE BREAKDOWN

### CORE LIBRARY FILES (The Engine)

**muse_stream_client.py** ⭐ MAIN CLIENT
- The primary interface for recording
- Handles connection, streaming, saving
- Provides callbacks for real-time processing
- Use: Import this in your own scripts
- Key class: `MuseStreamClient`

**muse_raw_stream.py** 
- Handles binary file I/O
- Reads/writes raw packets efficiently
- ~10x smaller files than CSV
- Use: Automatically used by MuseStreamClient

**muse_realtime_decoder.py**
- Decodes raw binary packets to usable data
- Extracts EEG, PPG, IMU, heart rate
- Use: Automatically used when decode_realtime=True

**muse_data_parser.py**
- Parse recorded binary files
- Extract specific data types
- Convert to numpy arrays/CSV
- Use: For post-processing recorded data

**muse_replay.py**
- Replay recorded sessions
- Speed control (1x, 2x, etc.)
- Time range selection
- Use: Analyze recordings offline

**muse_ppg_heart_rate.py**
- Heart rate extraction from PPG signals
- Signal quality assessment
- Use: Automatically used for heart rate

**muse_fnirs_processor.py**
- Process fNIRS (functional near-infrared spectroscopy) data
- For Muse S sleep monitoring
- Use: Advanced sleep analysis

**muse_integrated_parser.py**
- Unified parser for all data types
- Use: Parse complex recordings

**muse_sleep_client.py**
- Specialized client for overnight sleep monitoring
- Follows exact sleep protocol sequence
- Use: For sleep studies (8+ hours)

**muse_sleep_parser.py**
- Parse sleep session data
- Extract sleep stages, HRV
- Use: Sleep data analysis

**muse_exact_client.py**
- Low-level client with exact protocol control
- For advanced users who need precise control
- Use: Custom protocol experiments

**muse_discovery.py**
- Find and list Muse devices
- Bluetooth scanning
- Use: Device discovery

**muse_discovery_gui.py**
- GUI for device discovery
- Shows battery, signal strength
- Use: Visual device selection

**muse_visualizer.py**
- Real-time visualization of EEG/PPG/IMU
- Spectrogram, time-series plots
- Use: Live data monitoring

---

### EXAMPLE FILES (Learn By Doing)

**01_basic_streaming.py** - Your First Program
- Simplest possible example
- Streams 30 seconds, no saving
- Start here: Verify your device works

**02_full_sensors.py** - Record Everything
- Records EEG (7 channels), PPG, IMU
- Saves to binary file
- Use: Template for basic recording

**03_parse_data.py** - Analyze Recordings
- Shows how to parse saved files
- Extract EEG, PPG, IMU data
- Convert to CSV or numpy
- Use: After recording, to process data

**04_stream_with_callbacks.py** - Real-Time Processing
- Process data as it arrives (no saving)
- Calculate metrics in real-time
- Use: Live feedback applications

**05_save_and_replay.py** ⭐ Complete Workflow
- Record → Save → Replay → Analyze
- Shows entire pipeline
- Use: Understand the full workflow

**06_heart_monitor.py** - Heart Rate Display
- Visual heart rate monitor with GUI
- Live BPM display, trends, zones
- Use: Heart rate biofeedback

**07_lsl_style_viz.py** - Live Visualization
- LSL-style multi-channel display
- Real-time EEG, PPG, IMU plots
- Use: Monitor data quality during recording

**09_frequency_display.py** - Frequency Analysis
- Real-time FFT and spectrograms
- Alpha, beta, theta wave detection
- Use: EEG frequency analysis

**full_record.py** - Kitchen Sink Recorder
- Attempts to record everything possible
- Both binary and CSV output
- Use: Maximum data capture

---

## DATA TYPES EXPLANATION

### What Each Sensor Records:

**EEG (Electroencephalography)**
- Channels: TP9, AF7, AF8, TP10 (4 main) + AUX (3 extra)
- Sampling rate: 256 Hz
- Measures: Brain electrical activity
- Use for: Meditation, focus, sleep stages, cognitive workload

**PPG (Photoplethysmography)**
- 3 wavelengths: IR, Red, Green
- Sampling rate: 64 Hz
- Measures: Blood volume changes
- Use for: Heart rate, HRV, blood oxygen estimation

**IMU (Inertial Measurement Unit)**
- Accelerometer (3-axis): Linear motion
- Gyroscope (3-axis): Rotational motion
- Sampling rate: 52 Hz
- Use for: Head movement, sleep position, artifact detection

**Derived Metrics:**
- Heart Rate: Calculated from PPG (BPM)
- HRV: Heart rate variability
- Contact Quality: Electrode connection status
- Battery: Device battery level

---

## USAGE SCENARIOS

### Scenario 1: "I want to record a meditation session"
```bash
python comprehensive_recorder.py --duration 1200  # 20 minutes
```

### Scenario 2: "I want to record overnight sleep"
```bash
python comprehensive_recorder.py --duration 28800  # 8 hours
# OR use muse_sleep_client.py for specialized sleep monitoring
```

### Scenario 3: "I want real-time feedback during meditation"
```python
# Use 04_stream_with_callbacks.py as template
# Register callback for alpha waves
# Process in real-time without saving
```

### Scenario 4: "I want to visualize brain waves live"
```bash
python 07_lsl_style_viz.py  # Multi-channel display
python 09_frequency_display.py  # Frequency analysis
```

### Scenario 5: "I recorded data, now what?"
```bash
# Option 1: Parse to CSV
python 03_parse_data.py

# Option 2: Replay and analyze
python 05_save_and_replay.py
```

---

## FILE FORMATS

### Binary (.bin) - Default
- Compact: ~10x smaller than CSV
- Fast: Efficient read/write
- Lossless: All raw data preserved
- Replay: Can replay at different speeds
- Location: `muse_data/` or `recorded_sessions/`

### CSV - Optional
- Human-readable
- Easy to import (Excel, Python, R, MATLAB)
- Larger file size
- Generate: Use 03_parse_data.py or full_record.py

---

## PRESETS EXPLAINED

**p1035** - Full Sensor Suite (RECOMMENDED)
- All 7 EEG channels
- All 3 PPG channels
- Full IMU (accel + gyro)
- Best for: Most use cases

**p1034** - Sleep Mode
- Optimized for overnight recording
- Lower power consumption
- Full sensor coverage
- Best for: Sleep studies

**p21** - Basic Mode
- 4 main EEG channels
- PPG
- Best for: Quick tests

---

## TROUBLESHOOTING GUIDE

### "No device found"
1. Turn on Muse S (hold button until LED lights)
2. Enable Bluetooth on computer
3. Move device closer
4. Check if another app is connected

### "Connection drops during recording"
1. Keep device within 5 meters
2. Ensure good skin contact
3. Check battery level
4. Remove Bluetooth interference sources

### "No heart rate detected"
1. Wear headband correctly (sensors on forehead)
2. Wait 30 seconds for signal stabilization
3. Ensure PPG sensors are clean
4. Check that preset includes PPG (p1034/p1035)

### "Noisy EEG data"
1. Clean electrodes with isopropyl alcohol
2. Ensure hair doesn't block sensors
3. Reduce movement during recording
4. Check electrode contact quality

---

## ADVANCED USAGE

### Create Custom Recording Script:
```python
from muse_stream_client import MuseStreamClient
from muse_discovery import find_muse_devices

async def my_recorder():
    client = MuseStreamClient(save_raw=True, decode_realtime=True)

    # Custom callbacks
    client.on_eeg(lambda data: print(f"EEG: {data}"))
    client.on_heart_rate(lambda hr: print(f"HR: {hr}"))

    devices = await find_muse_devices()
    await client.connect_and_stream(devices[0].address, duration_seconds=60)
```

### Parse Recordings Programmatically:
```python
from muse_data_parser import MuseDataParser

parser = MuseDataParser("muse_data/recording.bin")
eeg_data = parser.get_eeg_data()  # Returns numpy array
ppg_data = parser.get_ppg_data()
heart_rates = parser.get_heart_rates()
```

---

## WHAT TO USE WHEN

| Task | Primary File | Backup Option |
|------|--------------|---------------|
| Record any duration | comprehensive_recorder.py | 02_full_sensors.py |
| Find devices | muse_discovery.py | muse_discovery_gui.py |
| Real-time analysis | 04_stream_with_callbacks.py | 07_lsl_style_viz.py |
| Parse recordings | 03_parse_data.py | muse_data_parser.py |
| Replay recordings | 05_save_and_replay.py | muse_replay.py |
| Sleep monitoring | muse_sleep_client.py | comprehensive_recorder.py |
| Heart rate only | 06_heart_monitor.py | 04_stream_with_callbacks.py |
| Live visualization | 07_lsl_style_viz.py | 09_frequency_display.py |
| Frequency analysis | 09_frequency_display.py | muse_visualizer.py |

---

## OUTPUT FILES EXPLAINED

After recording with `comprehensive_recorder.py`:

```
comprehensive_recordings/
├── muse_20231203_143022.bin    # Raw binary data (ALL sensors)
└── session_stats.txt            # Optional summary file
```

The .bin file contains:
- Timestamped packets
- All EEG channels (256 Hz)
- All PPG channels (64 Hz)
- IMU data (52 Hz)
- Control/status packets
- Battery info
- Device metadata

Size: ~1-2 MB per minute of recording

---

## KEY DIFFERENCES BETWEEN FILES

### Recording Files:
- **comprehensive_recorder.py**: Full-featured, production-ready
- **02_full_sensors.py**: Simple example (30 sec fixed)
- **muse_sleep_client.py**: Optimized for 8+ hour sessions
- **full_record.py**: Experimental, tries everything

### Parsing Files:
- **03_parse_data.py**: Example with explanations
- **muse_data_parser.py**: Library, use in your code
- **muse_integrated_parser.py**: Unified parser for complex data

### Visualization Files:
- **07_lsl_style_viz.py**: Multi-channel time series
- **09_frequency_display.py**: FFT and spectrograms
- **06_heart_monitor.py**: Heart rate focus
- **muse_visualizer.py**: Library for custom viz

---

## RECOMMENDED WORKFLOW

1. **Test Connection**
   ```bash
   python 01_basic_streaming.py
   ```

2. **Record Data**
   ```bash
   python comprehensive_recorder.py --duration 1800  # 30 min
   ```

3. **Verify Recording**
   ```bash
   python 05_save_and_replay.py  # Select recorded file
   ```

4. **Parse and Analyze**
   ```bash
   python 03_parse_data.py
   # Outputs CSV files: decoded_eeg.csv, decoded_ppg.csv, etc.
   ```

5. **Analyze in Your Tool**
   - Python: pandas, scipy, mne
   - R: read.csv
   - MATLAB: readtable
   - Excel: Open CSV directly

---

## COMPARISON TO YOUR GOALS

### ✓ What You Asked For:
1. **Record all parameters** → comprehensive_recorder.py ✓
2. **Any duration** → --duration or --continuous ✓
3. **Keep recording** → Handles interrupts gracefully ✓
4. **Full control** → Command-line arguments + callbacks ✓
5. **Understand each file** → This breakdown ✓

### Your Best Options:
1. **Daily use**: comprehensive_recorder.py
2. **Quick test**: 01_basic_streaming.py
3. **Analysis**: 03_parse_data.py
4. **Live feedback**: 04_stream_with_callbacks.py
5. **Sleep study**: muse_sleep_client.py

---

END OF BREAKDOWN
