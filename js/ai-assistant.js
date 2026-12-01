document.addEventListener("DOMContentLoaded", () => {
  const fab = document.createElement("button");
  fab.className = "btn ai-fab";
  fab.textContent = "TECHNEST AI";

  const panel = document.createElement("div");
  panel.className = "ai-panel";
  panel.innerHTML = `
    <div style="padding:0.75rem 1rem; background:var(--surface-2); display:flex; justify-content:space-between; align-items:center;">
      <strong>TECHNEST Assistant</strong>
      <button class="btn btn-outline" id="ai-close-btn" style="padding:0.15rem 0.5rem;">✕</button>
    </div>
    <div class="ai-messages" id="ai-messages">
      <div class="ai-msg bot">Hi! Ask me about TECHNEST phone stands, laptop sleeves, charging cables, mousepads, organizers, or GCash checkout.</div>
    </div>
    <form class="ai-input-row" id="ai-form">
      <input type="text" id="ai-input" placeholder="Ask about gear or orders..." required>
      <button type="submit" class="btn">Send</button>
    </form>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  fab.addEventListener("click", () => panel.classList.toggle("open"));
  panel.querySelector("#ai-close-btn").addEventListener("click", () => panel.classList.remove("open"));

  const form = panel.querySelector("#ai-form");
  const input = panel.querySelector("#ai-input");
  const msgs = panel.querySelector("#ai-messages");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    msgs.innerHTML += `<div class="ai-msg user">${text}</div>`;
    input.value = "";
    msgs.scrollTop = msgs.scrollHeight;

    const thinking = document.createElement("div");
    thinking.className = "ai-msg bot";
    thinking.textContent = "Thinking...";
    msgs.appendChild(thinking);
    msgs.scrollTop = msgs.scrollHeight;

    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, products: storeData.products || [] })
      });
      const data = await res.json();
      thinking.textContent = data.reply || "Sorry, I couldn't answer that right now.";
    } catch {
      thinking.textContent = "Unable to reach TECHNEST AI right now.";
    }
    msgs.scrollTop = msgs.scrollHeight;
  });
});
