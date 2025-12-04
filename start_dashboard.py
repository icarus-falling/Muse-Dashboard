#!/usr/bin/env python3
"""
Muse S Dashboard Launcher
Starts both the Python backend and serves the React frontend
"""

import os
import sys
import subprocess
import threading
import time
from pathlib import Path

def print_banner():
    """Print startup banner"""
    print("=" * 70)
    print("🧠 MUSE S DASHBOARD - Real-time EEG & Biometric Monitoring")
    print("=" * 70)
    print("Backend:  Python FastAPI with WebSocket streaming")
    print("Frontend: React TypeScript with real-time charts")
    print("Local:    http://localhost:8000")
    print("=" * 70)

def check_backend_dependencies():
    """Check if backend dependencies are installed"""
    try:
        import fastapi
        import uvicorn
        import bleak
        print("✅ Backend dependencies found")
        return True
    except ImportError as e:
        print(f"❌ Missing backend dependency: {e}")
        print("Install with: pip install -e .[web]")
        return False

def check_frontend_build():
    """Check if frontend is built"""
    frontend_dist = Path("frontend/dist")
    if frontend_dist.exists():
        print("✅ Frontend build found")
        return True
    else:
        print("⚠️  Frontend not built yet")
        return False

def build_frontend():
    """Build the React frontend"""
    print("📦 Building React frontend...")
    
    # Check if node_modules exists
    if not Path("frontend/node_modules").exists():
        print("📥 Installing frontend dependencies...")
        result = subprocess.run(
            ["npm", "install"], 
            cwd="frontend",
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            print(f"❌ Frontend dependency installation failed: {result.stderr}")
            return False
    
    # Build the frontend
    result = subprocess.run(
        ["npm", "run", "build"], 
        cwd="frontend",
        capture_output=True,
        text=True
    )
    
    if result.returncode == 0:
        print("✅ Frontend build complete")
        return True
    else:
        print(f"❌ Frontend build failed: {result.stderr}")
        return False

def start_backend():
    """Start the FastAPI backend server"""
    print("🚀 Starting backend server...")
    
    # Add backend directory to Python path
    backend_dir = os.path.join(os.getcwd(), "backend")
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)
    
    # Change to backend directory
    os.chdir("backend")
    
    try:
        # Import and start the web server
        from muse_web_server import main
        main()
    except KeyboardInterrupt:
        print("\n🛑 Backend server stopped")
    except Exception as e:
        print(f"❌ Backend server error: {e}")

def start_development_mode():
    """Start in development mode (separate frontend dev server)"""
    print("🔧 Development Mode")
    print("Backend:  http://localhost:8000")
    print("Frontend: http://localhost:5173")
    print("-" * 50)
    
    def start_backend_dev():
        # Add backend directory to Python path
        backend_dir = os.path.join(os.getcwd(), "backend")
        if backend_dir not in sys.path:
            sys.path.insert(0, backend_dir)
        os.chdir("backend")
        try:
            from muse_web_server import main
            main()
        except KeyboardInterrupt:
            pass
    
    def start_frontend_dev():
        time.sleep(2)  # Let backend start first
        subprocess.run(["npm", "run", "dev"], cwd="frontend")
    
    # Start both servers
    backend_thread = threading.Thread(target=start_backend_dev, daemon=True)
    frontend_thread = threading.Thread(target=start_frontend_dev, daemon=True)
    
    backend_thread.start()
    frontend_thread.start()
    
    try:
        # Keep main thread alive
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Development servers stopped")

def main():
    """Main launcher function"""
    print_banner()
    
    # Parse command line arguments
    dev_mode = "--dev" in sys.argv or "-d" in sys.argv
    force_build = "--build" in sys.argv or "-b" in sys.argv
    
    # Check backend dependencies
    if not check_backend_dependencies():
        sys.exit(1)
    
    if dev_mode:
        # Development mode - separate servers
        start_development_mode()
    else:
        # Production mode - built frontend served by backend
        frontend_ready = check_frontend_build()
        
        if not frontend_ready or force_build:
            if not build_frontend():
                print("❌ Cannot start without frontend build")
                print("Try running with --dev flag for development mode")
                sys.exit(1)
        
        print("🌐 Starting integrated server...")
        print("Dashboard: http://localhost:8000")
        print("API:       http://localhost:8000/api")
        print("WebSocket: ws://localhost:8000/ws")
        print("-" * 50)
        print("Press Ctrl+C to stop")
        
        start_backend()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n👋 Goodbye!")
        sys.exit(0)
    except Exception as e:
        print(f"❌ Startup failed: {e}")
        sys.exit(1)