import { isAuthenticated } from "../../../lib/auth";
import { supabase } from "../../../lib/supabase";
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
    const { data, error } = await supabase
      .from("bird_settings")
      .select("ntfy_mode, ntfy_name")
      .eq("bird_id", deviceId)
      .maybeSingle();

    if (error) return res.status(500).json({ success: false, error: error.message });
    return res.json({ success: true, ntfy_mode: data?.ntfy_mode ?? null, ntfy_name: data?.ntfy_name ?? null });
  }

  if (req.method === "POST") {
    const { action, name } = req.body;

    if (action === "rename") {
      const { error } = await supabase
        .from("bird_settings")
        .update({ ntfy_name: name ?? null })
        .eq("bird_id", deviceId);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.json({ success: true, ntfy_name: name ?? null });
    }

    let ntfy_mode;
    let upsertPayload = { bird_id: deviceId };

    if (action === "disable") {
      ntfy_mode = null;
      upsertPayload.ntfy_mode = null;
    } else if (action === "enable") {
      ntfy_mode = generateCode();
      upsertPayload.ntfy_mode = ntfy_mode;
      upsertPayload.ntfy_name = deviceId; // default name = device id on first enable
    } else if (action === "reset") {
      const { data: existing } = await supabase
        .from("bird_settings")
        .select("ntfy_mode, ntfy_name")
        .eq("bird_id", deviceId)
        .maybeSingle();

      if (existing?.ntfy_mode) {
        sendNtfyMessage(
          existing.ntfy_mode,
          "GasBird - Notification ID Reset",
          `Your notification ID has been reset.\nPlease log in to your GasBird account and subscribe to your new ID to continue receiving alerts.`,
          { priority: 5, tags: "warning" }
        ).catch(console.error);
      }

      ntfy_mode = generateCode();
      upsertPayload.ntfy_mode = ntfy_mode;
    } else {
      return res.status(400).json({ success: false, error: "Invalid action" });
    }

    const { error } = await supabase
      .from("bird_settings")
      .upsert(upsertPayload, { onConflict: "bird_id" });

    if (error) return res.status(500).json({ success: false, error: error.message });
    return res.json({ success: true, ntfy_mode, ntfy_name: upsertPayload.ntfy_name ?? null });
  }

  res.status(405).json({ success: false, error: "Method not allowed" });
}
