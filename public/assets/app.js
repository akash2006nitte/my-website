// UI helpers and page controllers
(function(){
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function fmtPrice(n){ return '$' + Number(n).toFixed(2); }

  function requireRole(role){
    const s = Data.session();
    if(s.role !== role){
      if(role === 'admin') window.location.href = 'admin-login.html';
      else window.location.href = 'login.html';
    }
    return s.user;
  }

  function updateNav(){
    const s = Data.session();
    const loggedIn = !!s.user && s.role === 'user';
    const lLogin = $('#nav-login');
    const lRegister = $('#nav-register');
    const lOrders = $('#nav-orders');
    const lLogout = $('#nav-logout');
    if(!lLogin) return;
    if(loggedIn){
      lLogin.classList.add('hidden');
      lRegister.classList.add('hidden');
      lOrders.classList.remove('hidden');
      lLogout.classList.remove('hidden');
    } else {
      lLogin.classList.remove('hidden');
      lRegister.classList.remove('hidden');
      lOrders.classList.add('hidden');
      lLogout.classList.add('hidden');
    }
  }

  function updateCartCount(){
    const el = $('#nav-cart-count'); if(!el) return;
    const s = Data.session();
    if(!s.user){ el.textContent = '0'; return; }
    const cart = Data.getUserCart(s.user.id);
    const count = Object.values(cart).reduce((a,b)=>a+b,0);
    el.textContent = String(count);
  }

  // Page controllers
  const Controllers = {
    register(){
      updateNav(); updateCartCount();
      const form = $('#register-form');
      form.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(form);
        try{
          Data.register({
            name: fd.get('name').trim(),
            email: fd.get('email').trim(),
            password: fd.get('password')
          });
          window.location.href = 'dashboard.html';
        }catch(err){ alert(err.message); }
      });
    },
    login(){
      updateNav(); updateCartCount();
      const form = $('#login-form');
      form.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(form);
        try{
          Data.login({ email: fd.get('email').trim(), password: fd.get('password'), role: 'user' });
          window.location.href = 'dashboard.html';
        }catch(err){ alert(err.message); }
      });
    },
    dashboard(){
      updateNav(); updateCartCount();
      const s = Data.session();
      const list = $('#product-list');
      const products = Data.listProducts();
      list.innerHTML = '';
      products.forEach(p => {
        const card = document.createElement('div');
        card.className = 'card product-card';
        card.innerHTML = `
          <img src="${p.img}" alt="${p.name}">
          <h3>${p.name}</h3>
          <p class="price">${fmtPrice(p.price)}</p>
          <p>${p.desc}</p>
          <div class="actions">
            <a class="btn" href="product.html?id=${p.id}">View</a>
            <button class="btn primary add" data-id="${p.id}">Add to Cart</button>
          </div>
        `;
        list.appendChild(card);
      });
      list.addEventListener('click', (e)=>{
        const btn = e.target.closest('button.add');
        if(!btn) return;
        const pid = btn.dataset.id;
        const sess = Data.session();
        if(!sess.user){ window.location.href = 'login.html'; return; }
        Data.addToCart(sess.user.id, pid, 1);
        updateCartCount();
        btn.textContent = 'Added';
        setTimeout(()=>btn.textContent = 'Add to Cart', 1000);
      });
    },
    product(){
      updateNav(); updateCartCount();
      const params = new URLSearchParams(location.search);
      const id = params.get('id');
      const p = Data.findProduct(id);
      if(!p){ $('#content').innerHTML = '<p class="empty">Product not found.</p>'; return; }
      $('#content').innerHTML = `
        <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 1.5rem;">
          <img src="${p.img}" alt="${p.name}" style="width:100%; border-radius:.75rem;">
          <div>
            <h1>${p.name}</h1>
            <p class="price" style="font-size:1.4rem;">${fmtPrice(p.price)}</p>
            <p>${p.desc}</p>
            <div class="field">
              <label>Quantity</label>
              <input type="number" id="qty" min="1" value="1" style="max-width:140px;">
            </div>
            <button class="btn primary" id="add">Add to Cart</button>
          </div>
        </div>`;
      $('#add').addEventListener('click', ()=>{
        const sess = Data.session();
        if(!sess.user){ window.location.href = 'login.html'; return; }
        const qty = parseInt($('#qty').value || '1');
        Data.addToCart(sess.user.id, p.id, qty);
        updateCartCount();
        alert('Added to cart');
      });
    },
    cart(){
      updateNav(); updateCartCount();
      const user = requireRole('user');
      const tbody = $('#cart-tbody');
      const cart = Data.getUserCart(user.id);
      const products = Data.listProducts();
      let total = 0;
      tbody.innerHTML = '';
      Object.entries(cart).forEach(([pid, qty])=>{
        const prod = products.find(pp=>pp.id===pid);
        if(!prod) return;
        const line = qty * prod.price; total += line;
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><a href="product.html?id=${prod.id}">${prod.name}</a></td>
          <td>${fmtPrice(prod.price)}</td>
          <td><input type="number" min="0" value="${qty}" data-id="${prod.id}" class="qty-input" style="max-width:80px;"></td>
          <td>${fmtPrice(line)}</td>
        `;
        tbody.appendChild(tr);
      });
      $('#cart-total').textContent = fmtPrice(total);
      tbody.addEventListener('change', (e)=>{
        const input = e.target.closest('.qty-input');
        if(!input) return;
        const pid = input.dataset.id; const qty = parseInt(input.value||'0');
        Data.updateCartQty(user.id, pid, qty);
        window.location.reload();
      });
      $('#checkout').addEventListener('click', ()=>{
        if(Object.keys(Data.getUserCart(user.id)).length === 0){ alert('Cart is empty'); return; }
        window.location.href = 'checkout.html';
      });
    },
    checkout(){
      updateNav(); updateCartCount();
      const user = requireRole('user');
      const form = $('#checkout-form');
      form.addEventListener('submit', (e)=>{
        e.preventDefault();
        const fd = new FormData(form);
        const address = {
          name: fd.get('name'),
          phone: fd.get('phone'),
          line1: fd.get('line1'),
          city: fd.get('city'),
          zip: fd.get('zip')
        };
        const cart = Data.getUserCart(user.id);
        const items = Object.entries(cart).map(([pid, qty])=>{
          const p = Data.findProduct(pid); return { productId: pid, qty, price: p.price };
        });
        const order = Data.placeOrder({ userId: user.id, items, address, payment: 'Cash on Delivery' });
        Data.clearCart(user.id);
        updateCartCount();
        sessionStorage.setItem('lastOrder', order.id);
        window.location.href = 'notification.html';
      });
    },
    orders(){
      updateNav(); updateCartCount();
      const user = requireRole('user');
      const tbody = $('#orders-tbody');
      const orders = Data.listOrdersByUser(user.id);
      if(orders.length === 0){
        $('#orders-empty').classList.remove('hidden');
        return;
      }
      orders.sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
      orders.forEach(o=>{
        const total = o.items.reduce((s,i)=> s + i.qty * i.price, 0);
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${o.id}</td>
          <td>${new Date(o.createdAt).toLocaleString()}</td>
          <td>${fmtPrice(total)}</td>
          <td><span class="badge ${o.status==='Placed'?'success':''}">${o.status}</span></td>
        `;
        tbody.appendChild(tr);
      });
    },
    notification(){
      updateNav(); updateCartCount();
      const id = sessionStorage.getItem('lastOrder');
      if(!id){ window.location.href = 'orders.html'; return; }
      $('#order-id').textContent = id;
    },

    // Admin
    adminLogin(){
      const form = $('#admin-login-form');
      form.addEventListener('submit', (e)=>{
        e.preventDefault();
        const fd = new FormData(form);
        try{
          Data.login({ email: fd.get('email').trim(), password: fd.get('password'), role: 'admin' });
          window.location.href = 'admin-dashboard.html';
        }catch(err){ alert(err.message); }
      });
    },
    adminGuard(){ requireRole('admin'); },
    adminDashboard(){
      const admin = requireRole('admin');
      const prodList = $('#admin-products');
      const products = Data.listProducts();
      products.forEach(p=>{
        const li = document.createElement('li');
        li.innerHTML = `<strong>${p.name}</strong> — ${fmtPrice(p.price)} (${p.stock} in stock)`;
        prodList.appendChild(li);
      });
      const mOrders = Data.listOrders();
      $('#stats-products').textContent = String(products.length);
      $('#stats-orders').textContent = String(mOrders.length);
      $('#stats-customers').textContent = String(Data.listCustomers().length);
    },
    adminAddProduct(){
      requireRole('admin');
      const form = $('#add-product-form');
      form.addEventListener('submit', (e)=>{
        e.preventDefault();
        const fd = new FormData(form);
        try{
          const product = Data.addProduct({
            name: fd.get('name'),
            price: fd.get('price'),
            stock: fd.get('stock'),
            img: fd.get('img'),
            desc: fd.get('desc')
          });
          alert('Product added: ' + product.name);
          form.reset();
        }catch(err){ alert(err.message); }
      });
    },
    adminOrders(){
      requireRole('admin');
      const tbody = $('#admin-orders-tbody');
      const orders = Data.listOrders();
      orders.sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
      orders.forEach(o=>{
        const total = o.items.reduce((s,i)=> s + i.qty * i.price, 0);
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${o.id}</td>
          <td>${o.userId}</td>
          <td>${new Date(o.createdAt).toLocaleString()}</td>
          <td>${fmtPrice(total)}</td>
          <td>
            <select data-id="${o.id}">
              ${['Placed','Processing','Shipped','Delivered','Cancelled'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </td>
        `;
        tbody.appendChild(tr);
      });
      tbody.addEventListener('change', (e)=>{
        const sel = e.target.closest('select'); if(!sel) return;
        Data.updateOrderStatus(sel.dataset.id, sel.value);
        alert('Status updated');
      });
    },
    adminCustomers(){
      requireRole('admin');
      const tbody = $('#admin-customers-tbody');
      const users = Data.listCustomers();
      users.forEach(u=>{
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${u.id}</td><td>${u.name}</td><td>${u.email}</td>`;
        tbody.appendChild(tr);
      });
    }
  };

  window.App = { Controllers, updateNav, updateCartCount };
})();

