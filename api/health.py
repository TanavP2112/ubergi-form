from flask import Flask, jsonify
from pymongo import MongoClient
from urllib.parse import quote_plus
import os

app = Flask(__name__)

def get_mongo_client():
    """Get MongoDB client with proper connection handling"""
    try:
        username = quote_plus(os.getenv('MONGO_USER', ''))
        password = quote_plus(os.getenv('MONGO_PASSWORD', ''))
        cluster_url = 'cluster0.oz8vjaf.mongodb.net'
        mongo_uri = f'mongodb+srv://{username}:{password}@{cluster_url}/?retryWrites=true&w=majority&appName=Cluster0'
        
        client = MongoClient(mongo_uri)
        client.admin.command('ping')
        return client
    except Exception as e:
        print(f"MongoDB connection failed: {e}")
        return None

def handler(request):
    """Vercel serverless function handler"""
    if request.method != 'GET':
        return jsonify({"error": "Method not allowed"}), 405
    
    client = get_mongo_client()
    if client is None:
        return jsonify({"status": "unhealthy", "message": "MongoDB connection failed"}), 500
    
    try:
        client.close()
        return jsonify({"status": "healthy", "message": "Backend is running and connected to MongoDB"}), 200
    except Exception as e:
        return jsonify({"status": "unhealthy", "message": str(e)}), 500
