#!/usr/bin/env python3
"""
Simple Flask test to debug connection issues
"""

from flask import Flask, jsonify

app = Flask(__name__)

@app.route('/')
def hello():
    return jsonify({
        'message': 'Flask is working!',
        'status': 'success'
    })

@app.route('/api/test')
def test():
    return jsonify({
        'message': 'API endpoint is working!',
        'status': 'success'
    })

if __name__ == '__main__':
    print("🧪 Starting Simple Flask Test")
    print("🌐 Test URLs:")
    print("   - http://localhost:5000/")
    print("   - http://localhost:5000/api/test")
    print("=" * 40)
    
    app.run(debug=True, host='0.0.0.0', port=5000)
