const API = 'http://127.0.0.1:8000/api';
let token = localStorage.getItem('token');
let cart  = JSON.parse(localStorage.getItem('cart') || '[]');
let allProducts = [];
let currentQty = 1;
let currentProduct = null;

loadProducts();
updateCartCount();

function showPage(page) {
  document.getElementById('homePage').style.display    = 'none';
  document.getElementById('cartPage').style.display    = 'none';
  document.getElementById('loginPage').style.display   = 'none';
  document.getElementById('detailPage').style.display  = 'none';
  document.getElementById('registerPage').style.display = 'none';
  document.getElementById('ordersPage').style.display  = 'none';
  document.getElementById(page + 'Page').style.display = 'block';
  if (page === 'cart') renderCart();
  if (page === 'orders') loadOrders();
}

async function loadProducts() {
  const res   = await fetch(`${API}/products/`);
  allProducts = await res.json();
  renderProducts(allProducts);
}

function renderProducts(products) {
  const list = document.getElementById('productList');
  list.innerHTML = products.map(p => `
    <div class="product-card" onclick="showDetail(${p.id})">
      <img src="${p.image ? p.image : 'https://placehold.co/200x180'}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p class="price">₹${p.price}</p>
      <p style="color:#666; font-size:0.85rem">${p.description}</p>
      <button class="btn-primary" onclick="event.stopPropagation(); addToCart(${p.id}, '${p.name}', ${p.price})">
        Add to Cart 🛒
      </button>
    </div>
  `).join('');
}

function showDetail(productId) {
  const p = allProducts.find(p => p.id === productId);
  if (!p) return;
  currentProduct = p;
  currentQty = 1;
  document.getElementById('detailImage').src = p.image || 'https://placehold.co/400x400';
  document.getElementById('detailName').textContent  = p.name;
  document.getElementById('detailPrice').textContent = '₹' + p.price;
  document.getElementById('detailDesc').textContent  = p.description;
  document.getElementById('detailStock').textContent = 'In Stock: ' + p.stock + ' items';
  document.getElementById('qtyDisplay').textContent  = 1;
  document.getElementById('detailCartBtn').onclick = () => {
    addToCart(p.id, p.name, p.price, currentQty);
    showPage('home');
  };
  showPage('detail');
}

function changeQty(change) {
  currentQty = Math.max(1, currentQty + change);
  document.getElementById('qtyDisplay').textContent = currentQty;
}

function addToCart(id, name, price, qty = 1) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id, name, price, qty });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  document.getElementById('cartCount').textContent = count;
}

function renderCart() {
  const cartDiv  = document.getElementById('cartItems');
  const totalDiv = document.getElementById('cartTotal');

  if (cart.length === 0) {
    cartDiv.innerHTML  = '<p>Your cart is empty!</p>';
    totalDiv.innerHTML = '';
    return;
  }

 cartDiv.innerHTML = cart.map(item => `
    <div class="cart-item">
      <span style="flex:1; font-size:0.9rem">${item.name}</span>
      <span style="white-space:nowrap; font-weight:bold; color:#2563eb; margin:0 1rem">₹${parseFloat(item.price).toFixed(0)} x ${item.qty}</span>
      <button onclick="removeFromCart(${item.id})" style="background:#dc2626;color:white;border:none;padding:0.3rem 0.7rem;border-radius:4px;cursor:pointer;white-space:nowrap">
        Remove
      </button>
    </div>
  `).join('');

  const total = cart.reduce((sum, i) => sum + (parseFloat(i.price) * parseInt(i.qty)), 0);
  totalDiv.innerHTML = `<h3 style="margin-top:1rem">Total: ₹${total.toFixed(2)}</h3>`;
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  renderCart();
}

