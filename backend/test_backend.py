#!/usr/bin/env python3
"""
Test script to verify the backend is working correctly
"""

import requests
import json

def test_backend():
    base_url = "http://localhost:5000"
    
    print("Testing backend endpoints...")
    
    # Test health check
    try:
        response = requests.get(f"{base_url}/api/health")
        if response.status_code == 200:
            print("✅ Health check passed")
        else:
            print(f"❌ Health check failed: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ Backend is not running. Please start the backend first.")
        return
    
    # Test data submission
    test_data = {
        "scenario": "Upper Source of Bleeding requiring Urgent Endoscopy (<4 hours).",
        "hematochezia": "None",
        "hematemesis": "None",
        "melena": "Brown",
        "anemia": "Present",
        "duration": "1-3",
        "ageMin": "45",
        "ageMax": "65",
        "gender": "Male",
        "syncope": False,
        "priorGIB": True,
        "unstableCAD": False,
        "copd": False,
        "chronicRenalFailure": False,
        "riskForStressUlcer": False,
        "cirrhosis": False,
        "anticoagulationUse": True,
        "bloodPressureSys": ">90",
        "bloodPressureDia": ">60",
        "heartRate": "<100",
        "orthostasis": False,
        "ngLavage": "None",
        "rectalExam": "Brown",
        "hemoglobinCount": "8-10",
        "hemoglobinDrop": "<2",
        "platelets": ">150",
        "inr": "<2.5",
        "bunCrRatio": "Rising",
        "baselineBunCrRatio": "<25",
        "timeLastBowelMovement": "Brown",
        "timeOfDay": "5AM-5PM",
        "recentEndoscopy": "<3 years",
        "name": "Dr. Test User",
        "email": "test@example.com",
        "tel": "555-1234",
        "npi": "1234567890",
        "comments": "Test submission"
    }
    
    try:
        response = requests.post(
            f"{base_url}/api/submit-gi-data",
            headers={"Content-Type": "application/json"},
            data=json.dumps(test_data)
        )
        
        if response.status_code == 201:
            result = response.json()
            print("✅ Data submission successful")
            print(f"   Record ID: {result.get('id')}")
        else:
            print(f"❌ Data submission failed: {response.status_code}")
            print(f"   Response: {response.text}")
    except Exception as e:
        print(f"❌ Data submission error: {str(e)}")
    
    # Test data retrieval
    try:
        response = requests.get(f"{base_url}/api/gi-data")
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Data retrieval successful - {result.get('count', 0)} records found")
        else:
            print(f"❌ Data retrieval failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Data retrieval error: {str(e)}")

if __name__ == "__main__":
    test_backend() 