import { isAuthenticated } from "../../../lib/auth";
import { query } from "../../../lib/db";
import { sendNtfyMessage } from "../../../lib/ntfy";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function generateCode() {
  let code = "GB-";
  for (let i = 0; i < 8; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export default async function handler(req, res) {
  if (!isAuthenticated(req, res)) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const deviceId = req.method === "GET" ? req.query.deviceId : req.body?.deviceId;
  if (!deviceId) {
    return res.status(400).json({ success: false, error: "deviceId required" });
  }

  if (req.method === "GET") {
    try {
      const result = await query(
        `select ntfy_mode, ntfy_name
           from bird_settings
          where bird_id = $1
          limit 1`,
        [deviceId]
      );
      const row = result.rows[0];
      return res.json({
        success: true,
        ntfy_mode: row?.ntfy_mode ?? null,
        ntfy_name: row?.ntfy_name ?? null,
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  if (req.method === "POST") {
    const { action, name } = req.body;

    try {
      if (action === "rename") {
        await query(
          `update bird_settings
              set ntfy_name = $1,
                  updated_at = now()
            where bird_id = $2`,
          [name ?? null, deviceId]
        );
        return res.json({ success: true, ntfy_name: name ?? null });
      }

      if (action === "disable") {
        // Insert-or-update ntfy_mode=null. Leave ntfy_name untouched on update.
        const result = await query(
          `insert into bird_settings (bird_id, ntfy_mode, updated_at)
           values ($1, null, now())
           on conflict (bird_id)
           do update set ntfy_mode = null,
                         updated_at = now()
           returning ntfy_name`,
          [deviceId]
        );
        return res.json({
          success: true,
          ntfy_mode: null,
          ntfy_name: result.rows[0]?.ntfy_name ?? null,
        });
      }

      if (action === "enable") {
        // Insert-or-update ntfy_mode AND ntfy_name (matching prior Supabase
        // upsert behaviour, which set ntfy_name = deviceId on every enable).
        const ntfyMode = generateCode();
        const result = await query(
          `insert into bird_settings (bird_id, ntfy_mode, ntfy_name, updated_at)
           values ($1, $2, $3, now())
           on conflict (bird_id)
           do update set ntfy_mode = excluded.ntfy_mode,
                         ntfy_name = excluded.ntfy_name,
                         updated_at = now()
           returning ntfy_name`,
          [deviceId, ntfyMode, deviceId]
        );
        return res.json({
          success: true,
          ntfy_mode: ntfyMode,
          ntfy_name: result.rows[0]?.ntfy_name ?? deviceId,
        });
      }

      if (action === "reset") {
        const existingResult = await query(
          `select ntfy_mode, ntfy_name
             from bird_settings
            where bird_id = $1
            limit 1`,
          [deviceId]
        );
        const existing = existingResult.rows[0];

        if (existing?.ntfy_mode) {
          sendNtfyMessage(
            existing.ntfy_mode,
            "GasBird - Notification ID Reset",
            `Your notification ID has been reset.\nPlease log in to your GasBird account and subscribe to your new ID to continue receiving alerts.`,
            { priority: 5, tags: "warning" }
          ).catch(console.error);
        }

        const ntfyMode = generateCode();
        const result = await query(
          `insert into bird_settings (bird_id, ntfy_mode, updated_at)
           values ($1, $2, now())
           on conflict (bird_id)
           do update set ntfy_mode = excluded.ntfy_mode,
                         updated_at = now()
           returning ntfy_name`,
          [deviceId, ntfyMode]
        );
        return res.json({
          success: true,
          ntfy_mode: ntfyMode,
          ntfy_name: result.rows[0]?.ntfy_name ?? null,
        });
      }

      return res.status(400).json({ success: false, error: "Invalid action" });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  res.status(405).json({ success: false, error: "Method not allowed" });
}
