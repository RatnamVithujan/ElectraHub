/* JavaScript for the Admin panel: categories, products (with image upload) and reservations */

const tabBtns = document.querySelectorAll(".admin-tab");
const panels = document.querySelectorAll(".admin-panel");

let categories = [];
let products = [];

function toast(el, text, ok) {
  el.className = "msg " + (ok ? "success" : "error");
  el.textContent = text;
}

/* ---------- tabs ---------- */
tabBtns.forEach((b) =>
  b.addEventListener("click", () => {
    tabBtns.forEach((x) => x.classList.toggle("active", x === b));
    panels.forEach((p) => (p.hidden = p.id !== "panel-" + b.dataset.panel));
    if (b.dataset.panel === "reservations") loadReservations();
  })
);

/* ---------- image preview helper ---------- */
function bindPreview(input, img) {
  input.addEventListener("change", () => {
    const f = input.files[0];
    if (f) { img.src = URL.createObjectURL(f); img.hidden = false; }
  });
}

/* =====================  CATEGORIES  ===================== */
const catForm = document.getElementById("catForm");
const catMsg = document.getElementById("catMsg");
const catTable = document.getElementById("catTable");
const catImage = document.getElementById("catImage");
const catPreview = document.getElementById("catPreview");
const catImageLabel = document.getElementById("catImageLabel");
bindPreview(catImage, catPreview);

function resetCatForm() {
  catForm.reset();
  catForm.category_id.value = "";
  catPreview.hidden = true;
  catImage.required = true;
  catImageLabel.textContent = "Category image *";
  document.getElementById("catFormTitle").textContent = "Add Category";
  document.getElementById("catSubmit").textContent = "Add Category";
  document.getElementById("catCancel").hidden = true;
}

async function loadCategories() {
  const data = await EH.api("categories.php");
  categories = data.categories;

  catTable.innerHTML = categories.length
    ? categories.map((c) => `
        <tr>
          <td><img class="thumb" src="${EH.esc(c.image_url)}" alt="" onerror="this.onerror=null;this.src=EH.PLACEHOLDER" /></td>
          <td>${EH.esc(c.name)}</td>
          <td>${c.product_count}</td>
          <td class="row-actions">
            <button type="button" class="btn-sm btn-edit" data-act="edit" data-id="${c.category_id}">Edit</button>
            <button type="button" class="btn-sm btn-del" data-act="delete" data-id="${c.category_id}">Delete</button>
          </td>
        </tr>`).join("")
    : `<tr><td colspan="4" class="load-msg">No categories yet.</td></tr>`;

  // keep the product form's category dropdown in sync
  const sel = document.getElementById("prodCategory");
  const keep = sel.value;
  sel.innerHTML = `<option value="">Select category</option>` +
    categories.map((c) => `<option value="${c.category_id}">${EH.esc(c.name)}</option>`).join("");
  sel.value = keep;
}

catForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editing = !!catForm.category_id.value;
  const fd = new FormData(catForm);
  fd.append("action", editing ? "update" : "add");
  try {
    await EH.api("admin_categories.php", { method: "POST", body: fd });
    toast(catMsg, editing ? "Category updated." : "Category added.", true);
    resetCatForm();
    await loadCategories();
    await loadProducts();
  } catch (err) {
    toast(catMsg, err.message, false);
  }
});

catTable.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const c = categories.find((x) => x.category_id === Number(btn.dataset.id));

  if (btn.dataset.act === "edit") {
    catForm.category_id.value = c.category_id;
    catForm.name.value = c.name;
    catPreview.src = c.image_url;
    catPreview.hidden = false;
    catImage.required = false;
    catImage.value = "";
    catImageLabel.textContent = "Replace image (optional)";
    document.getElementById("catFormTitle").textContent = "Edit Category";
    document.getElementById("catSubmit").textContent = "Save Changes";
    document.getElementById("catCancel").hidden = false;
    catMsg.textContent = "";
    catForm.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (btn.dataset.act === "delete") {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    const fd = new FormData();
    fd.append("action", "delete");
    fd.append("category_id", c.category_id);
    try {
      await EH.api("admin_categories.php", { method: "POST", body: fd });
      toast(catMsg, "Category deleted.", true);
      await loadCategories();
    } catch (err) {
      toast(catMsg, err.message, false);
    }
  }
});
document.getElementById("catCancel").addEventListener("click", () => { resetCatForm(); catMsg.textContent = ""; });

/* =====================  PRODUCTS  ===================== */
const prodForm = document.getElementById("prodForm");
const prodMsg = document.getElementById("prodMsg");
const prodTable = document.getElementById("prodTable");
const prodImage = document.getElementById("prodImage");
const prodPreview = document.getElementById("prodPreview");
const prodImageLabel = document.getElementById("prodImageLabel");
bindPreview(prodImage, prodPreview);

function resetProdForm() {
  prodForm.reset();
  prodForm.product_id.value = "";
  prodPreview.hidden = true;
  prodImage.required = true;
  prodImageLabel.textContent = "Product image *";
  document.getElementById("prodFormTitle").textContent = "Add Product";
  document.getElementById("prodSubmit").textContent = "Add Product";
  document.getElementById("prodCancel").hidden = true;
}

