import { isAuthenticated } from '../../../lib/auth';
import { query } from '../../../lib/db';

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
    const deviceId =
      typeof req.body?.deviceId === 'string'
        ? req.body.deviceId.trim()
        : '';

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Missing deviceId',
      });
    }

    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 6);
    const cutoffIso = cutoff.toISOString();

    let result;
    try {
      result = await query(
        `delete from gasbird_data
          where device_id = $1
            and received_at < $2`,
        [deviceId, cutoffIso]
      );
    } catch (dbErr) {
      console.error('Cleanup error:', dbErr);
      return res.status(500).json({
        success: false,
        error: 'Database error',
      });
    }

    return res.status(200).json({
      success: true,
      deviceId,
      deleted: result.rowCount || 0,
      cutoff: cutoffIso,
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      error: 'Server error',
    });
  }
}
