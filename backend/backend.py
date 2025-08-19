from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
from bson.objectid import ObjectId
import datetime
from urllib.parse import quote_plus
import os
from dotenv import load_dotenv

# load environment variables from .env file
load_dotenv()

app = Flask(__name__)
# Configure CORS to allow both localhost and Vercel domains
# this should work now
CORS(app, origins=[
    'http://localhost:3000',
    'https://ubergi-form.vercel.app',
])

# MongoDB Connection - properly encode username and password
# Add user and password to .env file before committing to github
username = quote_plus(os.getenv('MONGO_USER'))
password = quote_plus(os.getenv('MONGO_PASSWORD'))
cluster_url = 'cluster0.oz8vjaf.mongodb.net'
database_name = 'gi_bleeding_db'
collection_name = 'patient_records'

# Construct the MongoDB URI with properly encoded credentials
mongo_uri = f'mongodb+srv://{username}:{password}@{cluster_url}/?retryWrites=true&w=majority&appName=Cluster0'

try:
    client = MongoClient(mongo_uri)
    # Test the connection
    client.admin.command('ping')
    print("✅ Successfully connected to MongoDB!")
except Exception as e:
    print(f"❌ Failed to connect to MongoDB: {e}")
    client = None

if client:
    db = client[database_name]
    collection = db[collection_name]
else:
    db = None
    collection = None

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    if client is None:
        return jsonify({"status": "unhealthy", "message": "MongoDB connection failed"}), 500
    return jsonify({"status": "healthy", "message": "Backend is running and connected to MongoDB"}), 200

@app.route('/api/submit-gi-data', methods=['POST'])
def submit_gi_data():
    """Submit GI bleeding form data to MongoDB"""
    if client is None or collection is None:
        return jsonify({
            "error": "MongoDB connection not available",
            "message": "Database connection failed"
        }), 500
    
    try:
        data = request.json
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Add timestamp to the data
        data['timestamp'] = datetime.datetime.utcnow()
        data['created_at'] = datetime.datetime.utcnow().isoformat()
        
        # Insert the data into MongoDB
        result = collection.insert_one(data)
        
        return jsonify({
            "message": "GI bleeding data successfully stored in MongoDB",
            "id": str(result.inserted_id),
            "status": "success"
        }), 201
        
    except Exception as e:
        print(f"Error storing data: {str(e)}")
        return jsonify({
            "error": "Failed to store data in MongoDB",
            "message": str(e)
        }), 500

@app.route('/api/submit-gi-data-bulk', methods=['POST'])
def submit_gi_data_bulk():
    """Submit multiple GI bleeding form data combinations to MongoDB"""
    if client is None or collection is None:
        return jsonify({
            "error": "MongoDB connection not available",
            "message": "Database connection failed"
        }), 500
    
    try:
        data = request.json
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Check if it's a single record or array of records
        if isinstance(data, dict):
            # Single record - convert to array
            records = [data]
        elif isinstance(data, list):
            # Array of records
            records = data
        else:
            return jsonify({"error": "Invalid data format. Expected object or array"}), 400
        
        if not records:
            return jsonify({"error": "No records provided"}), 400
        
        # Add timestamps to all records
        current_time = datetime.datetime.utcnow()
        current_time_iso = current_time.isoformat()
        
        for record in records:
            record['timestamp'] = current_time
            record['created_at'] = current_time_iso
        
        # Insert all records into MongoDB
        if len(records) == 1:
            # Single record insertion
            result = collection.insert_one(records[0])
            inserted_ids = [str(result.inserted_id)]
        else:
            # Bulk insertion
            result = collection.insert_many(records)
            inserted_ids = [str(id) for id in result.inserted_ids]
        
        return jsonify({
            "message": f"Successfully stored {len(records)} GI bleeding data record(s) in MongoDB",
            "ids": inserted_ids,
            "count": len(records),
            "status": "success"
        }), 201
        
    except Exception as e:
        print(f"Error storing bulk data: {str(e)}")
        return jsonify({
            "error": "Failed to store bulk data in MongoDB",
            "message": str(e)
        }), 500

@app.route('/api/gi-data', methods=['GET'])
def get_gi_data():
    """Retrieve all GI bleeding data from MongoDB"""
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
        
        return jsonify({
            "data": items,
            "count": len(items),
            "status": "success"
        }), 200
        
    except Exception as e:
        print(f"Error retrieving data: {str(e)}")
        return jsonify({
            "error": "Failed to retrieve data from MongoDB",
            "message": str(e)
        }), 500

@app.route('/api/gi-data/<record_id>', methods=['GET'])
def get_gi_data_by_id(record_id):
    """Retrieve a specific GI bleeding record by ID"""
    if client is None or collection is None:
        return jsonify({
            "error": "MongoDB connection not available",
            "message": "Database connection failed"
        }), 500
    
    try:
        item = collection.find_one({'_id': ObjectId(record_id)})
        
        if not item:
            return jsonify({"error": "Record not found"}), 404
        
        item['_id'] = str(item['_id'])
        return jsonify({
            "data": item,
            "status": "success"
        }), 200
        
    except Exception as e:
        print(f"Error retrieving record: {str(e)}")
        return jsonify({
            "error": "Failed to retrieve record",
            "message": str(e)
        }), 500

# This is required for Vercel to recognize the Flask app
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
    