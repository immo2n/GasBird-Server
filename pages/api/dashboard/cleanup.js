import { isAuthenticated } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAuthenticated(req, res)) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
    });
  }

  try {
    const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim() : '';
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Missing deviceId',
      });
    }

    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 6);
    const cutoffIso = cutoff.toISOString();

    const { count, error } = await supabase
      .from('gasbird_data')
      .delete({ count: 'exact' })
      .eq('device_data->>deviceId', deviceId)
      .lt('received_at', cutoffIso);

    if (error) {
      console.error('Cleanup error:', error);
      return res.status(500).json({
        success: false,
        error: 'Database error',
      });
    }

    return res.status(200).json({
      success: true,
      deviceId,
      deleted: count || 0,
      cutoff: cutoffIso,
    });
  } catch (e) {
    console.error('Cleanup handler error:', e);
    return res.status(500).json({
      success: false,
      error: 'Server error',
    });
  }
}

