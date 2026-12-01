async function callGas(payload) {
  const url = process.env.GAS_WEB_APP_URL;
  if (!url) return null;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const { customer, items, paymentMethod = "GCash" } = req.body || {};
    if (!customer || !customer.name || !customer.email || !customer.phone || !customer.address) {
      return res.status(400).json({ ok: false, error: "Complete customer details are required" });
    }
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ ok: false, error: "Cart is empty" });
    }

    const total = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.qty || 1), 0);
    const orderId = "TN-" + Date.now().toString().slice(-6);

    let checkoutUrl = null;
    if (process.env.PAYMONGO_SECRET_KEY) {
      const auth = Buffer.from(`${process.env.PAYMONGO_SECRET_KEY}:`).toString("base64");
      const pmRes = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`
        },
        body: JSON.stringify({
          data: {
            attributes: {
              payment_method_types: ["gcash"],
              line_items: items.map(item => ({
                name: item.name,
                amount: Math.round(Number(item.price) * 100),
                currency: "PHP",
                quantity: Number(item.qty || 1)
              })),
              description: `TECHNEST Order ${orderId} - ${customer.name}`,
              success_url: `${req.headers.origin || ""}/products.html?orderId=${orderId}`,
              cancel_url: `${req.headers.origin || ""}/products.html?cancelled=1`
            }
          }
        })
      });
      const pmData = await pmRes.json();
      checkoutUrl = pmData?.data?.attributes?.checkout_url || null;
    }

    const orderRecord = {
      id: orderId,
      customer,
      items,
      total,
      paymentMethod,
      status: checkoutUrl ? "Pending GCash Payment" : "GCash Order Recorded",
      createdAt: new Date().toISOString()
    };

    await callGas({
      action: "createOrder",
      order: orderRecord,
      items
    });

    return res.status(200).json({
      ok: true,
      orderId,
      status: orderRecord.status,
      total,
      checkoutUrl
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
