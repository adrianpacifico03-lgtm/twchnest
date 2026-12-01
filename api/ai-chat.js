export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const { message = "", products = [] } = req.body || {};
    if (!message.trim()) {
      return res.status(400).json({ ok: false, error: "Message is required" });
    }

    const catalogSummary = Array.isArray(products) && products.length
      ? products.map(p => `${p.name} (${p.category}, ₱${p.price}, stock: ${p.stock})`).join("; ")
      : "Phone stands, laptop sleeves, charging cables, mousepads, and device organizers.";

    if (!process.env.GEMINI_API_KEY) {
      const q = message.toLowerCase();
      if (q.includes("gcash") || q.includes("pay")) {
        return res.status(200).json({
          ok: true,
          reply: "You can pay via GCash right inside the TECHNEST Cart drawer on any page. Once submitted, you get an Order ID (e.g., TN-123456) to track on the Products page."
        });
      }
      return res.status(200).json({
        ok: true,
        reply: `TECHNEST carries ${catalogSummary}. Ask me about any category, price, or GCash checkout!`
      });
    }

    const prompt = [
      "You are the helpful shopping assistant for TECHNEST, an online tech accessories store in the Philippines.",
      `Current catalog: ${catalogSummary}.`,
      "Keep answers concise, helpful, and focused on TECHNEST products, prices in PHP (₱), GCash checkout, and order tracking.",
      `Customer question: ${message}`
    ].join("\n");

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await apiRes.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "Sorry, I couldn't generate a response right now.";

    return res.status(200).json({ ok: true, reply });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
