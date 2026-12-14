/* JavaScript for the Product Details page + reserve action */

const detailBox = document.getElementById("detailBox");
const relatedGrid = document.getElementById("relatedGrid");
const relatedSection = document.getElementById("relatedSection");
const crumb = document.getElementById("crumb");

const productId = new URLSearchParams(window.location.search).get("id");

function renderProduct(p) {
  document.title = "ElectraHub-" + p.name;
  crumb.innerHTML = `
    <a href="home.html">Home</a> / <a href="product.html">Products</a> /
    <a href="product.html?category=${p.category_id}">${EH.esc(p.category_name)}</a> /
    <span>${EH.esc(p.name)}</span>`;

  const hasDeal = p.old_price && p.old_price > p.price;
  const off = hasDeal ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const inStock = p.available > 0;
  const maxQty = Math.min(p.available, 10);

  detailBox.innerHTML = `
    <div class="detail-image">
      ${off ? `<span class="badge badge-deal">-${off}%</span>` : ""}
      <img src="${EH.esc(EH.productImage(p))}" alt="${EH.esc(p.name)}"
           onerror="this.onerror=null;this.src=EH.PLACEHOLDER" />
    </div>

    <div class="detail-info">
      <span class="product-cat">${EH.esc(p.category_name)}</span>
      <h1>${EH.esc(p.name)}</h1>
      ${p.brand ? `<p class="detail-brand">Brand: <strong>${EH.esc(p.brand)}</strong></p>` : ""}

      <div class="detail-price">
        <span class="price-now">${EH.money(p.price)}</span>
        ${hasDeal ? `<span class="price-old">${EH.money(p.old_price)}</span><span class="save-tag">You save ${EH.money(p.old_price - p.price)}</span>` : ""}
      </div>

      <p class="stock-line ${inStock ? "in" : "out"}">
        ${inStock ? `Available to reserve: ${p.available} unit${p.available === 1 ? "" : "s"}` : "Fully reserved right now"}
      </p>

      <div class="detail-desc">
        <h3>Description</h3>
        <p>${EH.esc(p.description || "No description available for this product.")}</p>
      </div>

      <div class="reserve-box">
        <h3>Add to cart</h3>
        <p class="reserve-hint">Add items to your cart, then pick what to reserve. We hold reservations for 2 days.</p>

        <div class="reserve-row">
          <label for="qty">Quantity</label>
          <div class="qty">
            <button type="button" id="qtyMinus" aria-label="Decrease">&minus;</button>
            <input type="number" id="qty" value="1" min="1" max="${maxQty || 1}" ${inStock ? "" : "disabled"} />
            <button type="button" id="qtyPlus" aria-label="Increase">+</button>
          </div>
        </div>

        <button type="button" class="btn btn-cart" id="cartBtn" ${inStock ? "" : "disabled"}>
          ${inStock ? "Add to Cart" : "Currently unavailable"}
        </button>
        <div id="reserveMsg" class="msg" role="status"></div>
      </div>
    </div>`;

  if (inStock) wireReserve(p, maxQty);
}

function wireReserve(p, maxQty) {
  const qty = document.getElementById("qty");
  const msg = document.getElementById("reserveMsg");

  const clamp = () => {
    const v = parseInt(qty.value, 10) || 1;
    qty.value = Math.max(1, Math.min(maxQty, v));
  };
  document.getElementById("qtyMinus").onclick = () => { qty.value = (parseInt(qty.value, 10) || 1) - 1; clamp(); };
  document.getElementById("qtyPlus").onclick = () => { qty.value = (parseInt(qty.value, 10) || 1) + 1; clamp(); };
  qty.addEventListener("change", clamp);

  document.getElementById("cartBtn").onclick = () => {
    clamp();
    EH.cart.add(p.product_id, parseInt(qty.value, 10), maxQty);
    msg.className = "msg success";
    msg.innerHTML = `Added to your cart. <a href="cart.html">View cart</a> or keep shopping.`;
  };
}

async function loadRelated(p) {
  try {
    const data = await EH.api(`products.php?category=${p.category_id}&exclude=${p.product_id}&limit=4`);
    if (!data.products.length) return;
    relatedGrid.innerHTML = data.products.map(EH.productCard).join("");
    relatedSection.hidden = false;
  } catch (e) { /* related items are optional */ }
}

async function init() {
  if (!productId) {
    detailBox.innerHTML = `<p class="load-msg">No product selected. <a href="product.html">Browse products</a></p>`;
    return;
  }
  try {
    const data = await EH.api("products.php?id=" + encodeURIComponent(productId));
    renderProduct(data.product);
    loadRelated(data.product);
  } catch (err) {
    detailBox.innerHTML = `<p class="load-msg">${EH.esc(err.message)} <a href="product.html">Browse products</a></p>`;
  }
}

init();
