/* JavaScript for the Deals page: products that have an old (higher) price */

const dealGrid = document.getElementById("productGrid");
const dealCount = document.getElementById("resultCount");
const dealSort = document.getElementById("sortSelect");

async function loadDeals() {
  dealGrid.innerHTML = `<p class="load-msg">Loading deals...</p>`;
  try {
    const data = await EH.api("products.php?deals=1&sort=" + encodeURIComponent(dealSort.value));
    dealCount.textContent = `${data.products.length} deal${data.products.length === 1 ? "" : "s"} available`;

    dealGrid.innerHTML = data.products.length
      ? data.products.map(EH.productCard).join("")
      : `<p class="load-msg">No deals right now. Please check back soon.</p>`;
  } catch (err) {
    dealGrid.innerHTML = `<p class="load-msg">${EH.esc(err.message)}</p>`;
  }
}

dealSort.addEventListener("change", loadDeals);
loadDeals();
