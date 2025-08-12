#!/usr/bin/env python3
"""
Flask Backend Startup Script
Usage: python run.py
"""

import os
from dotenv import load_dotenv
from app import app

# Load environment variables
load_dotenv()

if __name__ == '__main__':
    print("🚀 Starting Flask Backend for MoorTech Dashboard")
    print("📊 Database connections: cc_dw, cc_landing, ignitiondb")
    print("🌐 API will be available at: http://localhost:5000")
    print("📋 Available endpoints:")
    print("   - GET  /api/health")
    print("   - GET  /api/test-db")
    print("   - GET  /api/alarms")
    print("   - POST /api/alarms/<id>/acknowledge")
    print("   - GET  /api/units/<id>/kpis")
    print("   - GET  /api/units/<id>/status")
    print("   - GET  /api/kpis/<unit_id>")
    print("   - GET  /api/tags/<tag_id>/history")
    print("   - GET  /api/configs")
    print("   - GET  /api/telemetry/<tag_id>")
    print("=" * 50)
    
    app.run(
        debug=os.getenv('FLASK_DEBUG', 'True').lower() == 'true',
        host='0.0.0.0',
        port=int(os.getenv('FLASK_PORT', 5000))
    )
