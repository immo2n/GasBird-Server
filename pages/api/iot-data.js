import { query } from '../../lib/db';
import { sendNtfyMessage } from '../../lib/ntfy';

function getSeverity(level) {
  if (level >= 1200) return { label: 'Immediate Action Needed', emoji: '🚨', priority: 5, tag: 'rotating_light' };
  if (level >= 600)  return { label: 'Critical',               emoji: '🔴', priority: 5, tag: 'red_circle'      };
  if (level >= 200)  return { label: 'Warning',                emoji: '🟠', priority: 5, tag: 'orange_circle'   };
  return               { label: 'Caution',               emoji: '⚠️', priority: 5, tag: 'warning'          };
}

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

      const deviceId =
        typeof body?.deviceId === 'string'
          ? body.deviceId.trim()
          : '';

      if (!deviceId) {
        return res.status(400).json({
          success: false,
          error: 'deviceId is required',
        });
      }

      const rawGas = body?.sensors?.gasLevel;
      const gasLevel = Number(rawGas);

      const receivedAt = new Date().toISOString();
      const clientIp =
        req.headers['x-forwarded-for'] ||
        req.headers['x-real-ip'] ||
        req.socket.remoteAddress ||
        'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      let insertResult;
      try {
        insertResult = await query(
          `insert into gasbird_data
             (device_id, gas_level, device_data, received_at, client_ip, user_agent)
           values ($1, $2, $3, $4, $5, $6)
           returning id, received_at`,
          [
            deviceId,
            Number.isFinite(gasLevel) ? Math.round(gasLevel) : null,
            body,
            receivedAt,
            clientIp,
            userAgent,
          ]
        );
      } catch (dbErr) {
        console.error('Postgres insert error:', dbErr);
        return res.status(500).json({
          success: false,
          error: 'Database error',
          message: dbErr.message,
        });
      }

      const inserted = insertResult.rows[0];

      const settingsResult = await query(
        `select ntfy_mode, ntfy_name
           from bird_settings
          where bird_id = $1
          limit 1`,
        [deviceId]
      );
      const settings = settingsResult.rows[0];

      const ntfyTopic = settings?.ntfy_mode;
      const deviceName = settings?.ntfy_name || deviceId;

      // Fire ntfy alert if gas > 20 and ntfy is enabled for this device
      if (Number.isFinite(gasLevel) && gasLevel > 20 && ntfyTopic) {
        const gas = Math.round(gasLevel);
        const sev = getSeverity(gas);
        sendNtfyMessage(
          ntfyTopic,
          `GasBird Alert - ${deviceName}`,
          `${sev.emoji} ${sev.label}\nGas level: ${gas} / 2000\nDevice: ${deviceName}`,
          { priority: sev.priority, tags: sev.tag }
        ).catch(console.error);
      }

      // Fire low battery notification (< 50%) at most once every 30 minutes
      const batteryPercent = body?.system?.batteryPercent;
      if (typeof batteryPercent === 'number' && batteryPercent < 50 && ntfyTopic) {
        const notifResult = await query(
          `select battery_last_sent
             from bird_notifs
            where bird_id = $1
            limit 1`,
          [deviceId]
        );
        const notifRecord = notifResult.rows[0];

        const lastSent = notifRecord?.battery_last_sent
          ? new Date(notifRecord.battery_last_sent)
          : null;
        const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);

        if (!lastSent || lastSent < thirtyMinAgo) {
          sendNtfyMessage(
            ntfyTopic,
            `GasBird - Low Battery`,
            `🔋 Battery is low: ${batteryPercent}%\nDevice: ${deviceName}\nPlease charge your GasBird device soon.`,
            { priority: 3, tags: 'battery' }
          ).catch(console.error);

          try {
            await query(
              `insert into bird_notifs (bird_id, battery_last_sent, updated_at)
               values ($1, $2, now())
               on conflict (bird_id)
               do update set
                 battery_last_sent = excluded.battery_last_sent,
                 updated_at = now()`,
              [deviceId, new Date().toISOString()]
            );
          } catch (upsertErr) {
            console.error('bird_notifs upsert error:', upsertErr);
          }
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Data saved successfully',
        id: inserted?.id,
        timestamp: inserted?.received_at ?? receivedAt,
      });
    } catch (error) {
      console.error('Error processing IoT data:', error);
      return res.status(400).json({
        success: false,
        error: 'Invalid JSON or server error',
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
