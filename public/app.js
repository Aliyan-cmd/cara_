const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem('cara_cart') || '[]'),
  category: 'All',
  query: '',
};

const productGrid = document.getElementById('productGrid');
const statusBanner = document.getElementById('statusBanner');
const searchInput = document.getElementById('searchInput');
const categoryFilters = document.getElementById('categoryFilters');
const cartDrawer = document.getElementById('cartDrawer');
const backdrop = document.getElementById('backdrop');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const cartTotalEl = document.getElementById('cartTotal');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutMsg = document.getElementById('checkoutMsg');

function saveCart() {
  localStorage.setItem('cara_cart', JSON.stringify(state.cart));
}

function showBanner(message) {
  statusBanner.textContent = message;
  statusBanner.classList.remove('hidden');
}

function hideBanner() {
  statusBanner.classList.add('hidden');
}

async function fetchProducts() {
  hideBanner();
  const params = new URLSearchParams();
  if (state.category !== 'All') params.set('category', state.category);
  if (state.query.trim()) params.set('q', state.query.trim());

  try {
    const res = await fetch(`/api/products?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load products');
    state.products = await res.json();
    renderProducts();
  } catch (err) {
    productGrid.innerHTML = '';
    showBanner('Could not load products. Make sure the server and MySQL database are running.');
  }
}

function renderProducts() {
  if (state.products.length === 0) {
    productGrid.innerHTML = '<p>No products found.</p>';
    return;
  }

  productGrid.innerHTML = state.products
    .map(
      (p) => `
      <article class="card">
        <img src="${p.image_url}" alt="${p.name}" loading="lazy" />
        <div class="card-body">
          <div class="card-meta">
            <span>${p.category}</span>
            <span>${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</span>
          </div>
          <h3 class="card-title">${p.name}</h3>
          <p class="card-desc">${p.description}</p>
          <div class="card-footer">
            <span class="price">$${Number(p.price).toFixed(2)}</span>
            <button
              class="primary-btn"
              type="button"
              data-add="${p.id}"
              ${p.stock <= 0 ? 'disabled' : ''}
            >
              Add to Cart
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

function addToCart(productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) return;

  const existing = state.cart.find((item) => item.productId === productId);
  if (existing) {
    if (existing.quantity < product.stock) {
      existing.quantity += 1;
    }
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: 1,
    });
  }

  saveCart();
  renderCart();
}

function updateQty(productId, delta) {
  const idx = state.cart.findIndex((item) => item.productId === productId);
  if (idx === -1) return;

  state.cart[idx].quantity += delta;
  if (state.cart[idx].quantity <= 0) {
    state.cart.splice(idx, 1);
  }
  saveCart();
  renderCart();
}

function renderCart() {
  const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartCountEl.textContent = totalCount;
  cartTotalEl.textContent = `$${totalPrice.toFixed(2)}`;

  if (state.cart.length === 0) {
    cartItemsEl.innerHTML = '<p style="color:#71717a;">Your cart is empty.</p>';
    return;
  }

  cartItemsEl.innerHTML = state.cart
    .map(
      (item) => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div><strong>${item.name}</strong></div>
          <small>$${item.price.toFixed(2)} each</small>
        </div>
        <div class="qty-controls">
          <button type="button" data-qty="${item.productId}" data-delta="-1">-</button>
          <span>${item.quantity}</span>
          <button type="button" data-qty="${item.productId}" data-delta="1">+</button>
        </div>
      </div>
    `
    )
    .join('');
}

function openCart() {
  cartDrawer.classList.add('open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  backdrop.classList.remove('hidden');
}

function closeCart() {
  cartDrawer.classList.remove('open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  backdrop.classList.add('hidden');
}

productGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (btn) {
    addToCart(Number(btn.dataset.add));
  }
});

cartItemsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-qty]');
  if (btn) {
    updateQty(Number(btn.dataset.qty), Number(btn.dataset.delta));
  }
});

categoryFilters.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-category]');
  if (!chip) return;
  document.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
  chip.classList.add('active');
  state.category = chip.dataset.category;
  fetchProducts();
});

let searchTimer;
searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = e.target.value;
    fetchProducts();
  }, 200);
});

document.getElementById('openCartBtn').addEventListener('click', openCart);
document.getElementById('closeCartBtn').addEventListener('click', closeCart);
backdrop.addEventListener('click', closeCart);

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  checkoutMsg.textContent = '';

  if (state.cart.length === 0) {
    checkoutMsg.style.color = '#dc2626';
    checkoutMsg.textContent = 'Add at least one item to your cart first.';
    return;
  }

  const payload = {
    customerName: document.getElementById('customerName').value,
    customerEmail: document.getElementById('customerEmail').value,
    shippingAddress: document.getElementById('shippingAddress').value,
    items: state.cart.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order failed');

    state.cart = [];
    saveCart();
    renderCart();
    checkoutForm.reset();
    checkoutMsg.style.color = '#16a34a';
    checkoutMsg.textContent = `Order #${data.orderId} placed! Total: $${Number(data.totalAmount).toFixed(2)}`;
    fetchProducts();
  } catch (err) {
    checkoutMsg.style.color = '#dc2626';
    checkoutMsg.textContent = err.message;
  }
});

renderCart();
fetchProducts();
