/* JavaScript for the Products page: category sidebar filter + sort + product grid */

const catList = document.getElementById("catList");
const grid = document.getElementById("productGrid");
const resultCount = document.getElementById("resultCount");
const sortSelect = document.getElementById("sortSelect");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const filterBtn = document.getElementById("filterBtn");
const sidebarClose = document.getElementById("sidebarClose");
const pageTitle = document.getElementById("pageTitle");

const params = new URLSearchParams(window.location.search);
const state = {
  category: params.get("category") || "",
  sort: params.get("sort") || "newest",
};

let categories = [];

/* ----- sliding sidebar (mobile) ----- */
function openSidebar() {
  sidebar.classList.add("open");
  overlay.classList.add("show");
}
function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}
filterBtn.addEventListener("click", openSidebar);
sidebarClose.addEventListener("click", closeSidebar);
overlay.addEventListener("click", closeSidebar);

/* ----- sidebar categories ----- */
function renderCategories() {
  const total = categories.reduce((sum, c) => sum + c.product_count, 0);
  const item = (id, name, count) => `
    <li>
      <button type="button" class="cat-item ${String(id) === String(state.category) ? "active" : ""}" data-id="${id}">
        <span>${EH.esc(name)}</span><span class="cat-count">${count}</span>
      </button>
    </li>`;

  catList.innerHTML =
    item("", "All Products", total) +
    categories.map((c) => item(c.category_id, c.name, c.product_count)).join("");
}

catList.addEventListener("click", (e) => {
  const btn = e.target.closest(".cat-item");
  if (!btn) return;
  state.category = btn.dataset.id;
  syncUrl();
  renderCategories();
  loadProducts();
  closeSidebar();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  syncUrl();
  loadProducts();
});

function syncUrl() {
  const p = new URLSearchParams();
  if (state.category) p.set("category", state.category);
  if (state.sort !== "newest") p.set("sort", state.sort);
  const qs = p.toString();
  history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
}

/* ----- products ----- */
async function loadProducts() {
  grid.innerHTML = `<p class="load-msg">Loading products...</p>`;

  const q = new URLSearchParams({ sort: state.sort });
  if (state.category) q.set("category", state.category);

  const current = categories.find((c) => String(c.category_id) === String(state.category));
  pageTitle.textContent = current ? current.name : "All Products";

  try {
    const data = await EH.api("products.php?" + q.toString());
    resultCount.textContent = `${data.products.length} item${data.products.length === 1 ? "" : "s"} found`;

    grid.innerHTML = data.products.length
      ? data.products.map(EH.productCard).join("")
      : `<p class="load-msg">No products in this category yet.</p>`;
  } catch (err) {
    resultCount.textContent = "";
    grid.innerHTML = `<p class="load-msg">${EH.esc(err.message)}</p>`;
  }
}

async function init() {
  sortSelect.value = state.sort;
  try {
    const data = await EH.api("categories.php");
    categories = data.categories;
    renderCategories();
  } catch (err) {
    catList.innerHTML = `<li class="load-msg">${EH.esc(err.message)}</li>`;
  }
  loadProducts();
}

init();
