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
    const deviceId =
      typeof req.query.deviceId === 'string'
        ? req.query.deviceId.trim()
        : '';

    let latestQuery = supabase
      .from('gasbird_data')
      .select('id, device_id, gas_level, received_at')
      .order('received_at', { ascending: false })
      .limit(1);

    let countQuery = supabase
      .from('gasbird_data')
      .select('*', { count: 'exact', head: true });

    if (deviceId) {
      latestQuery = latestQuery.eq('device_id', deviceId);
      countQuery = countQuery.eq('device_id', deviceId);
    }

    const [{ data: latestData, error: latestError }, { count, error: countError }] =
      await Promise.all([latestQuery, countQuery]);

    if (latestError) {
      return res.status(500).json({
        success: false,
        error: 'Database error'
      });
    }

    if (countError) {
      return res.status(500).json({
        success: false,
        error: 'Database error'
      });
    }

    return res.status(200).json({
      success: true,
      data: latestData && latestData.length > 0 ? latestData[0] : null,
      totalRecords: count || 0,
      deviceId: deviceId || null
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
}