from flask import Flask, jsonify, request
from pymongo import MongoClient
from urllib.parse import quote_plus
import datetime
import os
import json

app = Flask(__name__)

def get_mongo_client():
    """Get MongoDB client with proper connection handling"""
    try:
        username = quote_plus(os.getenv('MONGO_USER', ''))
        password = quote_plus(os.getenv('MONGO_PASSWORD', ''))
        cluster_url = 'cluster0.oz8vjaf.mongodb.net'
        database_name = 'gi_bleeding_db'
        collection_name = 'patient_records'
        mongo_uri = f'mongodb+srv://{username}:{password}@{cluster_url}/?retryWrites=true&w=majority&appName=Cluster0'
        
        client = MongoClient(mongo_uri)
        client.admin.command('ping')
        db = client[database_name]
        collection = db[collection_name]
        return client, collection
    except Exception as e:
        print(f"MongoDB connection failed: {e}")
        return None, None

def handler(request):
    """Vercel serverless function handler"""
    if request.method != 'POST':
        return jsonify({"error": "Method not allowed"}), 405
    
    client, collection = get_mongo_client()
    if client is None or collection is None:
        return jsonify({
            "error": "MongoDB connection not available",
            "message": "Database connection failed"
        }), 500
    
    try:
        # Get JSON data from request
        if hasattr(request, 'get_json'):
            data = request.get_json()
        else:
            # Handle Vercel request format
            data = json.loads(request.body) if hasattr(request, 'body') else request.json
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Add timestamp to the data
        data['timestamp'] = datetime.datetime.utcnow()
        data['created_at'] = datetime.datetime.utcnow().isoformat()
        
        # Insert the data into MongoDB
        result = collection.insert_one(data)
        client.close()
        
        return jsonify({
            "message": "GI bleeding data successfully stored in MongoDB",
            "id": str(result.inserted_id),
            "status": "success"
        }), 201
        
    except Exception as e:
        if client:
            client.close()
        print(f"Error storing data: {str(e)}")
        return jsonify({
            "error": "Failed to store data in MongoDB",
            "message": str(e)
        }), 500
