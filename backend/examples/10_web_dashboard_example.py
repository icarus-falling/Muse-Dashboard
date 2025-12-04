"""
Example 10: Web Dashboard Integration
Shows how to run the Muse S web dashboard programmatically
"""

import asyncio
import sys
import os

# Add backend to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from muse_web_server import main as start_web_server

def main():
    """
    Start the Muse S web dashboard
    
    This example shows how to start the web server programmatically.
    For normal use, just run: python start_dashboard.py
    """
    
    print("=" * 60)
    print("Muse S Web Dashboard Example")
    print("=" * 60)
    print()
    print("Starting web server...")
    print("🌐 Dashboard: http://localhost:8000")
    print("📡 WebSocket: ws://localhost:8000/ws") 
    print("📚 API Docs: http://localhost:8000/docs")
    print()
    print("Features:")
    print("  - Real-time EEG visualization (7 channels)")
    print("  - Heart rate monitoring with zones")
    print("  - Device discovery and connection")
    print("  - WebSocket streaming")
    print("  - Responsive web interface")
    print()
    print("Usage:")
    print("  1. Open http://localhost:8000 in your browser")
    print("  2. Click 'Scan' to find your Muse S device")
    print("  3. Select device and click 'Connect & Start'")
    print("  4. Watch real-time brain waves and heart rate!")
    print()
    print("Press Ctrl+C to stop the server")
    print("=" * 60)
    
    try:
        # Start the FastAPI web server
        start_web_server()
    except KeyboardInterrupt:
        print("\n\n🛑 Web server stopped")
        print("Goodbye! 👋")
    except Exception as e:
        print(f"\n❌ Error starting web server: {e}")
        print("Make sure you have installed web dependencies:")
        print("  pip install -e .[web]")

if __name__ == "__main__":
    main()