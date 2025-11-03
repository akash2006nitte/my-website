// Simple localStorage-backed data layer
(function(){
  const LS = window.localStorage;

  const seedProducts = [
    {id: 'p1', name: 'Wireless Headphones', price: 59.99, stock: 50, img: 'https://images.unsplash.com/photo-1518441902113-c1d61c6d33e2?q=80&w=1200&auto=format&fit=crop', desc: 'High-quality wireless over-ear headphones with noise isolation.'},
    {id: 'p2', name: 'Smart Watch', price: 89.00, stock: 35, img: 'https://images.unsplash.com/photo-1517414204284-0eece9e79640?q=80&w=1200&auto=format&fit=crop', desc: 'Track fitness, heart rate, and notifications with a sleek design.'},
    {id: 'p3', name: 'Gaming Mouse', price: 25.50, stock: 80, img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop', desc: 'Ergonomic RGB gaming mouse with 6 programmable buttons.'},
    {id: 'p4', name: '4K Monitor', price: 279.00, stock: 12, img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop', desc: '27-inch 4K UHD IPS monitor with HDR support.'},
    {id: 'p5', name: 'Mechanical Keyboard', price: 49.99, stock: 40, img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop', desc: 'Compact mechanical keyboard with hot-swappable switches.'}
  ];

  function get(key, fallback){
    const raw = LS.getItem(key);
    if(!raw) return fallback;
    try { return JSON.parse(raw); } catch(e){ return fallback; }
  }
  function set(key, value){ LS.setItem(key, JSON.stringify(value)); }

  // Initialize storage if empty
  if(!get('products')) set('products', seedProducts);
  if(!get('users')) set('users', []);
  if(!get('orders')) set('orders', []);
  if(!get('cart')) set('cart', {}); // keyed by userId -> {productId: qty}
  if(!get('session')) set('session', { user: null, role: null });

  const Data = {
    // Auth
    register({name, email, password}){
      const users = get('users', []);
      if(users.find(u => u.email.toLowerCase() === email.toLowerCase())){
        throw new Error('Email already registered');
      }
      const user = { id: 'u_' + Date.now(), name, email, password };
      users.push(user);
      set('users', users);
      set('session', { user: {id: user.id, name: user.name, email: user.email}, role: 'user' });
      return user;
    },
    login({email, password, role='user'}){
      if(role === 'admin'){
        // Demo admin: admin@shoplite.com / admin123
        if(email === 'admin@shoplite.com' && password === 'admin123'){
          set('session', { user: {id: 'admin', name: 'Administrator', email}, role: 'admin' });
          return { id: 'admin', name: 'Administrator', email };
        }
        throw new Error('Invalid admin credentials');
      }
      const users = get('users', []);
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if(!user) throw new Error('Invalid email or password');
      set('session', { user: {id: user.id, name: user.name, email: user.email}, role: 'user' });
      return user;
    },
    logout(){ set('session', { user: null, role: null }); },
    session(){ return get('session', { user: null, role: null }); },

    // Products
    listProducts(){ return get('products', []); },
    findProduct(id){ return this.listProducts().find(p => p.id === id); },
    addProduct({name, price, stock, img, desc}){
      const products = this.listProducts();
      const id = 'p' + (products.length ? Math.max(...products.map(p => parseInt(p.id.replace('p','')))) + 1 : 1);
      const product = { id, name, price: parseFloat(price), stock: parseInt(stock||0), img, desc };
      products.push(product);
      set('products', products);
      return product;
    },

    // Cart
    getUserCart(userId){
      const all = get('cart', {});
      return all[userId] || {};
    },
    setUserCart(userId, cart){
      const all = get('cart', {});
      all[userId] = cart; set('cart', all);
    },
    addToCart(userId, productId, qty=1){
      const cart = this.getUserCart(userId);
      cart[productId] = (cart[productId] || 0) + qty;
      this.setUserCart(userId, cart);
    },
    updateCartQty(userId, productId, qty){
      const cart = this.getUserCart(userId);
      if(qty <= 0){ delete cart[productId]; }
      else { cart[productId] = qty; }
      this.setUserCart(userId, cart);
    },
    clearCart(userId){ this.setUserCart(userId, {}); },

    // Orders
    listOrders(){ return get('orders', []); },
    listOrdersByUser(userId){ return this.listOrders().filter(o => o.userId === userId); },
    placeOrder({userId, items, address, payment='COD'}){
      const order = {
        id: 'o_' + Date.now(),
        userId,
        items, // [{productId, qty, price}]
        address,
        payment,
        status: 'Placed',
        createdAt: new Date().toISOString()
      };
      const orders = this.listOrders();
      orders.push(order);
      set('orders', orders);
      return order;
    },

    // Admin helpers
    listCustomers(){ return get('users', []); },
    updateOrderStatus(orderId, status){
      const orders = this.listOrders();
      const idx = orders.findIndex(o => o.id === orderId);
      if(idx >= 0){ orders[idx].status = status; set('orders', orders); return orders[idx]; }
      throw new Error('Order not found');
    }
  };

  window.Data = Data;
})();

