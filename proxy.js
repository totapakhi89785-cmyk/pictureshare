export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });
  const gasUrl = process.env.GAS_WEB_APP_URL;
  if (!gasUrl) return res.status(500).json({ success: false, error: "GAS_WEB_APP_URL is not configured in Vercel." });
  try {
    const response = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({ success: false, error: "Could not reach the Google Drive service." });
  }
}
