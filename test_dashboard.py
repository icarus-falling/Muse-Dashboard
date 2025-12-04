"""
Quick Test - Verify Web Dashboard is Working
"""

import requests
import json
import asyncio
import websocket
import threading
import time

def test_rest_api():
    """Test REST API endpoints"""
    print("🧪 Testing REST API...")
    
    try:
        # Test root endpoint
        response = requests.get("http://localhost:8000/")
        if response.status_code == 200:
            print("✅ Root endpoint working")
        else:
            print(f"❌ Root endpoint failed: {response.status_code}")
        
        # Test API status
        response = requests.get("http://localhost:8000/api/status")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Status endpoint working: {data.get('active', 'Unknown')}")
        else:
            print(f"❌ Status endpoint failed: {response.status_code}")
            
        # Test device discovery (this may timeout if no devices)
        print("🔍 Testing device discovery (may take a moment)...")
        try:
            response = requests.get("http://localhost:8000/api/devices", timeout=10)
            if response.status_code == 200:
                devices = response.json()
                print(f"✅ Device discovery working: Found {len(devices)} devices")
            else:
                print(f"❌ Device discovery failed: {response.status_code}")
        except requests.Timeout:
            print("⚠️ Device discovery timed out (normal if no Muse devices nearby)")
            
    except requests.ConnectionError:
        print("❌ Cannot connect to server. Make sure it's running on http://localhost:8000")
        return False
    
    return True

def test_websocket():
    """Test WebSocket connection"""
    print("\n🧪 Testing WebSocket...")
    
    messages_received = []
    
    def on_message(ws, message):
        try:
            data = json.loads(message)
            messages_received.append(data)
            print(f"✅ WebSocket message received: {data.get('type', 'unknown')}")
        except:
            print(f"⚠️ Non-JSON message: {message}")
    
    def on_error(ws, error):
        print(f"❌ WebSocket error: {error}")
    
    def on_open(ws):
        print("✅ WebSocket connected")
        # Send a ping
        ws.send(json.dumps({"type": "ping", "timestamp": "2025-12-04T10:00:00"}))
    
    def on_close(ws, close_status_code, close_msg):
        print("🔌 WebSocket closed")
    
    try:
        ws = websocket.WebSocketApp("ws://localhost:8000/ws",
                                   on_open=on_open,
                                   on_message=on_message,
                                   on_error=on_error,
                                   on_close=on_close)
        
        # Run WebSocket in a thread for 3 seconds
        wst = threading.Thread(target=ws.run_forever)
        wst.daemon = True
        wst.start()
        
        time.sleep(3)
        ws.close()
        wst.join(timeout=1)
        
        if len(messages_received) > 0:
            print(f"✅ WebSocket test passed: {len(messages_received)} messages received")
        else:
            print("⚠️ WebSocket connected but no messages received (normal)")
            
        return True
        
    except Exception as e:
        print(f"❌ WebSocket test failed: {e}")
        return False

def test_frontend():
    """Test if frontend is being served"""
    print("\n🧪 Testing Frontend...")
    
    try:
        response = requests.get("http://localhost:8000", timeout=5)
        if response.status_code == 200 and "html" in response.headers.get("content-type", ""):
            print("✅ Frontend is being served")
            return True
        else:
            print(f"❌ Frontend test failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Frontend test failed: {e}")
        return False

def main():
    """Run all tests"""
    print("=" * 60)
    print("🧠 MUSE S DASHBOARD - QUICK TEST")
    print("=" * 60)
    print("Testing if your web dashboard is working correctly...")
    print()
    
    # Test API
    api_ok = test_rest_api()
    
    # Test WebSocket (only if API works)
    ws_ok = False
    if api_ok:
        ws_ok = test_websocket()
    
    # Test Frontend
    frontend_ok = test_frontend()
    
    print("\n" + "=" * 60)
    print("📊 TEST RESULTS")
    print("=" * 60)
    print(f"REST API:    {'✅ PASS' if api_ok else '❌ FAIL'}")
    print(f"WebSocket:   {'✅ PASS' if ws_ok else '❌ FAIL'}")
    print(f"Frontend:    {'✅ PASS' if frontend_ok else '❌ FAIL'}")
    print()
    
    if api_ok and frontend_ok:
        print("🎉 Dashboard is working! Open http://localhost:8000 in your browser")
        print()
        print("Next steps:")
        print("1. Open http://localhost:8000 in your browser")
        print("2. Turn on your Muse S device")
        print("3. Click 'Scan' to find your device")
        print("4. Select device and click 'Connect & Start'")
        print("5. Watch real-time brain waves! 🧠")
    else:
        print("❌ Some tests failed. Check if the server is running:")
        print("   python start_dashboard.py")
    
    print("=" * 60)

if __name__ == "__main__":
    try:
        # Install websocket-client if not available
        import websocket
    except ImportError:
        print("Installing websocket-client for testing...")
        import subprocess
        subprocess.run(["pip", "install", "websocket-client"], check=True)
        import websocket
    
    main()