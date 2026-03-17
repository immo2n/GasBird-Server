import { isAuthenticated } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAuthenticated(req, res)) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized'
    });
  }

  try {
    const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId.trim() : '';

    let latestQuery = supabase
      .from('gasbird_data')
      .select('*')
      .order('received_at', { ascending: false })
      .limit(1);

    if (deviceId) {
      latestQuery = latestQuery.eq('device_id', deviceId);
    }

    const { data: latestData, error: latestError } = await latestQuery;

    if (latestError) {
      console.error('Error fetching latest data:', latestError);
      return res.status(500).json({
        success: false,
        error: 'Database error'
      });
    }

    let countQuery = supabase
      .from('gasbird_data')
      .select('*', { count: 'exact', head: true });

    if (deviceId) {
      countQuery = countQuery.eq('device_id', deviceId);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.error('Error fetching count:', countError);
    }

    return res.status(200).json({
      success: true,
      data: latestData && latestData.length > 0 ? latestData[0] : null,
      totalRecords: count || 0,
      deviceId: deviceId || null
    });
  } catch (error) {
    console.error('Error in getLatestData:', error);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
}