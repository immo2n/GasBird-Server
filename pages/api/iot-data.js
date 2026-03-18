import { supabase } from '../../lib/supabase';

function getSeverity(level) {
  if (level >= 1200) return { label: 'Immediate Action Needed', emoji: '🚨', priority: 5, tag: 'rotating_light' };
  if (level >= 600)  return { label: 'Critical',               emoji: '🔴', priority: 5, tag: 'red_circle'      };
  if (level >= 200)  return { label: 'Warning',                emoji: '🟠', priority: 5, tag: 'orange_circle'   };
  return               { label: 'Caution',               emoji: '⚠️', priority: 5, tag: 'warning'          };
}

async function sendNtfyAlert(topic, deviceName, gasLevel) {
  const sev = getSeverity(gasLevel);
  await fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    headers: {
      'Title':        `GasBird Alert - ${deviceName}`,
      'Priority':     String(sev.priority),
      'Tags':         sev.tag,
      'Content-Type': 'text/plain',
    },
    body: `${sev.emoji} ${sev.label}\nGas level: ${gasLevel} / 2000\nDevice: ${deviceName}`,
  });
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

      // Fire ntfy alert if gas > 20 and ntfy is enabled for this device
      if (Number.isFinite(gasLevel) && gasLevel > 20) {
        const { data: settings } = await supabase
          .from('bird_settings')
          .select('ntfy_mode, ntfy_name')
          .eq('bird_id', deviceId)
          .maybeSingle();

        if (settings?.ntfy_mode) {
          const deviceName = settings.ntfy_name || deviceId;
          sendNtfyAlert(settings.ntfy_mode, deviceName, Math.round(gasLevel)).catch(console.error);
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
