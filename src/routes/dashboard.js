import { readFile } from 'fs/promises';
import { join } from 'path';
import { getUserFromRequest } from '../utils/auth.js';

// Dashboard page
export const dashboardPage = async (request, corsHeaders, supabase) => {
  try {
    const user = getUserFromRequest(request);
    const htmlPath = join(process.cwd(), 'src', 'templates', 'dashboard.html');
    let html = await readFile(htmlPath, 'utf8');
    
    // Replace username placeholder
    html = html.replace('{{username}}', user?.username || 'User');
    
    return new Response(html, {
      headers: { 'Content-Type': 'text/html', ...corsHeaders },
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    return new Response('Dashboard not found', { 
      status: 500,
      headers: corsHeaders 
    });
  }
};

// Get latest data for dashboard
export const getLatestData = async (request, corsHeaders, supabase) => {
  try {
    // Get the latest record
    const { data: latestData, error: latestError } = await supabase
      .from('gasbird_data')
      .select('*')
      .order('received_at', { ascending: false })
      .limit(1);

    if (latestError) {
      console.error('Error fetching latest data:', latestError);
      return new Response(
        JSON.stringify({ success: false, error: 'Database error' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    // Get total count
    const { count, error: countError } = await supabase
      .from('gasbird_data')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('Error fetching count:', countError);
    }

    const response = {
      success: true,
      data: latestData && latestData.length > 0 ? latestData[0] : null,
      totalRecords: count || 0
    };

    return new Response(
      JSON.stringify(response),
      {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  } catch (error) {
    console.error('Error in getLatestData:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }
};