async function login() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  const res  = await fetch(`${API}/auth/login/`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ username, password })
  });
  const data = await res.json();

  if (data.access) {
    token = data.access;
    localStorage.setItem('token', token);
    document.getElementById('loginBtn').style.display    = 'none';
    document.getElementById('registerBtn').style.display = 'none';
    document.getElementById('logoutBtn').style.display   = 'inline';
    document.getElementById('ordersBtn').style.display   = 'inline';
    showPage('home');
    alert('Login successful! 🎉');
  } else {
    document.getElementById('loginError').textContent = 'Invalid username or password!';
  }
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  document.getElementById('loginBtn').style.display    = 'inline';
  document.getElementById('registerBtn').style.display = 'inline';
  document.getElementById('logoutBtn').style.display   = 'none';
  document.getElementById('ordersBtn').style.display   = 'none';
  showPage('home');
}

async function placeOrder() {
  if (!token) {
    alert('Please login first!');
    showPage('login');
    return;
  }
  if (cart.length === 0) {
    alert('Your cart is empty!');
    return;
  }

const total = cart.reduce((sum, i) => sum + (parseFloat(i.price) * parseInt(i.qty)), 0);
console.log("Total:", total, "Cart:", JSON.stringify(cart));
  try {
    const res = await fetch(`${API}/payment/create-order/`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ amount: Math.round(total) })
    });
    const order = await res.json();

    const options = {
      key:         'rzp_test_SygvpratUeYY9k',
      amount:      order.amount,
      currency:    'INR',
      name:        'Easy Buy',
      description: 'Order Payment',
      handler: async function(response) {
        await fetch(`${API}/orders/history/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            items:      JSON.stringify(cart),
            total:      total,
            payment_id: response.razorpay_payment_id,
            status:     'completed'
          })
        });
        alert('Payment Successful! 🎉\nPayment ID: ' + response.razorpay_payment_id);
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        showPage('orders');
      },
      prefill: { name: 'Customer', email: 'customer@example.com' },
      theme:   { color: '#2563eb' }
    };

    const rzp = new Razorpay(options);
    rzp.open();

  } catch(err) {
    alert('Payment failed! Try again.');
    console.error(err);
  }
}

async function loadOrders() {
  if (!token) {
    showPage('login');
    return;
  }

  const res    = await fetch(`${API}/orders/history/`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const orders = await res.json();
  const div    = document.getElementById('ordersList');

  if (orders.length === 0) {
    div.innerHTML = '<p style="color:#666">No orders yet!</p>';
    return;
  }

  div.innerHTML = orders.map(o => `
    <div style="background:white; padding:1.5rem; border-radius:10px; margin-bottom:1rem; box-shadow:0 2px 8px rgba(0,0,0,0.1)">
      <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem">
        <strong>Order #${o.id}</strong>
        <span style="color:#2563eb; font-weight:bold">₹${o.total}</span>
      </div>
      <div style="color:#888; font-size:0.85rem; margin-bottom:0.75rem">
        ${new Date(o.created_at).toLocaleDateString('en-IN', {day:'numeric', month:'long', year:'numeric'})}
      </div>
      ${JSON.parse(o.items || '[]').map(item => `
        <div style="display:flex; justify-content:space-between; padding:0.4rem 0; border-top:1px solid #eee; font-size:0.9rem">
          <span>${item.name}</span>
          <span>₹${item.price} x ${item.qty}</span>
        </div>
      `).join('')}
      <div style="margin-top:0.75rem; color:green; font-size:0.85rem">✅ ${o.status}</div>
    </div>
  `).join('');
}

function searchProducts() {
  const query    = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allProducts.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.description.toLowerCase().includes(query)
  );
  renderProducts(filtered.length > 0 ? filtered : allProducts);
}

async function register() {
  const username  = document.getElementById('regUsername').value;
  const email     = document.getElementById('regEmail').value;
  const password  = document.getElementById('regPassword').value;
  const password2 = document.getElementById('regPassword2').value;

  if (password !== password2) {
    document.getElementById('registerError').textContent = 'Passwords do not match!';
    return;
  }

  const res  = await fetch(`${API}/auth/register/`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ username, email, password, password2 })
  });
  const data = await res.json();

  if (data.message) {
    document.getElementById('registerSuccess').textContent = '✅ ' + data.message;
    document.getElementById('registerError').textContent   = '';
    setTimeout(() => showPage('login'), 1500);
  } else {
    document.getElementById('registerError').textContent = data.error;
  }
}