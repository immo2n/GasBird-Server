import { isAuthenticated } from '../../../lib/auth';
import { query } from '../../../lib/db';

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

    const latestSql = deviceId
      ? `select * from gasbird_data
           where device_id = $1
           order by received_at desc
           limit 1`
      : `select * from gasbird_data
           order by received_at desc
           limit 1`;
    const latestParams = deviceId ? [deviceId] : [];

    const countSql = deviceId
      ? `select count(*)::bigint as count from gasbird_data where device_id = $1`
      : `select count(*)::bigint as count from gasbird_data`;
    const countParams = deviceId ? [deviceId] : [];

    let latestResult;
    let countResult;
    try {
      [latestResult, countResult] = await Promise.all([
        query(latestSql, latestParams),
        query(countSql, countParams),
      ]);
    } catch (dbErr) {
      console.error('Error fetching latest data:', dbErr);
      return res.status(500).json({
        success: false,
        error: 'Database error',
      });
    }

    const latestRow = latestResult.rows[0] || null;
    const count = Number(countResult.rows[0]?.count ?? 0);

    return res.status(200).json({
      success: true,
      data: latestRow,
      totalRecords: count,
      deviceId: deviceId || null,
    });
  } catch (error) {
    console.error('Error in getLatestData:', error);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
}
