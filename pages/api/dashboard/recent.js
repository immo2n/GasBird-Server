import { isAuthenticated } from '../../../lib/auth';
import { query } from '../../../lib/db';

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

const GAS_MAX = 2000;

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
    const deviceId =
      typeof req.query.deviceId === 'string'
        ? req.query.deviceId.trim()
        : '';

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

    let result;
    try {
      result = await query(
        `select received_at, gas_level
           from gasbird_data
          where device_id = $1
            and received_at >= $2
          order by received_at asc
          limit $3`,
        [deviceId, since, limit]
      );
    } catch (dbErr) {
      console.error('Error fetching recent data:', dbErr);
      return res.status(500).json({
        success: false,
        error: 'Database error',
      });
    }

    const points = result.rows
      .map((row) => {
        const ts = row?.received_at
          ? new Date(row.received_at).getTime()
          : NaN;

        if (!Number.isFinite(ts)) return null;

        const v = Number.isFinite(row?.gas_level)
          ? row.gas_level
          : 0;

        return {
          t: ts,
          v: clamp(Math.round(v), 0, GAS_MAX),
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      deviceId,
      points,
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      error: 'Server error',
    });
  }
}
