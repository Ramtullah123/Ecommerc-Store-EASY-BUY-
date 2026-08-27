const API = 'http://127.0.0.1:8000/api';
let token = localStorage.getItem('token');
let cart  = JSON.parse(localStorage.getItem('cart') || '[]');

loadProducts();
updateCartCount();

let currentQty = 1;
let currentProduct = null;

function showPage(page) {
  document.getElementById('homePage').style.display  = 'none';
  document.getElementById('cartPage').style.display  = 'none';
  document.getElementById('loginPage').style.display = 'none';
  document.getElementById(page + 'Page').style.display = 'block';
  if (page === 'cart') renderCart();
}

async function loadProducts() {
  const res      = await fetch(`${API}/products/`);
  const products = await res.json();
  const list     = document.getElementById('productList');

list.innerHTML = allProducts.map(p => `
    <div class="product-card" onclick="showDetail(${p.id})" style="cursor:pointer">
      <img src="${p.image ? p.image : 'https://placehold.co/200x180'}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p class="price">₹${p.price}</p>
      <p style="color:#666; font-size:0.85rem">${p.description}</p>
      <button class="btn-primary" onclick="addToCart(${p.id}, '${p.name}', ${p.price})">
        Add to Cart 🛒
      </button>
    </div>
  `).join('');
}

function addToCart(id, name, price) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, qty: 1 });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  alert(`${name} added to cart! 🛒`);
}

function updateCartCount() {
  const total = cart.reduce((sum, i) => sum + i.qty, 0);
  document.getElementById('cartCount').textContent = total;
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
      <span>${item.name}</span>
      <span>₹${item.price} x ${item.qty}</span>
      <button onclick="removeFromCart(${item.id})" style="background:#dc2626;color:white;border:none;padding:0.3rem 0.7rem;border-radius:4px;cursor:pointer">
        Remove
      </button>
    </div>
  `).join('');

  const total = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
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
    document.getElementById('loginBtn').style.display  = 'none';
    document.getElementById('logoutBtn').style.display = 'inline';
    showPage('home');
    alert('Login successful!');
  } else {
    document.getElementById('loginError').textContent = 'Invalid username or password!';
  }
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  document.getElementById('loginBtn').style.display  = 'inline';
  document.getElementById('logoutBtn').style.display = 'none';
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

  const total = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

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
      key:         rzp_test_SygrG4lzm0V50U,

      amount:      order.amount,
      currency:    'INR',
      name:        'Easy Buy',
      description: 'Order Payment',
      order_id:    order.id,
      handler: function(response) {
        alert('Payment Successful! 🎉\nPayment ID: ' + response.razorpay_payment_id);
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        showPage('home');
      },
      prefill: {
        name:  'Customer',
        email: 'customer@example.com'
      },
      theme: { color: '#2563eb' }
    };

    const rzp = new Razorpay(options);
    rzp.open();

  } catch(err) {
    alert('Payment failed! Try again.');
    console.error(err);
  }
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
  document.getElementById('detailStock').textContent = `In Stock: ${p.stock} items`;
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