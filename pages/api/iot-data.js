import { supabase } from '../../lib/supabase';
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

      const iotData = {
        device_id: deviceId,
        gas_level: Number.isFinite(gasLevel) ? Math.round(gasLevel) : null,
        device_data: body,
        received_at: new Date().toISOString(),
        client_ip:
          req.headers['x-forwarded-for'] ||
          req.headers['x-real-ip'] ||
          req.socket.remoteAddress ||
          'unknown',
        user_agent: req.headers['user-agent'] || 'unknown',
      };

      const { data, error } = await supabase
        .from('gasbird_data')
        .insert([iotData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        return res.status(500).json({
          success: false,
          error: 'Database error',
          message: error.message,
        });
      }

      const { data: settings } = await supabase
        .from('bird_settings')
        .select('ntfy_mode, ntfy_name')
        .eq('bird_id', deviceId)
        .maybeSingle();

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
        const { data: notifRecord } = await supabase
          .from('bird_notifs')
          .select('battery_last_sent')
          .eq('bird_id', deviceId)
          .maybeSingle();

        const lastSent = notifRecord?.battery_last_sent ? new Date(notifRecord.battery_last_sent) : null;
        const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);

        if (!lastSent || lastSent < thirtyMinAgo) {
          sendNtfyMessage(
            ntfyTopic,
            `GasBird - Low Battery`,
            `🔋 Battery is low: ${batteryPercent}%\nDevice: ${deviceName}\nPlease charge your GasBird device soon.`,
            { priority: 3, tags: 'battery' }
          ).catch(console.error);

          const { error: upsertError } = await supabase
            .from('bird_notifs')
            .upsert({ bird_id: deviceId, battery_last_sent: new Date().toISOString() }, { onConflict: 'bird_id' });
          if (upsertError) console.error('bird_notifs upsert error:', upsertError);
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Data saved successfully',
        id: data[0]?.id,
        timestamp: iotData.received_at,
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
