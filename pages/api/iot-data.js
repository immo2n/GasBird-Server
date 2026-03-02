import { supabase } from '../../lib/supabase';

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'POST') {
    try {
      const body = req.body;
      
      // Prepare data with timestamps and metadata
      const iotData = {
        device_data: body, // Store the raw JSON data
        received_at: new Date().toISOString(),
        client_ip: req.headers['x-forwarded-for'] || 
                  req.headers['x-real-ip'] || 
                  req.socket.remoteAddress ||
                  'unknown',
        user_agent: req.headers['user-agent'] || 'unknown',
      };

      // Save to Supabase
      const { data, error } = await supabase
        .from('gasbird_data')
        .insert([iotData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        return res.status(500).json({
          success: false,
          error: 'Database error',
          message: error.message
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Data saved successfully',
        id: data[0]?.id,
        timestamp: iotData.received_at
      });
    } catch (error) {
      console.error('Error processing IoT data:', error);
      return res.status(400).json({
        success: false,
        error: 'Invalid JSON or server error'
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}