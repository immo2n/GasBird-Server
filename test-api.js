// Test script for the IoT API endpoint
// Run with: bun run test-api.js

const SERVER_URL = "http://localhost:3000";

// Test data that simulates IoT device data
const testData = {
  deviceId: "gas-sensor-tester",
  timestamp: new Date().toISOString(),
  sensors: {
    temperature: 23.5,
    humidity: 67.2,
    gasLevel: 45,
    pressure: 1013.25,
  },
  location: {
    latitude: 40.7128,
    longitude: -74.006,
  },
  batteryLevel: 85,
  signalStrength: -65,
};

async function testHealthEndpoint() {
  console.log("🔍 Testing health endpoint...");
  try {
    const response = await fetch(`${SERVER_URL}/health`);
    const data = await response.json();
    console.log("✅ Health check:", data);
  } catch (error) {
    console.error("❌ Health check failed:", error.message);
  }
}

async function testIoTEndpoint() {
  console.log("📡 Testing IoT data endpoint...");
  try {
    const response = await fetch(`${SERVER_URL}/api/iot-data`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(testData),
    });

    const result = await response.json();

    if (response.ok) {
      console.log("✅ Data sent successfully:", result);
    } else {
      console.error("❌ Failed to send data:", result);
    }
  } catch (error) {
    console.error("❌ Request failed:", error.message);
  }
}

async function runTests() {
  console.log("🚀 Starting API tests...\n");

  await testHealthEndpoint();
  console.log("");
  await testIoTEndpoint();

  console.log("\n✨ Tests completed!");
}

// Run the tests
runTests();
