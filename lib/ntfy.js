/**
 * Send a notification to an ntfy.sh topic.
 * @param {string} topic  - The ntfy topic (channel code)
 * @param {string} title  - Notification title
 * @param {string} body   - Notification body text
 * @param {object} [opts] - Optional overrides: priority (1-5), tags (string)
 */
export async function sendNtfyMessage(topic, title, body, opts = {}) {
  await fetch(`https://ntfy.sh/${topic}`, {
    method: "POST",
    headers: {
      Title: title,
      Priority: String(opts.priority ?? 3),
      Tags: opts.tags ?? "bell",
      "Content-Type": "text/plain",
    },
    body,
  });
}
