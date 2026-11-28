
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const gasUrl = process.env.GAS_WEB_APP_URL;

  if (!gasUrl) {
    return res.status(500).json({
      success: false,
      error: "GAS_WEB_APP_URL is not configured in Vercel."
    });
  }

  try {
    let response = await fetch(gasUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(req.body),
      redirect: "manual"
    });

    // Handle Google's ContentService redirect
    if (response.status >= 300 && response.status < 400) {
      const redirectUrl = response.headers.get("location");

      if (!redirectUrl) {
        throw new Error("Google redirect URL was not provided.");
      }

      response = await fetch(redirectUrl, {
        method: "GET",
        redirect: "follow"
      });
    }

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        success: false,
        error: "Google Apps Script returned non-JSON response.",
        details: raw.slice(0, 500)
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    return res.status(502).json({
      success: false,
      error: error.message || "Could not reach Google Apps Script."
    });
  }
}
