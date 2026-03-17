import { isAuthenticated } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Check authentication
    if (!isAuthenticated(req, res)) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    try {
      const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId.trim() : '';

      // Get the latest record
      let latestQuery = supabase
        .from('gasbird_data')
        .select('*')
        .order('received_at', { ascending: false })
        .limit(1);

      if (deviceId) {
        // device_data is JSONB; PostgREST supports ->> filters in column name
        latestQuery = latestQuery.eq('device_data->>deviceId', deviceId);
      }

      const { data: latestData, error: latestError } = await latestQuery;

      if (latestError) {
        console.error('Error fetching latest data:', latestError);
        return res.status(500).json({
          success: false,
          error: 'Database error'
        });
      }

      // Get total count
      let countQuery = supabase
        .from('gasbird_data')
        .select('*', { count: 'exact', head: true });

      if (deviceId) {
        countQuery = countQuery.eq('device_data->>deviceId', deviceId);
      }

      const { count, error: countError } = await countQuery;

      if (countError) {
        console.error('Error fetching count:', countError);
      }

      const response = {
        success: true,
        data: latestData && latestData.length > 0 ? latestData[0] : null,
        totalRecords: count || 0,
        deviceId: deviceId || null
      };

      return res.status(200).json(response);
    } catch (error) {
      console.error('Error in getLatestData:', error);
      return res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}