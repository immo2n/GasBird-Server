import { config } from "dotenv";
import { handleRoutes } from "./src/routes/index.js";
import { initializeSupabase } from "./src/config/database.js";

// Load environment variables
config();

// Initialize Supabase client
const supabase = initializeSupabase();

// Define the server
const server = Bun.serve({
  port: process.env.PORT || 3000,
  async fetch(request) {
    const method = request.method;

    // Enable CORS
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    // Handle preflight requests
    if (method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Handle all routes
    return await handleRoutes(request, corsHeaders, supabase);
  },
});

console.log(`🚀 Server running on http://localhost:${server.port}`);
console.log(
  `📡 IoT Data endpoint: POST http://localhost:${server.port}/api/iot-data`,
);
console.log(`❤️  Health check: GET http://localhost:${server.port}/health`);
