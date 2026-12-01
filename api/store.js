const FALLBACK_PRODUCTS = [
  {
    id: "TN-STAND-01",
    name: "Foldable Aluminum Desk Phone Stand",
    category: "Phone Stands",
    price: 499,
    stock: 18,
    image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=800&q=80",
    description: "Adjustable tilt stand with non-slip silicone pads for phones and mini tablets."
  },
  {
    id: "TN-SLEEVE-02",
    name: "Padded Water-Resistant Laptop Sleeve (15\")",
    category: "Laptop Sleeves",
    price: 899,
    stock: 14,
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
    description: "Slim protective sleeve with plush lining and accessory pocket for 15-inch laptops."
  },
  {
    id: "TN-CABLE-03",
    name: "Braided USB-C to USB-C 100W Fast Cable (2m)",
    category: "Charging Cables",
    price: 399,
    stock: 30,
    image: "https://images.unsplash.com/photo-1609692814858-f7cd2f0afa4f?auto=format&fit=crop&w=800&q=80",
    description: "Tangle-resistant nylon braided cable supporting fast charging and data sync."
  },
  {
    id: "TN-PAD-04",
    name: "Extended Anti-Fray Desk Mousepad (XL)",
    category: "Mousepads",
    price: 549,
    stock: 22,
    image: "https://images.unsplash.com/photo-1616628188540-925618b98c62?auto=format&fit=crop&w=800&q=80",
    description: "Smooth micro-weave surface with stitched edges and non-slip rubber base."
  },
  {
    id: "TN-ORG-05",
    name: "Modular Tech Cable & Charger Organizer Pouch",
    category: "Device Organizers",
    price: 649,
    stock: 16,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    description: "Structured travel pouch with elastic loops and zip pockets for adapters, hubs, and cords."
  }
];

async function callGas(payload = {}) {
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
  try {
    if (req.method === "GET") {
      const { action, orderId } = req.query || {};
      const gas = await callGas({ action: action || "getStore", orderId });

      if (action === "trackOrder") {
        if (gas && gas.ok && gas.order) {
          return res.status(200).json({ ok: true, order: gas.order });
        }
        return res.status(404).json({ ok: false, error: "Order not found" });
      }

      if (gas && gas.ok && Array.isArray(gas.products)) {
        return res.status(200).json({
          ok: true,
          products: gas.products,
          reviews: gas.reviews || [],
          orders: gas.orders || [],
          messages: gas.messages || []
        });
      }

      return res.status(200).json({
        ok: true,
        products: FALLBACK_PRODUCTS,
        reviews: [],
        orders: [],
        messages: []
      });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const gas = await callGas(body);
      if (gas && gas.ok) {
        return res.status(200).json(gas);
      }
      return res.status(200).json({ ok: true, localOnly: true });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
