/* ============================================================
   هدية — طبقة البيانات (Supabase)
   كل الصفحات بتستخدم الملف ده: المنتجات، الحسابات، السلة، الطلبات
   ============================================================ */
const HAD_CFG = {
  url: 'https://tjphvmeoqbbxmwlgqxzr.supabase.co',
  key: 'sb_publishable_918gXScUTPWM1NaQKl4Tnw_0beZqP5T'
};

const HAD = (function () {
  const client = window.supabase.createClient(HAD_CFG.url, HAD_CFG.key);
  const LS_CART = 'hadiya-cart';
  const LS_OLD_SESS = 'hadiya-user';
  const LS_OLD_USERS = 'hadiya-users';

  let _user = null, _profile = null, _ready = null;

  /* لينك دعوة عجلة الحظ: بنحفظه أول ما يفتح أي صفحة بلينك فيه inv */
  try {
    const _inv = new URLSearchParams(location.search).get('inv');
    if (_inv && /^[A-Za-z0-9]{4,10}$/.test(_inv)) localStorage.setItem('wheel-ref', _inv.toUpperCase());
  } catch (e) {}

  const clean = p => String(p || '').replace(/\D/g, '');
  const isPhone = p => /^01\d{9}$/.test(clean(p));
  const phoneEmail = p => clean(p) + '@hadiya.store';
  const money = n => 'EGP ' + Number(n || 0).toLocaleString('en-US');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDay = d => {
    if (!d) return '';
    const t = new Date(d);
    if (isNaN(t.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return p(t.getDate()) + '/' + p(t.getMonth() + 1) + '/' + t.getFullYear();
  };
  const fmtDate = d => {
    if (!d) return '';
    const t = new Date(d);
    const p = n => String(n).padStart(2, '0');
    return p(t.getDate()) + '/' + p(t.getMonth() + 1) + '/' + t.getFullYear() + ' · ' + p(t.getHours()) + ':' + p(t.getMinutes());
  };

  function errAr(msg) {
    const m = String(msg || '');
    if (/Invalid login credentials/i.test(m)) return 'الموبايل أو كلمة السر غلط';
    if (/already registered|already been registered/i.test(m)) return 'الموبايل ده معمول بيه حساب قبل كده';
    if (/at least 6 characters/i.test(m)) return 'كلمة السر ٦ حروف على الأقل';
    if (/Email not confirmed/i.test(m)) return 'الحساب محتاج تأكيد';
    if (/duplicate key.*profiles_phone/i.test(m)) return 'الموبايل ده معمول بيه حساب قبل كده';
    if (/bad_phone/.test(m)) return 'رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01';
    if (/bad_name/.test(m)) return 'اكتب الاسم بالكامل';
    if (/bad_address/.test(m)) return 'اكتب العنوان بالتفصيل شوية';
    if (/cart_empty|no_valid_items/.test(m)) return 'السلة فاضية';
    if (/not_delivered/.test(m)) return 'تقدر تقييم المنتج بعد ما الطلب يتسلّم';
    if (/login_required/.test(m)) return 'سجّل دخول الأول';
    if (/bad_rating/.test(m)) return 'اختار عدد النجوم';
    if (/out_of_stock/.test(m)) return 'منتج من اللي في السلة خلص من المخزن، شيله وجرّب تاني';
    if (/too_many_orders/.test(m)) return 'عملت طلبات كتير في وقت قصير. استنى شوية وجرّب تاني';
    if (/duplicate key.*coupons_code/i.test(m)) return 'الكود ده موجود بالفعل';
    if (/not_admin/.test(m)) return 'الحساب ده مش أدمن';
    if (/new row violates row-level security/i.test(m)) return 'مش مسموح بالعملية دي';
    if (/JWT|token/i.test(m)) return 'لازم تدخل الأول';
    if (/not_signed_in/i.test(m)) return 'لازم تدخل الأول';
    if (/bad_status/i.test(m)) return 'الحالة دي مش متاحة';
    if (/too_many|rate limit/i.test(m)) return 'حاول تاني بعد شوية';
    if (/duplicate key|already exists/i.test(m)) return 'البيانات دي موجودة قبل كده';
    if (/invalid input syntax|invalid input value/i.test(m)) return 'في بيانات مكتوبة غلط، راجع الخانات';
    if (/violates|constraint|relation |column |syntax error|permission denied|PGRST|TypeError|undefined is not|Failed to fetch|NetworkError/i.test(m)) return 'حصلت مشكلة مؤقتة، جرّب تاني';
    return m || 'حصلت مشكلة، جرّب تاني';
  }

  /* ---------- الحساب ---------- */
  async function loadProfile() {
    if (!_user) { _profile = null; return null; }
    const { data } = await client.from('profiles').select('*').eq('id', _user.id).maybeSingle();
    _profile = data || null;
    return _profile;
  }

  async function init() {
    try {
      localStorage.removeItem(LS_OLD_SESS);
      localStorage.removeItem(LS_OLD_USERS);
    } catch (e) {}
    const { data } = await client.auth.getSession();
    _user = data && data.session ? data.session.user : null;
    if (_user) await loadProfile();
    client.auth.onAuthStateChange(function (ev, sess) {
      const was = _user && _user.id;
      _user = sess ? sess.user : null;
      if (!_user) _profile = null;
      if (_user && (!was || was !== _user.id)) {
        loadProfile().then(function () {
          document.dispatchEvent(new CustomEvent('had:auth', { detail: { user: _user, profile: _profile } }));
        });
      } else {
        document.dispatchEvent(new CustomEvent('had:auth', { detail: { user: _user, profile: _profile } }));
      }
    });
    return _user;
  }
  const ready = function () { return _ready || (_ready = init()); };

  async function signUp(o) {
    const phone = clean(o.phone);
    if (!isPhone(phone)) throw new Error('الموبايل لازم ١١ رقم ويبدأ بـ 01');
    if (!o.name || String(o.name).trim().length < 3) throw new Error('اكتب اسمك (٣ حروف على الأقل)');
    if (!o.password || String(o.password).length < 6) throw new Error('كلمة السر ٦ حروف على الأقل');
    const { data, error } = await client.auth.signUp({
      email: phoneEmail(phone),
      password: o.password,
      options: { data: { name: String(o.name).trim(), phone: phone, mail: o.email || '' } }
    });
    if (error) throw new Error(errAr(error.message));
    _user = data.user;
    await loadProfile();
    await mergeGuestCart();
    return _profile;
  }

  async function signIn(phone, password) {
    if (!isPhone(phone)) throw new Error('الموبايل لازم ١١ رقم ويبدأ بـ 01');
    const { data, error } = await client.auth.signInWithPassword({ email: phoneEmail(phone), password: password });
    if (error) throw new Error(errAr(error.message));
    _user = data.user;
    await loadProfile();
    await mergeGuestCart();
    return _profile;
  }

  async function signOut() {
    await client.auth.signOut();
    _user = null; _profile = null;
  }

  const user = () => _user;
  const profile = () => _profile;
  const role = () => (_profile && _profile.role) || 'guest';
  const isAdmin = () => role() === 'admin';
  const isVendor = () => role() === 'vendor' || role() === 'admin';
  const displayName = () => (_profile && (_profile.name || _profile.store_name)) || '';

  async function updateMyProfile(o) {
    const { error } = await client.rpc('update_my_profile', {
      p_name: o.name || null, p_phone: clean(o.phone) || null, p_email: o.email || null,
      p_address: o.address || null, p_gov: o.gov || null
    });
    if (error) throw new Error(errAr(error.message));
    await loadProfile();
  }

  /* ---------- بيانات الطلب المحفوظة ---------- */
  const LS_CHECKOUT = 'hadiya-checkout';
  async function saveCheckoutInfo(o) {
    const info = { name: o.name || '', phone: clean(o.phone) || '', address: o.address || '', gov: o.gov || '' };
    try { localStorage.setItem(LS_CHECKOUT, JSON.stringify(info)); } catch (e) {}
    if (_user) {
      try {
        const { error } = await client.rpc('update_my_profile', {
          p_name: info.name || null, p_phone: info.phone || null, p_email: null,
          p_address: info.address || null, p_gov: info.gov || null
        });
        if (!error) await loadProfile();
      } catch (e) {}
    }
    return info;
  }
  async function checkoutInfo() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_CHECKOUT) || 'null'); } catch (e) {}
    if (!_profile && _user) await loadProfile();
    const p = _profile || {};
    return {
      name: p.name || (saved && saved.name) || '',
      phone: p.phone || (saved && saved.phone) || '',
      address: p.address || (saved && saved.address) || '',
      gov: p.gov || (saved && saved.gov) || ''
    };
  }
  async function salesReport(from, to) {
    const { data, error } = await client.rpc('sales_report', { p_from: from || null, p_to: to || null });
    if (error) throw new Error(errAr(error.message));
    return data || null;
  }

  /* ---------- المنتجات ---------- */
  async function products() {
    const { data, error } = await client.from('products')
      .select('*').eq('status', 'approved').eq('active', true)
      .order('sort', { ascending: true }).order('id', { ascending: true });
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }

  async function product(idOrSlug) {
    const k = String(idOrSlug == null ? '' : idOrSlug);
    let q = client.from('products').select('*');
    q = /^\d+$/.test(k) ? q.eq('id', Number(k)) : q.eq('slug', k);
    const { data } = await q.maybeSingle();
    return data || null;
  }

  /* ---------- السلة ---------- */
  const guestCart = function () { try { return JSON.parse(localStorage.getItem(LS_CART) || '[]'); } catch (e) { return []; } };
  const setGuestCart = c => localStorage.setItem(LS_CART, JSON.stringify(c));

  async function cartItems() {
    if (!_user) return guestCart();
    const { data } = await client.from('cart_items')
      .select('qty,product_id,products(slug,name,price,img,stock)').order('created_at', { ascending: true });
    return (data || []).filter(r => r.products).map(r => ({
      product_id: r.product_id, qty: r.qty, slug: r.products.slug,
      name: r.products.name, price: r.products.price, img: r.products.img,
      stock: (r.products.stock == null ? null : Number(r.products.stock))
    }));
  }

  async function cartAdd(p, qty) {
    qty = Math.max(1, Number(qty) || 1);
    if (_user) {
      const { data } = await client.from('cart_items').select('qty').eq('product_id', p.id).maybeSingle();
      const q = Math.min(99, (data ? data.qty : 0) + qty);
      const { error } = await client.from('cart_items').upsert({ user_id: _user.id, product_id: p.id, qty: q });
      if (error) throw new Error(errAr(error.message));
    } else {
      const c = guestCart();
      const it = c.find(x => x.product_id === p.id);
      if (it) it.qty = Math.min(99, it.qty + qty);
      else c.push({ product_id: p.id, slug: p.slug, name: p.name, price: p.price, img: p.img, qty: qty });
      setGuestCart(c);
    }
    paintBadge();
    return cartCount();
  }

  async function cartSetQty(product_id, qty) {
    qty = Number(qty) || 0;
    if (_user) {
      if (qty <= 0) await client.from('cart_items').delete().eq('product_id', product_id);
      else await client.from('cart_items').update({ qty: Math.min(99, qty) }).eq('product_id', product_id);
    } else {
      const c = guestCart();
      const i = c.findIndex(x => x.product_id === product_id);
      if (i > -1) { if (qty <= 0) c.splice(i, 1); else c[i].qty = Math.min(99, qty); }
      setGuestCart(c);
    }
    paintBadge();
  }

  async function cartRemove(product_id) { return cartSetQty(product_id, 0); }
  async function cartClear() {
    if (_user) await client.from('cart_items').delete().eq('user_id', _user.id);
    else setGuestCart([]);
    paintBadge();
  }
  async function cartCount() {
    const c = await cartItems();
    return c.reduce((s, i) => s + (Number(i.qty) || 1), 0);
  }
  async function cartTotal() {
    const c = await cartItems();
    return c.reduce((s, i) => s + Number(i.price) * (Number(i.qty) || 1), 0);
  }

  async function mergeGuestCart() {
    const c = guestCart();
    if (!c.length || !_user) return;
    for (const it of c) {
      if (!it.product_id) continue;
      const { data } = await client.from('cart_items').select('qty').eq('product_id', it.product_id).maybeSingle();
      const q = Math.min(99, (data ? data.qty : 0) + (Number(it.qty) || 1));
      await client.from('cart_items').upsert({ user_id: _user.id, product_id: it.product_id, qty: q });
    }
    setGuestCart([]);
    paintBadge();
  }

  async function paintBadge() {
    const el = document.querySelector('.dock .cnum');
    if (!el) return;
    try {
      const n = await cartCount();
      el.textContent = n > 0 ? (n > 99 ? '99+' : String(n)) : '';
      el.classList.toggle('on', n > 0);
    } catch (e) {}
  }

  /* ---------- المفضلة ---------- */
  async function favorites() {
    if (!_user) return [];
    const { data } = await client.from('favorites').select('product_id,products(slug,name,price,img)');
    return (data || []).filter(r => r.products).map(r => ({ product_id: r.product_id, slug: r.products.slug, name: r.products.name, price: r.products.price, img: r.products.img }));
  }
  async function isFavorite(product_id) {
    if (!_user) return false;
    const { data } = await client.from('favorites').select('product_id').eq('product_id', product_id).maybeSingle();
    return !!data;
  }
  async function toggleFavorite(product_id) {
    if (!_user) throw new Error('سجّل دخول الأول');
    if (await isFavorite(product_id)) {
      await client.from('favorites').delete().eq('product_id', product_id);
      return false;
    }
    await client.from('favorites').insert({ user_id: _user.id, product_id: product_id });
    return true;
  }

  /* ---------- الطلبات ---------- */
  async function placeOrder(o) {
    const items = (await cartItems()).map(i => ({ product_id: i.product_id, qty: i.qty }));
    if (!items.length) throw new Error('السلة فاضية');
    const { data, error } = await client.rpc('place_order', {
      p_items: items,
      p_name: o.name, p_phone: clean(o.phone), p_address: o.address,
      p_gov: o.gov || null, p_ship_name: o.ship_name || null,
      p_ship_cost: Number(o.ship_cost || 0), p_pay: o.pay || null, p_note: o.note || null,
      p_coupon: o.coupon || null
    });
    if (error) throw new Error(errAr(error.message));
    if (!_user) setGuestCart([]);
    paintBadge();
    return data;
  }

  async function myOrders() {
    const { data } = await client.rpc('my_orders');
    return data || [];
  }

  /* ---------- الإشعارات ---------- */
  async function notifications(limit) {
    if (!_user) return [];
    const { data } = await client.from('notifications').select('*')
      .order('created_at', { ascending: false }).limit(limit || 40);
    return data || [];
  }
  async function unseenNotifications() {
    if (!_user) return 0;
    const { count } = await client.from('notifications').select('id', { count: 'exact', head: true }).eq('seen', false);
    return count || 0;
  }
  async function clearNotifications() {
    if (!_user) return;
    await client.from('notifications').delete().eq('user_id', _user.id);
  }
  async function markNotificationsSeen() {
    if (!_user) return;
    await client.from('notifications').update({ seen: true }).eq('seen', false);
  }

  /* ---------- الأدمن ---------- */
  async function adminStats() {
    const { data, error } = await client.rpc('admin_stats');
    if (error) throw new Error(errAr(error.message));
    return data || {};
  }
  async function adminUsers(search) {
    const { data, error } = await client.rpc('admin_list_users', { p_search: search || '' });
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }
  async function adminUpdateUser(u) {
    const { error } = await client.rpc('admin_update_user', {
      p_id: u.id, p_name: u.name || '', p_phone: u.phone || '', p_email: u.email || '',
      p_role: u.role || null, p_store_name: u.store_name || '', p_blocked: !!u.blocked
    });
    if (error) throw new Error(errAr(error.message));
  }
  async function setProductStatus(id, status) {
    const { error } = await client.rpc('admin_set_product_status', { p_id: id, p_status: status });
    if (error) throw new Error(errAr(error.message));
  }
  async function allProducts(filter) {
    let q = client.from('products').select('*, profiles!products_vendor_id_fkey(name,store_name,phone)').order('created_at', { ascending: false });
    if (filter && filter.status) q = q.eq('status', filter.status);
    const { data, error } = await q;
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }
  async function allOrders() {
    const { data, error } = await client.from('orders')
      .select('*, order_items(id,name,price,qty,img,vendor_id,product_id)')
      .order('created_at', { ascending: false }).limit(300);
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }
  async function setOrderStatus(id, status) {
    const { error } = await client.from('orders').update({ status: status, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw new Error(errAr(error.message));
  }

  /* ---------- المتجر (Vendor) ---------- */
  async function myProducts() {
    if (!_user) return [];
    const { data, error } = await client.from('products').select('*').eq('vendor_id', _user.id).order('created_at', { ascending: false });
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }
  async function saveProduct(p) {
    if (!_user) throw new Error('سجّل دخول الأول');
    const row = {
      name: p.name, cat: p.cat, sub: p.sub || null, price: Number(p.price) || 0,
      img: p.img || null, descr: p.descr || null
    };
    if (p.id) {
      const { error } = await client.from('products').update(row).eq('id', p.id);
      if (error) throw new Error(errAr(error.message));
      return p.id;
    }
    row.vendor_id = _user.id;
    row.status = isAdmin() ? 'approved' : 'pending';
    row.slug = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const { data, error } = await client.from('products').insert(row).select('id').single();
    if (error) throw new Error(errAr(error.message));
    return data.id;
  }
  async function deleteProduct(id) {
    const { error } = await client.from('products').delete().eq('id', id);
    if (error) throw new Error(errAr(error.message));
  }
  async function vendorOrders() {
    const { data, error } = await client.from('orders')
      .select('*, order_items!inner(id,name,price,qty,img,vendor_id)')
      .order('created_at', { ascending: false }).limit(200);
    if (error) throw new Error(errAr(error.message));
    const mine = (data || []).map(o => {
      const items = (o.order_items || []).filter(i => i.vendor_id === (_user && _user.id));
      return Object.assign({}, o, { order_items: items });
    }).filter(o => o.order_items.length);
    return mine;
  }
  async function uploadImage(file, folder) {
    if (!_user) throw new Error('سجّل دخول الأول');
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = (folder || _user.id) + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + ext;
    const { error } = await client.storage.from('products').upload(path, file, { cacheControl: '31536000', upsert: false });
    if (error) throw new Error(errAr(error.message));
    const { data } = client.storage.from('products').getPublicUrl(path);
    return data.publicUrl;
  }


  /* ---------- كوبونات ---------- */
  async function applyCoupon(code, subtotal) {
    const { data, error } = await client.rpc('apply_coupon', { p_code: code, p_subtotal: Number(subtotal) || 0 });
    if (error) throw new Error(errAr(error.message));
    return data;
  }
  async function coupons() {
    const { data, error } = await client.from('coupons').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(errAr(error.message));
    return data || [];
  }
  async function saveCoupon(c) {
    const row = { code: String(c.code || '').trim().toUpperCase(), kind: c.kind, value: Number(c.value),
      min_total: Number(c.min_total || 0), expires_at: c.expires_at || null,
      max_uses: c.max_uses ? Number(c.max_uses) : null, active: c.active !== false };
    if (!row.code) throw new Error('اكتب الكود');
    if (!(row.value > 0)) throw new Error('اكتب قيمة الخصم');
    const q = c.id ? client.from('coupons').update(row).eq('id', c.id) : client.from('coupons').insert(row);
    const { error } = await q;
    if (error) throw new Error(errAr(error.message));
    return true;
  }
  async function deleteCoupon(id) {
    const { error } = await client.from('coupons').delete().eq('id', id);
    if (error) throw new Error(errAr(error.message));
  }

  /* ---------- تقييمات ومشاهدات ---------- */
  async function productReviews(product_id) {
    const { data } = await client.rpc('product_reviews', { p_product_id: Number(product_id) });
    return data || [];
  }
  async function reviewProduct(product_id, rating, body) {
    const { data, error } = await client.rpc('review_product', { p_product_id: Number(product_id), p_rating: Number(rating), p_body: body || null });
    if (error) throw new Error(errAr(error.message));
    return data;
  }
  async function myReview(product_id) {
    if (!_user) return null;
    const { data } = await client.from('reviews').select('rating,body').eq('product_id', Number(product_id)).maybeSingle();
    return data || null;
  }
  /* ---------- الشحن ---------- */
  async function shippingRates() {
    const { data } = await client.from('shipping_rates').select('gov,cost').order('cost', { ascending: true }).order('gov', { ascending: true });
    return data || [];
  }
  async function storeSettings() {
    const { data } = await client.from('store_settings').select('key,value');
    const o = {};
    (data || []).forEach(function (r) { o[r.key] = Number(r.value); });
    return o;
  }
  async function shippingQuote(gov, sub) {
    try {
      const { data, error } = await client.rpc('shipping_quote', { p_gov: gov || null, p_sub: Number(sub || 0) });
      if (error) throw error;
      return data || { cost: 0, base: 0, free_min: 0, free: false };
    } catch (e) { return { cost: 0, base: 0, free_min: 0, free: false }; }
  }
  async function saveShippingRate(gov, cost) {
    const { error } = await client.from('shipping_rates')
      .upsert({ gov: gov, cost: Number(cost), updated_at: new Date().toISOString() }, { onConflict: 'gov' });
    if (error) throw new Error(errAr(error.message));
  }
  async function setSetting(key, value) {
    const { error } = await client.from('store_settings')
      .upsert({ key: key, value: String(value), updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) throw new Error(errAr(error.message));
  }

  async function bumpViews(product_id) {
    try { await client.rpc('increment_product_views', { p_id: Number(product_id) }); } catch (e) {}
  }

  return {
    client: client, ready: ready, errAr: errAr, money: money, esc: esc, fmtDate: fmtDate, fmtDay: fmtDay,
    cleanPhone: clean, isPhone: isPhone,
    user: user, profile: profile, role: role, isAdmin: isAdmin, isVendor: isVendor, displayName: displayName,
    signUp: signUp, signIn: signIn, signOut: signOut, updateMyProfile: updateMyProfile,
    saveCheckoutInfo: saveCheckoutInfo, checkoutInfo: checkoutInfo, salesReport: salesReport,
    products: products, product: product,
    cartItems: cartItems, cartAdd: cartAdd, cartSetQty: cartSetQty, cartRemove: cartRemove,
    cartClear: cartClear, cartCount: cartCount, cartTotal: cartTotal, paintBadge: paintBadge,
    favorites: favorites, isFavorite: isFavorite, toggleFavorite: toggleFavorite,
    applyCoupon: applyCoupon, coupons: coupons, saveCoupon: saveCoupon, deleteCoupon: deleteCoupon,
    productReviews: productReviews, reviewProduct: reviewProduct, myReview: myReview, bumpViews: bumpViews,
    shippingRates: shippingRates, storeSettings: storeSettings, shippingQuote: shippingQuote,
    saveShippingRate: saveShippingRate, setSetting: setSetting,
    placeOrder: placeOrder, myOrders: myOrders,
    notifications: notifications, unseenNotifications: unseenNotifications, markNotificationsSeen: markNotificationsSeen, clearNotifications: clearNotifications,
    adminStats: adminStats, adminUsers: adminUsers, adminUpdateUser: adminUpdateUser,
    setProductStatus: setProductStatus, allProducts: allProducts, allOrders: allOrders, setOrderStatus: setOrderStatus,
    myProducts: myProducts, saveProduct: saveProduct, deleteProduct: deleteProduct,
    vendorOrders: vendorOrders, uploadImage: uploadImage
  };
})();

/* أي زرار في الشريط عليه data-href يودّي لمكانه من أي صفحة */
document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-href]') : null;
  if (!el) return;
  var href = el.getAttribute('data-href');
  if (!href) return;
  e.preventDefault();
  if (href.indexOf('#') === 0) { location.hash = href.slice(1); return; }
  location.href = href;
}, true);

window.HAD = HAD;
