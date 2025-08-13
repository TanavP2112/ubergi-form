#!/usr/bin/env python3
"""
Test script to verify MongoDB connection
"""

from urllib.parse import quote_plus
from pymongo import MongoClient

def test_mongodb_connection():
    print("🔍 Testing MongoDB connection...")
    
    # MongoDB Connection - properly encode username and password
    # Load from environment variables for security
    import os
    from dotenv import load_dotenv
    
    load_dotenv()
    
    username = quote_plus(os.getenv('MONGO_USER', ''))
    password = quote_plus(os.getenv('MONGO_PASSWORD', ''))
    cluster_url = 'cluster0.oz8vjaf.mongodb.net'
    database_name = 'gi_bleeding_db'
    collection_name = 'patient_records'

    # Construct the MongoDB URI with properly encoded credentials
    mongo_uri = f'mongodb+srv://{username}:{password}@{cluster_url}/?retryWrites=true&w=majority&appName=Cluster0'
    
    print(f"🔗 Connecting to: {cluster_url}")
    print(f"📊 Database: {database_name}")
    print(f"📁 Collection: {collection_name}")
    
    try:
        # Create client
        client = MongoClient(mongo_uri)
        
        # Test the connection
        client.admin.command('ping')
        print("✅ Successfully connected to MongoDB!")
        
        # Test database access
        db = client[database_name]
        collection = db[collection_name]
        
        # Test a simple operation
        count = collection.count_documents({})
        print(f"📈 Current documents in collection: {count}")
        
        # Test inserting a test document
        test_doc = {
            "test": True,
            "timestamp": "2024-01-01T00:00:00Z",
            "message": "Connection test successful"
        }
        
        result = collection.insert_one(test_doc)
        print(f"✅ Test document inserted with ID: {result.inserted_id}")
        
        # Clean up test document
        collection.delete_one({"_id": result.inserted_id})
        print("🧹 Test document cleaned up")
        
        client.close()
        print("✅ MongoDB connection test completed successfully!")
        return True
        
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        print("\n🔧 Troubleshooting tips:")
        print("1. Check if your MongoDB Atlas cluster is running")
        print("2. Verify your username and password are correct")
        print("3. Check if your IP address is whitelisted in MongoDB Atlas")
        print("4. Ensure your cluster URL is correct")
        return False

if __name__ == "__main__":
    test_mongodb_connection() 