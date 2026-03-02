// Health check route
export const healthRoute = async (request, corsHeaders) => {
  return new Response(
    JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }),
    {
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    }
  );
};