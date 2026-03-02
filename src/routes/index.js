import { healthRoute } from "./health.js";
import { iotDataRoute } from "./iot-data.js";
import { loginPage, handleLogin, handleLogout } from "./auth.js";
import { dashboardPage, getLatestData } from "./dashboard.js";
import { isAuthenticated } from "../utils/auth.js";

// Route handler function
export const handleRoutes = async (request, corsHeaders, supabase) => {
  const url = new URL(request.url);
  const method = request.method;

  // Public routes (no auth required)

  // Health check endpoint
  if (url.pathname === "/health" && method === "GET") {
    return await healthRoute(request, corsHeaders);
  }

  // IoT data endpoint (for devices)
  if (url.pathname === "/api/iot-data" && method === "POST") {
    return await iotDataRoute(request, corsHeaders, supabase);
  }

  // Auth routes
  if (url.pathname === "/auth/login" && method === "GET") {
    return await loginPage(request, corsHeaders);
  }

  if (url.pathname === "/auth/login" && method === "POST") {
    return await handleLogin(request, corsHeaders);
  }

  if (url.pathname === "/auth/logout" && method === "GET") {
    return await handleLogout(request, corsHeaders);
  }

  // Protected routes (auth required)
  const authenticated = isAuthenticated(request);

  // Root route - dashboard or login
  if (url.pathname === "/" && method === "GET") {
    if (authenticated) {
      return await dashboardPage(request, corsHeaders, supabase);
    } else {
      // Redirect to login
      return new Response(null, {
        status: 302,
        headers: {
          Location: "/auth/login",
          ...corsHeaders,
        },
      });
    }
  }

  // Dashboard API endpoints
  if (url.pathname === "/api/dashboard/latest" && method === "GET") {
    if (!authenticated) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      );
    }
    return await getLatestData(request, corsHeaders, supabase);
  }

  // 404 for unknown routes
  return new Response(JSON.stringify({ error: "Not Found" }), {
    status: 404,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
};
