// IoT data route
export const iotDataRoute = async (request, corsHeaders, supabase) => {
  try {
    const body = await request.json();
    
    // Prepare data with timestamps and metadata
    const iotData = {
      device_data: body, // Store the raw JSON data
      received_at: new Date().toISOString(),
      client_ip: request.headers.get('x-forwarded-for') || 
                request.headers.get('x-real-ip') || 
                'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
    };

    // Save to Supabase
    const { data, error } = await supabase
      .from('gasbird_data')
      .insert([iotData])
      .select();

    if (error) {
      console.error('Supabase error:', error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Database error',
          message: error.message 
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Data saved successfully',
        id: data[0]?.id,
        timestamp: iotData.received_at
      }),
      {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  } catch (error) {
    console.error('Error processing IoT data:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Invalid JSON or server error' 
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }
};