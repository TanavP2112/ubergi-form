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
    if request.method != 'GET':
        return jsonify({"error": "Method not allowed"}), 405
    
    client, collection = get_mongo_client()
    if client is None or collection is None:
        return jsonify({
            "error": "MongoDB connection not available",
            "message": "Database connection failed"
        }), 500
    
    try:
        items = []
        for item in collection.find().sort('timestamp', -1):  # Sort by newest first
            item['_id'] = str(item['_id'])  # Convert ObjectId to string
            items.append(item)
        
        client.close()
        
        return jsonify({
            "data": items,
            "count": len(items),
            "status": "success"
        }), 200
        
    except Exception as e:
        if client:
            client.close()
        print(f"Error retrieving data: {str(e)}")
        return jsonify({
            "error": "Failed to retrieve data from MongoDB",
            "message": str(e)
        }), 500
