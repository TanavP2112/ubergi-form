#!/usr/bin/env python3
"""
Script to run the Flask backend server
"""

from backend import app

if __name__ == '__main__':
    print("Starting Flask backend server...")
    print("Server will be available at: http://localhost:5000")
    print("API endpoints:")
    print("  - GET  /api/health - Health check")
    print("  - POST /api/submit-gi-data - Submit GI bleeding data")
    print("  - GET  /api/gi-data - Get all GI bleeding data")
    print("  - GET  /api/gi-data/<id> - Get specific record")
    print("\nPress Ctrl+C to stop the server")
    
    app.run(debug=True, host='0.0.0.0', port=5000) 