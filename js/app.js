let storeData = { products: [], reviews: [], orders: [], messages: [] };
let cart = JSON.parse(localStorage.getItem("technest_cart") || "[]");

function formatPeso(amount) {
  return "₱" + Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function saveCart() {
  localStorage.setItem("technest_cart", JSON.stringify(cart));
  updateCartUI();
}

function toggleCart() {
  const drawer = document.getElementById("cart-drawer");
  if (drawer) drawer.classList.toggle("open");
}

function addToCart(productId) {
  const prod = storeData.products.find(p => p.id === productId);
  if (!prod || prod.stock <= 0) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    if (existing.qty < prod.stock) existing.qty += 1;
  } else {
    cart.push({
      id: prod.id,
      name: prod.name,
      price: Number(prod.price),
      image: prod.image,
      qty: 1
    });
  }
  saveCart();
  const drawer = document.getElementById("cart-drawer");
  if (drawer && !drawer.classList.contains("open")) drawer.classList.add("open");
}

function changeQty(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }
  saveCart();
}

function updateCartUI() {
  const countEl = document.getElementById("cart-count");
  const listEl = document.getElementById("cart-list");
  const totalEl = document.getElementById("cart-total");

  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  if (countEl) countEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = formatPeso(totalAmount);

  if (listEl) {
    if (!cart.length) {
      listEl.innerHTML = `<p style="color:var(--muted);">Your TECHNEST cart is empty.</p>`;
    } else {
      listEl.innerHTML = cart.map(item => `
        <div class="cart-item">
          <div>
            <div style="font-weight:600; font-size:0.92rem;">${item.name}</div>
            <div style="color:var(--muted); font-size:0.84rem;">${formatPeso(item.price)} each</div>
          </div>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <button class="btn btn-outline" style="padding:0.2rem 0.55rem;" onclick="changeQty('${item.id}', -1)">-</button>
            <span>${item.qty}</span>
            <button class="btn btn-outline" style="padding:0.2rem 0.55rem;" onclick="changeQty('${item.id}', 1)">+</button>
          </div>
        </div>
      `).join("");
    }
  }
}

