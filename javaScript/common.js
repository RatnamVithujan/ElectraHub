/* ElectraHub - shared script (header menu, sign-in state, helpers). Loaded on every page. */

(function () {
  const API = "../php/";

  const PLACEHOLDER =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#b6dcea"/><text x="50%" y="50%" font-family="sans-serif" font-size="22" fill="#0a2540" text-anchor="middle" dominant-baseline="middle">No image</text></svg>'
    );

  /* ---------- small helpers ---------- */
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function money(n) {
    return "Rs. " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function formatDate(str) {
    // MySQL "YYYY-MM-DD HH:MM:SS" -> readable
    const d = new Date(String(str).replace(" ", "T"));
    return d.toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }

  async function api(file, options = {}) {
    const res = await fetch(API + file, { credentials: "same-origin", ...options });
    let data = null;
    try { data = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || "Something went wrong. Please try again.");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function sendJSON(file, body, method = "POST") {
    return api(file, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  function productImage(p) {
    return p.image_url || p.category_image_url || PLACEHOLDER;
  }

  function productCard(p) {
    const hasDeal = p.old_price && p.old_price > p.price;
    const off = hasDeal ? Math.round((1 - p.price / p.old_price) * 100) : 0;
    const out = p.available <= 0;
    return `
      <a class="product-card" href="product-details.html?id=${p.product_id}">
        <div class="product-img">
          ${off ? `<span class="badge badge-deal">-${off}%</span>` : ""}
          ${out ? `<span class="badge badge-out">Fully reserved</span>` : ""}
          <img src="${esc(productImage(p))}" alt="${esc(p.name)}" loading="lazy"
               onerror="this.onerror=null;this.src=EH.PLACEHOLDER" />
        </div>
        <div class="product-info">
          <span class="product-cat">${esc(p.category_name)}</span>
          <h3 class="product-name">${esc(p.name)}</h3>
          <div class="product-price">
            <span class="price-now">${money(p.price)}</span>
            ${hasDeal ? `<span class="price-old">${money(p.old_price)}</span>` : ""}
          </div>
        </div>
      </a>`;
  }

  /* ---------- cart (kept in this browser; checked against stock when reserving) ---------- */
  const CART_KEY = "eh_cart";

  const cart = {
    get() {
      try {
        const list = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        return Array.isArray(list) ? list.filter((i) => i && i.id > 0 && i.qty > 0) : [];
      } catch (e) {
        return [];
      }
    },
    save(items) {
      try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) { /* storage blocked */ }
      cart.updateBadge();
    },
    add(id, qty, max = 10) {
      const items = cart.get();
      const found = items.find((i) => i.id === id);
      if (found) found.qty = Math.min(max, found.qty + qty);
      else items.push({ id, qty: Math.min(max, qty) });
      cart.save(items);
    },
    setQty(id, qty) {
      const items = cart.get();
      const found = items.find((i) => i.id === id);
      if (found) found.qty = qty;
      cart.save(items);
    },
    remove(ids) {
      const drop = new Set([].concat(ids));
      cart.save(cart.get().filter((i) => !drop.has(i.id)));
    },
    count() {
      return cart.get().length;
    },
    updateBadge() {
      const icon = document.querySelector(".cart-icon");
      if (!icon) return;
      let badge = icon.querySelector(".cart-badge");
      const n = cart.count();
      if (!n) { if (badge) badge.remove(); return; }
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "cart-badge";
        icon.appendChild(badge);
      }
      badge.textContent = n;
    },
  };
  cart.updateBadge();
  window.addEventListener("storage", cart.updateBadge);

  /* ---------- header: mobile menu ---------- */
  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");
  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      menuToggle.classList.toggle("active");
      navMenu.classList.toggle("active");
    });
  }

  /* ---------- header: sign in / sign out ---------- */
  let currentUser = null;

  async function loadUser() {
    try {
      const data = await api("auth.php?action=me");
      currentUser = data.user;
    } catch (e) {
      currentUser = null;
    }
    updateHeader();
    return currentUser;
  }

  function updateHeader() {
    const btn = document.querySelector(".signin-btn");
    const actions = document.querySelector(".header-actions");
    if (!btn || !actions || !currentUser) return;

    const greet = document.createElement("span");
    greet.className = "user-greet";
    greet.textContent = "Hi, " + currentUser.full_name.split(" ")[0];
    actions.insertBefore(greet, btn);

    btn.textContent = "Sign Out";
    btn.onclick = async () => {
      try { await api("auth.php?action=logout", { method: "POST" }); } catch (e) { /* ignore */ }
      window.location.href = "home.html";
    };

    if (currentUser.role === "admin") {
      const list = document.querySelector("#navMenu ul");
      if (list && !list.querySelector('a[href="admin.html"]')) {
        const li = document.createElement("li");
        li.innerHTML = '<a href="admin.html">Admin</a>';
        list.appendChild(li);
      }
    }
  }

  async function requireLogin() {
    const user = await EH.ready;
    if (!user) {
      const page = window.location.pathname.split("/").pop() + window.location.search;
      window.location.href = "login.html?next=" + encodeURIComponent(page);
      return null;
    }
    return user;
  }

  window.EH = {
    PLACEHOLDER, esc, money, formatDate, api, sendJSON,
    productImage, productCard, requireLogin, cart,
    ready: loadUser(),
  };
})();