async function loadProducts() {
  const data = await EH.api("products.php?sort=newest");
  products = data.products;

  prodTable.innerHTML = products.length
    ? products.map((p) => `
        <tr>
          <td><img class="thumb" src="${EH.esc(EH.productImage(p))}" alt="" onerror="this.onerror=null;this.src=EH.PLACEHOLDER" /></td>
          <td>${EH.esc(p.name)}<br /><small>${EH.esc(p.brand || "")}</small></td>
          <td>${EH.esc(p.category_name)}</td>
          <td>${EH.money(p.price)}${p.old_price ? `<br /><small class="strike">${EH.money(p.old_price)}</small>` : ""}</td>
          <td>${p.stock} <small>(${p.available} free)</small></td>
          <td>${p.is_featured ? "Yes" : "-"}</td>
          <td class="row-actions">
            <button type="button" class="btn-sm btn-edit" data-act="edit" data-id="${p.product_id}">Edit</button>
            <button type="button" class="btn-sm btn-del" data-act="delete" data-id="${p.product_id}">Delete</button>
          </td>
        </tr>`).join("")
    : `<tr><td colspan="7" class="load-msg">No products yet.</td></tr>`;
}

prodForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editing = !!prodForm.product_id.value;
  const fd = new FormData(prodForm);
  fd.set("is_featured", prodForm.is_featured.checked ? "1" : "");
  fd.append("action", editing ? "update" : "add");
  try {
    await EH.api("admin_products.php", { method: "POST", body: fd });
    toast(prodMsg, editing ? "Product updated." : "Product added.", true);
    resetProdForm();
    await loadProducts();
    await loadCategories();
  } catch (err) {
    toast(prodMsg, err.message, false);
  }
});

prodTable.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const p = products.find((x) => x.product_id === Number(btn.dataset.id));

  if (btn.dataset.act === "edit") {
    prodForm.product_id.value = p.product_id;
    prodForm.name.value = p.name;
    prodForm.brand.value = p.brand || "";
    prodForm.category_id.value = p.category_id;
    prodForm.price.value = p.price;
    prodForm.old_price.value = p.old_price ?? "";
    prodForm.stock.value = p.stock;
    prodForm.description.value = p.description || "";
    prodForm.is_featured.checked = !!p.is_featured;
    prodPreview.src = EH.productImage(p);
    prodPreview.hidden = false;
    prodImage.required = false;
    prodImage.value = "";
    prodImageLabel.textContent = "Replace image (optional)";
    document.getElementById("prodFormTitle").textContent = "Edit Product";
    document.getElementById("prodSubmit").textContent = "Save Changes";
    document.getElementById("prodCancel").hidden = false;
    prodMsg.textContent = "";
    prodForm.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (btn.dataset.act === "delete") {
    if (!confirm(`Delete "${p.name}"? Any reservations for it will be removed too.`)) return;
    const fd = new FormData();
    fd.append("action", "delete");
    fd.append("product_id", p.product_id);
    try {
      await EH.api("admin_products.php", { method: "POST", body: fd });
      toast(prodMsg, "Product deleted.", true);
      await loadProducts();
      await loadCategories();
    } catch (err) {
      toast(prodMsg, err.message, false);
    }
  }
});
document.getElementById("prodCancel").addEventListener("click", () => { resetProdForm(); prodMsg.textContent = ""; });

/* =====================  RESERVATIONS (view only)  ===================== */
async function loadReservations() {
  const table = document.getElementById("resTable");
  try {
    const data = await EH.api("admin_reservations.php");
    table.innerHTML = data.reservations.length
      ? data.reservations.map((r) => `
          <tr>
            <td><span class="ref">${EH.esc(r.ref_no)}</span></td>
            <td>${EH.esc(r.customer)}<br /><small>${EH.esc(r.phone)} | ${EH.esc(r.email)}</small></td>
            <td>${r.items.map((i) => EH.esc(i)).join("<br />")}${r.note ? `<br /><small>Note: ${EH.esc(r.note)}</small>` : ""}</td>
            <td>${EH.esc(EH.formatDate(r.expires_at))}</td>
            <td><span class="status ${r.is_active ? "active" : "expired"}">${r.is_active ? "Active" : "Expired"}</span></td>
          </tr>`).join("")
      : `<tr><td colspan="5" class="load-msg">No reservations yet.</td></tr>`;
  } catch (err) {
    table.innerHTML = `<tr><td colspan="5" class="load-msg">${EH.esc(err.message)}</td></tr>`;
  }
}

/* ---------- start ---------- */
(async function init() {
  const user = await EH.ready;
  if (!user || user.role !== "admin") {
    window.location.href = "login.html?next=admin.html";
    return;
  }
  document.getElementById("adminBody").hidden = false;
  try {
    await loadCategories();
    await loadProducts();
  } catch (err) {
    toast(catMsg, err.message, false);
  }
})();