function productCardHTML(p) {
  const outOfStock = Number(p.stock) <= 0;
  return `
    <article class="card">
      <img src="${p.image}" alt="${p.name}" loading="lazy">
      <div class="card-body">
        <div class="card-meta">${p.category} • ${outOfStock ? "Out of stock" : p.stock + " in stock"}</div>
        <h3 class="card-title">${p.name}</h3>
        <p class="card-text">${p.description}</p>
        <div class="price-row">
          <span class="price">${formatPeso(p.price)}</span>
          <button class="btn" ${outOfStock ? "disabled" : ""} onclick="addToCart('${p.id}')">
            ${outOfStock ? "Sold Out" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderFeatured() {
  const grid = document.getElementById("featured-grid");
  if (!grid) return;
  grid.innerHTML = storeData.products.slice(0, 4).map(productCardHTML).join("");
}

function applyFilters() {
  const grid = document.getElementById("catalog-grid");
  if (!grid) return;
  const q = (document.getElementById("search-box")?.value || "").toLowerCase().trim();
  const cat = document.getElementById("category-select")?.value || "All";

  const filtered = storeData.products.filter(p => {
    const matchesCat = cat === "All" || p.category === cat;
    const matchesText = !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    return matchesCat && matchesText;
  });

  grid.innerHTML = filtered.length
    ? filtered.map(productCardHTML).join("")
    : `<p style="color:var(--muted);">No accessories match your filter.</p>`;
}

function renderReviews() {
  const grid = document.getElementById("reviews-grid");
  if (!grid) return;
  if (!storeData.reviews.length) {
    grid.innerHTML = `<p style="color:var(--muted);">No reviews yet. Be the first to review TECHNEST.</p>`;
    return;
  }
  grid.innerHTML = storeData.reviews.map(r => {
    const reviewer = r.author || r.name || "Verified Buyer";
    const stars = Number(r.rating || r.stars) || 5;
    return `
      <div class="card" style="padding:1rem;">
        <div style="font-weight:700;">${reviewer} • ${"★".repeat(stars)}</div>
        <p class="card-text" style="margin-top:0.4rem;">${r.comment}</p>
      </div>
    `;
  }).join("");
}

async function loadStoreData() {
  try {
    const res = await fetch("/api/store");
    const data = await res.json();
    if (data && Array.isArray(data.products)) {
      storeData = {
        products: data.products || [],
        reviews: data.reviews || [],
        orders: data.orders || [],
        messages: data.messages || []
      };
    }
  } catch (err) {
    console.warn("Using fallback catalog:", err);
  }
  renderFeatured();
  applyFilters();
  renderReviews();
  updateCartUI();
}

async function checkoutWithGcash(e) {
  e.preventDefault();
  if (!cart.length) {
    alert("Please add at least one item to your cart first.");
    return;
  }

  const btn = document.getElementById("gcash-pay-btn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Processing GCash...";
  }

  const payload = {
    customer: {
      name: document.getElementById("cust-name").value.trim(),
      email: document.getElementById("cust-email").value.trim(),
      phone: document.getElementById("cust-phone").value.trim(),
      address: document.getElementById("cust-address").value.trim()
    },
    items: cart,
    paymentMethod: "GCash"
  };

  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok || (!result.ok && result.status !== "success")) {
      throw new Error(result.error || result.message || "GCash checkout failed");
    }

    if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
      return;
    }

    const orderId = result.orderId || result.order?.orderId;
    const status = result.status || result.order?.fulfillmentStatus || "Processing";
    alert(`GCash Order Created!\nOrder ID: ${orderId}\nStatus: ${status}`);
    cart = [];
    saveCart();
    toggleCart();
    loadStoreData();
  } catch (err) {
    alert("Checkout error: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Pay with GCash";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadStoreData();

  const revForm = document.getElementById("review-form");
  if (revForm) {
    revForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const author = document.getElementById("rev-name").value.trim();
      const rating = Number(document.getElementById("rev-stars").value);
      const body = {
        action: "addReview",
        author,
        name: author,
        rating,
        stars: rating,
        comment: document.getElementById("rev-text").value.trim()
      };
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.ok || data.status === "success") {
        revForm.reset();
        loadStoreData();
      }
    });
  }

  const trackForm = document.getElementById("track-form");
  if (trackForm) {
    trackForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const orderId = document.getElementById("track-order-id").value.trim();
      const out = document.getElementById("track-output");
      out.innerHTML = `<p style="color:var(--muted); margin-top:0.75rem;">Checking order...</p>`;
      const res = await fetch(`/api/store?action=trackOrder&orderId=${encodeURIComponent(orderId)}`);
      const data = await res.json();
      if ((data.ok || data.status === "success") && data.order) {
        const displayId = data.order.orderId || data.order.id;
        const displayStatus = data.order.fulfillmentStatus || data.order.status || "Processing";
        out.innerHTML = `
          <div class="card" style="padding:1rem; margin-top:0.75rem;">
            <div><strong>Order ID:</strong> ${displayId}</div>
            <div><strong>Status:</strong> ${displayStatus}</div>
            <div><strong>Total:</strong> ${formatPeso(data.order.total)}</div>
            <div><strong>Payment:</strong> ${data.order.paymentStatus || data.order.paymentMethod || "GCash"}</div>
          </div>
        `;
      } else {
        out.innerHTML = `<p style="color:var(--danger); margin-top:0.75rem;">Order not found.</p>`;
      }
    });
  }

  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const subject = document.getElementById("msg-topic").value;
      const body = {
        action: "submitContact",
        name: document.getElementById("msg-name").value.trim(),
        email: document.getElementById("msg-email").value.trim(),
        subject,
        topic: subject,
        message: document.getElementById("msg-body").value.trim()
      };
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.ok || data.status === "success") {
        contactForm.reset();
        alert("Message sent to TECHNEST support!");
      }
    });
  }
});
