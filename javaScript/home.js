/* JavaScript for the Home page: categories + popular items (both from the database) */

const categoryGrid = document.getElementById("categoryGrid");
const productGrid = document.getElementById("productGrid");

async function loadCategories() {
  try {
    const data = await EH.api("categories.php");

    categoryGrid.innerHTML = data.categories
      .map(
        (category) => `
        <a class="category-card" href="product.html?category=${category.category_id}">
          <div class="category-image-box">
            <img src="${EH.esc(category.image_url)}" alt="${EH.esc(category.name)}"
                 onerror="this.onerror=null;this.src=EH.PLACEHOLDER" />
          </div>
          <p class="category-name">${EH.esc(category.name)}</p>
        </a>`
      )
      .join("");
  } catch (err) {
    categoryGrid.innerHTML = `<p class="load-msg">${EH.esc(err.message)}</p>`;
  }
}

async function loadPopularItems() {
  try {
    const data = await EH.api("products.php?featured=1&limit=8");

    productGrid.innerHTML = data.products.length
      ? data.products.map(EH.productCard).join("")
      : `<p class="load-msg">No featured products yet.</p>`;
  } catch (err) {
    productGrid.innerHTML = `<p class="load-msg">${EH.esc(err.message)}</p>`;
  }
}

loadCategories();
loadPopularItems();
