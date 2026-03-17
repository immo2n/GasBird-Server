import { isAuthenticated } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

const GAS_MAX = 3900;

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAuthenticated(req, res)) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
    });
  }

  try {
    const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId.trim() : '';
    const hours = clamp(Number(req.query.hours ?? 48) || 48, 1, 168);
    const limit = clamp(Number(req.query.limit ?? 1500) || 1500, 50, 5000);

    if (!deviceId) {
      return res.status(200).json({
        success: true,
        deviceId: null,
        points: [],
      });
    }

    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('gasbird_data')
      .select('received_at, device_data')
      .eq('device_data->>deviceId', deviceId)
      .gte('received_at', since)
      .order('received_at', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error fetching recent data:', error);
      return res.status(500).json({
        success: false,
        error: 'Database error',
      });
    }

    const points = (data || [])
      .map((row) => {
        const ts = row?.received_at ? new Date(row.received_at).getTime() : NaN;
        if (!Number.isFinite(ts)) return null;

        // Always return a point. If gasLevel is missing/invalid, treat as 0 so the chart still renders.
        const raw = row?.device_data?.sensors?.gasLevel;
        const gasLevel = Number(raw);
        const v = Number.isFinite(gasLevel) ? gasLevel : 0;
        return { t: ts, v: clamp(Math.round(v), 0, GAS_MAX) };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      deviceId,
      points,
    });
  } catch (e) {
    console.error('Error in recent:', e);
    return res.status(500).json({
      success: false,
      error: 'Server error',
    });
  }
}

