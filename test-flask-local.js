// Test script for Flask API endpoints locally
// Run this with: node test-flask-local.js
// Make sure to start the Flask backend first: cd backend && python backend.py

const BASE_URL = 'http://localhost:5000';

async function testEndpoint(endpoint, method = 'GET', data = null) {
  const url = `${BASE_URL}${endpoint}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    console.log(`Testing ${method} ${endpoint}...`);
    const response = await fetch(url, options);
    const result = await response.json();
    
    console.log(`Status: ${response.status}`);
    console.log(`Response:`, result);
    console.log('---');
    
    return { status: response.status, data: result };
  } catch (error) {
    console.error(`Error testing ${endpoint}:`, error.message);
    console.log('---');
    return { status: 'error', data: error.message };
  }
}

async function runTests() {
  console.log('Testing Flask API endpoints locally...\n');

  // Test health check
  await testEndpoint('/api/health');

  // Test single record submission
  const testData = {
    scenario: "Test scenario",
    hematochezia: "None",
    hematemesis: "None",
    melena: "Brown",
    anemia: "Present",
    duration: "1-3",
    age: "45-65",
    gender: "Male",
    syncope: false,
    priorGIB: true,
    unstableCAD: false,
    copd: false,
    chronicRenalFailure: false,
    riskForStressUlcer: false,
    cirrhosis: false,
    anticoagulationUse: true,
    bloodPressureSys: ">90",
    bloodPressureDia: ">60",
    heartRate: "<100",
    orthostasis: false,
    ngLavage: "None",
    rectalExam: "Brown",
    hemoglobinCount: "8-10",
    hemoglobinDrop: "<2",
    platelets: ">150",
    inr: "<2.5",
    bunCrRatio: "Rising",
    baselineBunCrRatio: "<25",
    timeLastBowelMovement: "Brown",
    timeOfDay: "5AM-5PM",
    recentEndoscopy: "<3 years",
    name: "Dr. Test User",
    email: "test@example.com",
    tel: "555-1234",
    npi: "1234567890",
    comments: "Test submission from Flask locally"
  };

  await testEndpoint('/api/submit-gi-data', 'POST', testData);

  // Test bulk submission
  const bulkData = [testData, { ...testData, name: "Dr. Test User 2" }];
  await testEndpoint('/api/submit-gi-data-bulk', 'POST', bulkData);

  // Test data retrieval
  await testEndpoint('/api/gi-data');

  console.log('All tests completed!');
}

// Run tests if this file is executed directly
if (typeof window === 'undefined') {
  runTests().catch(console.error);
}
