/* =============================================================
   app.js — Lógica del POS México Típico
   ============================================================= */

const App = (() => {

  /* ---------------------------------------------------------------
     STATE
     - sessions: una sesión por mesa, persiste mientras la mesa
       está ocupada. Cada sesión tiene `seats[]` con sus items.
     - Item: { menuId, qty, sent, sentAt, status, delivered }
       status (en cocina): 'pending' | 'preparing' | 'ready'
     --------------------------------------------------------------- */
  const state = {
    sessions: {},          // keyed by tableId
    activeTableId: null,
    activeSeatId: 1,
    activeMenuCat: 'Todos',
    activePayMethod: CONFIG.paymentMethods[0],
    activeCashierTable: null,
    menuSearch: '',
    waiter: null,
    /** { supplyId: { stock, lowAt } } — existencias por insumo */
    inventory: {},
    /** Si el servidor envía catálogo (Mongo), la UI usa esta lista en lugar de SUPPLY_ITEMS */
    supplyCatalogFromApi: null
  };

  /* ---------------------------------------------------------------
     UTILITIES
     --------------------------------------------------------------- */
  const $  = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const fmt = n => '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dish = id => MENU.find(m => m.id === id);
  const minutesAgo = ts => Math.max(0, Math.floor((Date.now() - ts) / 60000));
  const API_BASE = '/api';
  const WAITER_STORAGE_KEY = 'pos_waiter_session';
  let sessionsHash = '';
  let isSaving = false;
  let inventoryHash = '';
  let isSavingInventory = false;
  let pendingInventorySave = false;
  let cashierSalesUiBound = false;

  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    $('#toast-stack').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = '.3s';
    }, 2400);
    setTimeout(() => el.remove(), 2800);
  }

  function hashSessions() {
    return JSON.stringify(state.sessions);
  }

  async function loadSessionsFromApi() {
    const res = await fetch(`${API_BASE}/sessions`);
    if (!res.ok) throw new Error('No se pudo leer estado inicial');
    const sessions = await res.json();
    if (sessions && typeof sessions === 'object') {
      state.sessions = sessions;
    }
    sessionsHash = hashSessions();
  }

  function computeLowStock(n) {
    const stock = Number(n) || 0;
    return Math.min(stock, Math.max(0.01, Math.round(stock * 0.2 * 100) / 100));
  }

  function getSupplyList() {
    return state.supplyCatalogFromApi?.length ? state.supplyCatalogFromApi : SUPPLY_ITEMS;
  }

  function supplyMeta(id) {
    return SUPPLY_BY_ID[id] || getSupplyList().find(s => s.id === id);
  }

  function mergeInventoryFromServer(rawItems) {
    const merged = {};
    for (const s of getSupplyList()) {
      const k = s.id;
      const tmpl = INVENTORY_TEMPLATE[k];
      const defaultStock = tmpl ? tmpl.stock : (Number(s.stock) || 0);
      const defaultLow = tmpl ? tmpl.lowAt : computeLowStock(defaultStock);
      const row = rawItems && rawItems[k];
      if (row && typeof row === 'object') {
        merged[k] = {
          stock: Math.max(0, Number(row.stock) || 0),
          lowAt: Math.max(0.01, Number(row.lowAt) || defaultLow)
        };
      } else {
        merged[k] = { stock: defaultStock, lowAt: defaultLow };
      }
    }
    state.inventory = merged;
  }

  async function loadInventoryFromApi() {
    const res = await fetch(`${API_BASE}/inventory`);
    if (!res.ok) throw new Error('No se pudo leer inventario');
    const data = await res.json();
    const itemsPayload =
      data && typeof data === 'object' && data.items !== undefined && typeof data.items === 'object'
        ? data.items
        : data;
    state.supplyCatalogFromApi =
      Array.isArray(data.catalog) && data.catalog.length > 0 ? data.catalog : null;
    mergeInventoryFromServer(itemsPayload);
    inventoryHash = JSON.stringify(state.inventory);
  }

  function hashInventory() {
    return JSON.stringify(state.inventory);
  }

  async function saveInventoryToApi(options = {}) {
    const force = !!options.force;
    const nextHash = hashInventory();
    if (!force && nextHash === inventoryHash) return true;

    if (isSavingInventory) {
      pendingInventorySave = true;
      return false;
    }

    isSavingInventory = true;
    let ok = false;
    try {
      const payload = { items: state.inventory };
      if (state.supplyCatalogFromApi?.length) {
        payload.catalog = state.supplyCatalogFromApi;
      }
      const res = await fetch(`${API_BASE}/inventory`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('No se pudo guardar inventario');
      inventoryHash = nextHash;
      ok = true;
    } catch (err) {
      console.error(err);
    } finally {
      isSavingInventory = false;
      if (pendingInventorySave) {
        pendingInventorySave = false;
        saveInventoryToApi({ force: true });
      }
    }
    return ok;
  }

  function invRow(supplyId) {
    if (!state.inventory[supplyId]) {
      const tmpl = INVENTORY_TEMPLATE[supplyId];
      const meta = supplyMeta(supplyId);
      const st = tmpl ? tmpl.stock : (Number(meta?.stock) || 0);
      state.inventory[supplyId] = {
        stock: st,
        lowAt: tmpl ? tmpl.lowAt : computeLowStock(st)
      };
    }
    return state.inventory[supplyId];
  }

  function inventoryAlarmCount() {
    let c = 0;
    getSupplyList().forEach(s => {
      const row = invRow(s.id);
      if (row.stock <= row.lowAt) c++;
    });
    return c;
  }

  function updateInventoryTabBadge() {
    const el = $('#tab-inventory-badge');
    if (!el) return;
    const n = inventoryAlarmCount();
    el.textContent = n;
    el.style.display = n > 0 ? '' : 'none';
  }

  function fireLowStockAlarms(supplyIds) {
    const seen = new Set();
    supplyIds.forEach(sid => {
      if (seen.has(sid)) return;
      seen.add(sid);
      const row = invRow(sid);
      const meta = supplyMeta(sid);
      const name = meta?.name || sid;
      const unidad = meta?.unit ? ` ${meta.unit}` : '';
      if (row.stock <= 0) {
        toast(`🚨 Agotado: ${name} (0${unidad})`, 'alarm');
      } else if (row.stock <= row.lowAt) {
        toast(`⚠️ Stock bajo: ${name} · quedan ${row.stock}${unidad} · umbral ${row.lowAt}`, 'alarm');
      }
    });
    updateInventoryTabBadge();
  }

  async function saveSessionsToApi() {
    if (isSaving) return;
    const nextHash = hashSessions();
    if (nextHash === sessionsHash) return;
    isSaving = true;
    try {
      const res = await fetch(`${API_BASE}/sessions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessions: state.sessions })
      });
      if (!res.ok) throw new Error('No se pudo guardar estado');
      sessionsHash = nextHash;
    } catch (err) {
      // Error silencioso: el usuario puede seguir operando en memoria.
      console.error(err);
    } finally {
      isSaving = false;
    }
  }

  function setWaiterUI() {
    const btn = $('#btn-waiter-session');
    const logoutBtn = $('#btn-waiter-logout');
    if (!btn || !logoutBtn) return;
    if (state.waiter?.name) {
      btn.textContent = `Mesero · ${state.waiter.name}`;
      logoutBtn.style.display = '';
    } else {
      btn.textContent = 'Mesero · sin sesión';
      logoutBtn.style.display = 'none';
    }
  }

  function openAuthModal() {
    const modal = $('#auth-modal-backdrop');
    if (modal) modal.style.display = 'grid';
  }

  function closeAuthModal() {
    const modal = $('#auth-modal-backdrop');
    if (modal) modal.style.display = 'none';
  }

  function setAuthMode(mode) {
    const loginTab = $('#auth-tab-login');
    const registerTab = $('#auth-tab-register');
    const loginForm = $('#auth-form-login');
    const registerForm = $('#auth-form-register');
    const isLogin = mode === 'login';
    loginTab.classList.toggle('active', isLogin);
    registerTab.classList.toggle('active', !isLogin);
    loginForm.style.display = isLogin ? '' : 'none';
    registerForm.style.display = isLogin ? 'none' : '';
  }

  function persistWaiter(waiter) {
    state.waiter = waiter;
    localStorage.setItem(WAITER_STORAGE_KEY, JSON.stringify(waiter));
    setWaiterUI();
  }

  function restoreWaiter() {
    try {
      const raw = localStorage.getItem(WAITER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.name) state.waiter = parsed;
    } catch (_err) {
      localStorage.removeItem(WAITER_STORAGE_KEY);
    }
  }

  function logoutWaiter() {
    state.waiter = null;
    localStorage.removeItem(WAITER_STORAGE_KEY);
    setWaiterUI();
    toast('Sesión de mesero cerrada');
  }

  async function loginWaiter(name, pin) {
    const res = await fetch(`${API_BASE}/waiters/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin })
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'No se pudo iniciar sesión');
    return body.waiter;
  }

  async function registerWaiter(name, pin) {
    const res = await fetch(`${API_BASE}/waiters/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin })
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'No se pudo registrar');
    return body.waiter;
  }

  /* ---------------------------------------------------------------
     SESSION HELPERS
     --------------------------------------------------------------- */
  function ensureSession(tableId, guests) {
    if (state.sessions[tableId]) return state.sessions[tableId];
    const tbl = TABLES.find(t => t.id === tableId);
    const n = guests || tbl.capacity;
    state.sessions[tableId] = {
      tableId,
      guests: n,
      seats: Array.from({ length: n }, (_, i) => ({ seatId: i + 1, items: [] })),
      openedAt: Date.now(),
      ticketIds: []
    };
    return state.sessions[tableId];
  }

  function tableStatus(tableId) {
    const s = state.sessions[tableId];
    if (!s) return 'libre';
    const items = s.seats.flatMap(seat => seat.items);
    if (items.length === 0) return 'ocupada';
    const hasCooking = items.some(it => it.sent && !it.delivered);
    const allDelivered = items.every(it => it.delivered);
    if (allDelivered) return 'pagando';
    if (hasCooking) return 'cocina';
    return 'ocupada';
  }

  function tableTotal(tableId) {
    const s = state.sessions[tableId];
    if (!s) return 0;
    return s.seats.reduce((sum, seat) =>
      sum + seat.items.reduce((a, it) => a + dish(it.menuId).price * it.qty, 0)
    , 0);
  }

  function localDayKeyMexico(d = new Date()) {
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }

  function buildSalesLinesFromSession(session) {
    if (!session) return [];
    const out = [];
    session.seats.forEach(seat => {
      seat.items.forEach(it => {
        const m = dish(it.menuId);
        out.push({
          menuId: it.menuId,
          name: m.name,
          qty: it.qty,
          unitPrice: m.price,
          lineTotal: m.price * it.qty
        });
      });
    });
    return out;
  }

  function seatTotal(seat) {
    return seat.items.reduce((a, it) => a + dish(it.menuId).price * it.qty, 0);
  }

  /* ---------------------------------------------------------------
     ROUTING
     --------------------------------------------------------------- */
  function showView(name) {
    $$('.view').forEach(v => v.classList.remove('active'));
    $('#view-' + name).classList.add('active');
    $$('.role-tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));

    if (name === 'waiter')  renderFloor();
    if (name === 'table')   renderTableView();
    if (name === 'cashier') renderCashier();
    if (name === 'kitchen') renderKitchen();
    if (name === 'inventory') renderInventory();
  }

  function goWaiter() {
    $('#tab-table').disabled = true;
    showView('waiter');
  }

  /* ---------------------------------------------------------------
     WAITER · floor plan
     --------------------------------------------------------------- */
  function renderFloor() {
    const canvas = $('#floor-canvas');
    $$('.table-node', canvas).forEach(n => n.remove());

    let libre = 0, ocupada = 0, cocina = 0, served = 0, guests = 0, sales = 0;

    TABLES.forEach(tbl => {
      const status = tableStatus(tbl.id);
      if (status === 'libre') libre++;
      else if (status === 'cocina')  { cocina++; ocupada++; }
      else ocupada++;

      if (state.sessions[tbl.id]) {
        served++;
        guests += state.sessions[tbl.id].guests;
        sales  += tableTotal(tbl.id);
      }

      const node = document.createElement('div');
      node.className = `table-node ${status}`;
      node.style.left = tbl.x + 'px';
      node.style.top  = tbl.y + 'px';
      const total = tableTotal(tbl.id);
      const waiterLabel = state.sessions[tbl.id]?.waiterName
        ? `<div class="meta">Mesero: ${state.sessions[tbl.id].waiterName}</div>`
        : '';
      node.innerHTML = `
        <div class="status-dot"></div>
        <div class="num">${tbl.id}</div>
        <div class="meta">${tbl.capacity} pers.</div>
        ${waiterLabel}
        ${ total > 0 ? `<div class="amount">${fmt(total)}</div>` : '' }
      `;
      node.addEventListener('click', () => TableSelector.open(tbl.id));
      canvas.appendChild(node);
    });

    $('#stat-libre').textContent   = libre;
    $('#stat-ocupada').textContent = ocupada;
    $('#stat-cocina').textContent  = cocina;
    $('#kpi-served').textContent   = served;
    $('#kpi-guests').textContent   = guests;
    $('#kpi-sales').textContent    = fmt(sales);

    refreshBadges();
    updateInventoryTabBadge();
  }

  function openTable(tableId, peopleCount) {
    if (!state.sessions[tableId]) {
      if (peopleCount === null || peopleCount === undefined) return;
      const n = parseInt(peopleCount, 10);
      if (!n || n < 1) return;
      if (n > 8) {
        toast('Máximo 8 comensales por mesa', 'warning');
        return;
      }
      ensureSession(tableId, n);
      toast(`Mesa ${tableId} abierta · ${n} comensales`, 'success');
    }
    state.activeTableId = tableId;
    state.activeSeatId  = 1;
    $('#tab-table').disabled = false;
    showView('table');
  }

  function combineTables(tableId1, tableId2) {
    const s1 = state.sessions[tableId1];
    const s2 = state.sessions[tableId2];
    if (!s1 || !s2) {
      toast('Ambas mesas deben estar ocupadas para combinar', 'warning');
      return;
    }
    const offset = s1.seats.length;
    s2.seats.forEach((seat, i) => {
      s1.seats.push({ seatId: offset + i + 1, items: [...seat.items] });
    });
    s1.guests += s2.guests;
    delete state.sessions[tableId2];
    toast(`Mesa ${tableId1} y Mesa ${tableId2} combinadas · ${s1.guests} comensales`, 'success');
    renderFloor();
    saveSessionsToApi();
  }

  /* ---------------------------------------------------------------
     TABLE VIEW
     --------------------------------------------------------------- */
  function renderTableView() {
    if (!state.activeTableId) return goWaiter();
    const s   = state.sessions[state.activeTableId];
    const tbl = TABLES.find(t => t.id === state.activeTableId);

    $('#table-title').innerHTML = `Mesa <em>${state.activeTableId}</em>`;
    const waiterTxt = s.waiterName ? ` · Mesero: ${s.waiterName}` : '';
    $('#table-subtitle').textContent =
      `${tbl.zone} · ${s.guests} comensales · abierta hace ${minutesAgo(s.openedAt)} min${waiterTxt}`;

    $('#seat-mesa-num').textContent     = state.activeTableId;
    $('#seat-cap').textContent          = s.guests;
    $('#seat-center-num').textContent   = state.activeTableId;
    $('#seat-center-total').textContent = fmt(tableTotal(state.activeTableId));

    renderSeats();
    renderMenu();
    renderOrderList();

    const total = tableTotal(state.activeTableId);
    $('#order-total-val').textContent = fmt(total);

    const items = s.seats.flatMap(x => x.items);
    const pending = items.filter(it => !it.sent).length;
    const sent    = items.filter(it => it.sent).length;
    $('#order-status').textContent =
      pending > 0 ? `${pending} platillo(s) sin enviar a cocina` :
      sent > 0    ? `${sent} platillo(s) en cocina` :
                    'sin platillos';

    const totalCount = items.reduce((a, it) => a + it.qty, 0);
    $('#otab-count').textContent = totalCount;
  }

  function renderSeats() {
    const arena = $('#seat-arena');
    $$('.seat', arena).forEach(n => n.remove());
    const s = state.sessions[state.activeTableId];
    const n = s.guests;
    const radius = 42;

    s.seats.forEach((seat, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(angle) * radius;
      const y = 50 + Math.sin(angle) * radius;
      const itemCount = seat.items.reduce((a, it) => a + it.qty, 0);

      const div = document.createElement('div');
      div.className = 'seat';
      if (itemCount > 0) div.classList.add('has-order');
      if (seat.seatId === state.activeSeatId) div.classList.add('selected');
      div.style.left = x + '%';
      div.style.top  = y + '%';
      div.innerHTML = `
        <div class="seat-avatar">
          ${seat.seatId}
          ${itemCount ? `<div class="seat-count">${itemCount}</div>` : ''}
        </div>
        <div class="seat-label">Comensal ${seat.seatId}</div>
      `;
      div.addEventListener('click', () => {
        state.activeSeatId = seat.seatId;
        renderSeats();
        $('#active-seat-num').textContent = seat.seatId;
        $('#active-seat-badge').textContent = seat.seatId;
      });
      arena.appendChild(div);
    });

    $('#active-seat-num').textContent  = state.activeSeatId;
    $('#active-seat-badge').textContent = state.activeSeatId;
  }

  function renderMenu() {
    const cats = ['Todos', ...new Set(MENU.map(m => m.cat))];
    const wrap = $('#menu-cats');
    wrap.innerHTML = cats.map(c =>
      `<button class="menu-cat ${c === state.activeMenuCat ? 'active' : ''}" data-cat="${c}">${c}</button>`
    ).join('');
    $$('.menu-cat', wrap).forEach(b => b.addEventListener('click', () => {
      state.activeMenuCat = b.dataset.cat;
      renderMenu();
    }));

    let list = state.activeMenuCat === 'Todos'
      ? MENU
      : MENU.filter(m => m.cat === state.activeMenuCat);

    if (state.menuSearch) {
      const q = state.menuSearch.toLowerCase();
      list = list.filter(m =>
        m.name.toLowerCase().includes(q) ||
        (m.desc && m.desc.toLowerCase().includes(q))
      );
    }

    $('#menu-grid').innerHTML = list.length ? list.map(m => `
      <button class="dish-card ${m.avail ? '' : 'unavailable'}" data-id="${m.id}" ${m.avail ? '' : 'disabled'}>
        <div class="dish-cat">${m.cat}</div>
        <div class="dish-name">${m.name}</div>
        <div class="dish-desc">${m.desc || ''}</div>
        <div class="dish-price">${fmt(m.price)}</div>
      </button>
    `).join('') : `<div style="grid-column:1/-1; padding:30px; text-align:center; color:var(--ink-mute); font-size:13px">Sin resultados</div>`;

    $$('.dish-card', $('#menu-grid')).forEach(c => c.addEventListener('click', () => {
      if (!c.classList.contains('unavailable')) addDish(c.dataset.id);
    }));
    updateInventoryTabBadge();
  }

  function renderInventory() {
    const body = $('#inventory-table-body');
    if (!body) return;
    body.innerHTML = getSupplyList().map(s => {
      const row = invRow(s.id);
      let status = 'ok';
      if (row.stock <= 0) status = 'out';
      else if (row.stock <= row.lowAt) status = 'low';
      const stk = Number.isInteger(row.stock) ? row.stock : row.stock.toFixed(2).replace(/\.?0+$/, '');
      const low = Number.isInteger(row.lowAt) ? row.lowAt : row.lowAt.toFixed(2).replace(/\.?0+$/, '');
      return `
        <tr data-mid="${s.id}">
          <td><span class="inv-cat">${s.cat}</span><div class="inv-name">${s.name}</div></td>
          <td class="inv-note">${s.note ? s.note : '—'}</td>
          <td class="inv-unit">${s.unit}</td>
          <td><span class="inv-pill inv-${status}">${status === 'out' ? 'Agotado' : status === 'low' ? 'Bajo' : 'OK'}</span></td>
          <td><strong>${stk}</strong></td>
          <td>${low}</td>
          <td class="inv-actions">
            <button type="button" class="btn btn-ghost inv-adj" data-d="-5">−5</button>
            <button type="button" class="btn btn-ghost inv-adj" data-d="-1">−1</button>
            <button type="button" class="btn btn-ghost inv-adj" data-d="1">+1</button>
            <button type="button" class="btn btn-ghost inv-adj" data-d="5">+5</button>
          </td>
        </tr>`;
    }).join('');

    $$('.inv-adj', body).forEach(btn => {
      btn.addEventListener('click', () => {
        const tr = btn.closest('tr');
        const mid = tr?.dataset?.mid;
        const d = parseInt(btn.dataset.d, 10);
        if (!mid || !d) return;
        adjustStock(mid, d);
      });
    });
    updateInventoryTabBadge();
  }

  async function adjustStock(menuId, delta) {
    const row = invRow(menuId);
    row.stock = Math.max(0, row.stock + delta);
    renderInventory();
    fireLowStockAlarms([menuId]);
    const saved = await saveInventoryToApi({ force: true });
    if (!saved) {
      toast('No se pudo guardar el ajuste de inventario en la base de datos', 'alarm');
    }
  }

  function addDish(menuId) {
    if (!state.waiter) {
      toast('Inicia sesión para registrar el mesero de la orden', 'info');
      openAuthModal();
      return;
    }
    const s = state.sessions[state.activeTableId];
    if (!s.waiterName) s.waiterName = state.waiter.name;
    const seat = s.seats.find(x => x.seatId === state.activeSeatId);
    const existing = seat.items.find(it => it.menuId === menuId && !it.sent);
    if (existing) existing.qty++;
    else seat.items.push({
      menuId, qty: 1,
      sent: false, delivered: false,
      addedAt: Date.now()
    });
    toast(`+ ${dish(menuId).name} para Comensal ${state.activeSeatId}`, 'success');
    updateInventoryTabBadge();
    renderTableView();
  }

  function changeQty(seatId, idx, delta) {
    const seat = state.sessions[state.activeTableId].seats.find(x => x.seatId === seatId);
    const item = seat.items[idx];
    if (item.sent) return;
    item.qty += delta;
    if (item.qty <= 0) seat.items.splice(idx, 1);
    updateInventoryTabBadge();
    renderTableView();
  }

  function renderOrderList() {
    const wrap = $('#order-list-wrap');
    const s = state.sessions[state.activeTableId];
    const anyItems = s.seats.some(x => x.items.length > 0);

    if (!anyItems) {
      wrap.innerHTML = `
        <div class="order-empty">
          <div class="icon">~</div>
          <p>Sin platillos en la comanda.<br/>Selecciona un comensal y agrega del menú.</p>
        </div>`;
      $('#btn-send-kitchen').disabled = true;
      return;
    }

    wrap.innerHTML = s.seats.filter(seat => seat.items.length).map(seat => `
      <div class="order-seat-group">
        <div class="order-seat-head">
          <span class="seat-pill"><span class="badge">${seat.seatId}</span> Comensal ${seat.seatId}</span>
          <span class="seat-total">${fmt(seatTotal(seat))}</span>
        </div>
        ${seat.items.map((it, idx) => {
          const m = dish(it.menuId);
          return `<div class="order-line ${it.sent ? 'sent' : ''}">
            <div class="qty-control">
              <button onclick="App.changeQty(${seat.seatId}, ${idx}, -1)" ${it.sent ? 'disabled' : ''}>−</button>
              <span>${it.qty}</span>
              <button onclick="App.changeQty(${seat.seatId}, ${idx}, +1)" ${it.sent ? 'disabled' : ''}>+</button>
            </div>
            <div class="name">${m.name}</div>
            <div class="price">${fmt(m.price * it.qty)}</div>
          </div>`;
        }).join('')}
      </div>
    `).join('');

    const hasPending = s.seats.some(seat => seat.items.some(it => !it.sent));
    $('#btn-send-kitchen').disabled = !hasPending;
  }

  function clearPendingOrders() {
    const s = state.sessions[state.activeTableId];
    s.seats.forEach(seat => seat.items = seat.items.filter(it => it.sent));
    renderTableView();
    toast('Items nuevos eliminados', 'warning');
  }

  function sendToKitchen() {
    const s = state.sessions[state.activeTableId];
    let count = 0;
    s.seats.forEach(seat => seat.items.forEach(it => {
      if (!it.sent) {
        it.sent = true;
        it.sentAt = Date.now();
        it.status = 'pending';
        count++;
      }
    }));
    if (count) {
      s.ticketIds.push({ id: 'T' + Date.now(), at: Date.now() });
      toast(`✓ ${count} platillos enviados a cocina`, 'success');
    }
    renderTableView();
    refreshBadges();
  }

  /* ---------------------------------------------------------------
     CASHIER
     --------------------------------------------------------------- */
  function bindCashierSalesControls() {
    if (cashierSalesUiBound) return;
    const dateEl = $('#sales-summary-date');
    const refBtn = $('#sales-summary-refresh');
    if (!dateEl) return;
    cashierSalesUiBound = true;
    const today = localDayKeyMexico();
    dateEl.value = today;
    dateEl.max = today;
    dateEl.addEventListener('change', () => {
      const t = localDayKeyMexico();
      if (dateEl.value > t) dateEl.value = t;
      loadDailySalesSummary();
    });
    refBtn?.addEventListener('click', () => loadDailySalesSummary());
  }

  async function loadDailySalesSummary() {
    const dateEl = $('#sales-summary-date');
    const body = $('#daily-sales-body');
    if (!body) return;
    const today = localDayKeyMexico();
    if (dateEl) {
      dateEl.max = today;
      if (!dateEl.value) dateEl.value = today;
    }
    const date = (dateEl && dateEl.value) || today;
    body.innerHTML = '<div class="daily-summary-loading">Cargando resumen…</div>';
    try {
      const res = await fetch(`${API_BASE}/sales-daily?date=${encodeURIComponent(date)}`);
      const text = await res.text();
      let d;
      try {
        d = JSON.parse(text);
      } catch {
        body.innerHTML =
          '<p class="daily-summary-err">La respuesta no es JSON (suele pasar si abres el HTML como archivo). Inicia el backend con <strong>npm start</strong> y usa <strong>http://localhost:3000</strong>.</p>';
        return;
      }
      if (!res.ok) {
        body.innerHTML = `<p class="daily-summary-err">${escapeHtml(d.message || d.error || `Error HTTP ${res.status}`)}</p>`;
        return;
      }
      const entries = Object.entries(d.byPaymentMethod || {});
      const methodsHtml = entries.length
        ? entries
          .map(
            ([k, v]) =>
              `<div class="daily-method-row"><span>${escapeHtml(k)}</span><strong>${fmt(v)}</strong></div>`
          )
          .join('')
        : '<div class="daily-method-row"><span>(Sin ventas registradas)</span><strong>—</strong></div>';
      body.innerHTML = `
        <div class="daily-stats-grid">
          <div class="daily-stat"><span class="lbl">Tickets</span><span class="val">${d.ticketCount}</span></div>
          <div class="daily-stat total wide"><span class="lbl">Total vendido</span><span class="val">${fmt(d.total)}</span></div>
        </div>
        <p class="daily-by-method-title">Por método de pago</p>
        <div class="daily-by-method">${methodsHtml}</div>`;
    } catch (err) {
      console.error(err);
      body.innerHTML =
        '<p class="daily-summary-err">No hay conexión al servidor. Ejecuta <strong>npm start</strong> en la carpeta del proyecto y abre el POS en <strong>http://localhost:3000</strong>. Si ya corre, revisa <code>MONGODB_URI</code> en <code>.env</code>.</p>';
    }
  }

  function renderCashier() {
    bindCashierSalesControls();
    loadDailySalesSummary();
    const list = $('#pending-tables-list');
    const open = Object.values(state.sessions).filter(s =>
      s.seats.some(x => x.items.length > 0)
    );

    list.innerHTML = `<h3>Cuentas abiertas <span style="color:var(--ink); margin-left:4px">(${open.length})</span></h3>` +
      (open.length === 0
        ? `<div class="pending-empty">No hay cuentas abiertas en este momento.</div>`
        : open.map(s => `
            <div class="pending-table-item ${state.activeCashierTable === s.tableId ? 'active' : ''}" data-id="${s.tableId}">
              <div class="num-circle">${s.tableId}</div>
              <div class="info">
                <div class="name">Mesa ${s.tableId}</div>
                <div class="meta">${s.guests} pers · ${minutesAgo(s.openedAt)} min · ${tableStatus(s.tableId)}${s.waiterName ? ` · ${s.waiterName}` : ''}</div>
              </div>
              <div class="amount">${fmt(tableTotal(s.tableId))}</div>
            </div>
          `).join(''));

    $$('.pending-table-item', list).forEach(it => it.addEventListener('click', () => {
      state.activeCashierTable = parseInt(it.dataset.id, 10);
      renderCashier();
    }));

    renderReceipt();
  }

  function collectOrderLinesForTable(tableId) {
    const s = state.sessions[tableId];
    if (!s) return [];
    const lines = [];
    s.seats.forEach(seat => {
      seat.items.forEach(it => {
        lines.push({ menuId: it.menuId, qty: it.qty });
      });
    });
    return lines;
  }

  /**
   * Descuenta insumos según MENU_RECIPES (recipes.js) al cobrar la cuenta.
   */
  function deductInventoryForLines(lines) {
    if (typeof MENU_RECIPES === 'undefined' || !lines.length) return;
    const usage = {};
    for (const line of lines) {
      const rec = MENU_RECIPES[line.menuId];
      if (!rec) continue;
      const q = Number(line.qty) || 0;
      if (q <= 0) continue;
      for (const row of rec) {
        usage[row.id] = (usage[row.id] || 0) + row.qty * q;
      }
    }
    const touched = [];
    for (const [id, amount] of Object.entries(usage)) {
      if (amount <= 0) continue;
      const inv = invRow(id);
      inv.stock = Math.max(0, (Number(inv.stock) || 0) - amount);
      touched.push(id);
    }
    if (touched.length) {
      fireLowStockAlarms(touched);
      saveInventoryToApi();
      updateInventoryTabBadge();
      renderInventory();
    }
  }

  function renderReceipt() {
    const area = $('#receipt-area');
    if (!state.activeCashierTable || !state.sessions[state.activeCashierTable]) {
      area.innerHTML = `
        <div class="receipt-empty">
          <div class="empty-mark">
            <svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="8" y="6" width="32" height="38" rx="2"/>
              <path d="M14 16h20M14 22h20M14 28h14"/>
            </svg>
          </div>
          <p>Selecciona una cuenta de la izquierda<br/>para procesar el cobro.</p>
        </div>`;
      return;
    }

    const s = state.sessions[state.activeCashierTable];
    const total = tableTotal(state.activeCashierTable);

    const lines = [];
    s.seats.forEach(seat => seat.items.forEach(it => {
      lines.push({ ...it, seat: seat.seatId });
    }));

    const now = new Date();
    const folio = 'MX-' + String(state.activeCashierTable).padStart(2,'0') + '-' + now.getTime().toString().slice(-5);

    area.innerHTML = `
      <div class="receipt">
        <div class="receipt-head">
          <div class="logo">
            <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
              <path d="M16 4 L26 10 L26 22 L16 28 L6 22 L6 10 Z" stroke="currentColor" stroke-width="2"/>
              <circle cx="16" cy="16" r="4" fill="currentColor"/>
            </svg>
          </div>
          <div>
            <h2>Cuenta lista para pagar</h2>
            <div class="meta">Mesa ${state.activeCashierTable} · ${s.guests} comensales · ${now.toLocaleTimeString('es-MX',{hour:'2-digit', minute:'2-digit'})} · ${folio}</div>
          </div>
        </div>

        <div class="receipt-total">
          <div class="lbl">Total a pagar</div>
          <div class="val">${fmt(total)}</div>
        </div>

        <div class="receipt-section-title">Items en la cuenta · ${lines.length} platillos</div>
        <div class="receipt-items">
          ${lines.map(it => {
            const m = dish(it.menuId);
            return `<div class="receipt-item">
              <div>
                <div class="name">${m.name}</div>
                <div class="meta">Comensal ${it.seat} · ${it.qty} × ${fmt(m.price)}</div>
              </div>
              <div class="price">${fmt(m.price * it.qty)}</div>
            </div>`;
          }).join('')}
        </div>

        <p class="receipt-tax-note">Precios con impuestos incluidos.</p>

        <div class="pay-methods">
          <div class="lbl">Método de pago</div>
          <div class="pay-method-tabs">
            ${CONFIG.paymentMethods.map(m =>
              `<button class="pay-method ${m === state.activePayMethod ? 'active' : ''}" data-pm="${m}">${m}</button>`
            ).join('')}
          </div>
        </div>

        <div class="pay-action">
          <button class="btn btn-primary" onclick="App.processPayment()">
            Procesar pago · ${fmt(total)}
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8h10M9 4l4 4-4 4"/></svg>
          </button>
        </div>
      </div>`;

    $$('.pay-method').forEach(b => b.addEventListener('click', () => {
      state.activePayMethod = b.dataset.pm;
      renderReceipt();
    }));
  }

  async function processPayment() {
    if (!state.activeCashierTable) return;
    const t = state.activeCashierTable;
    const s = state.sessions[t];
    if (!s) return;

    const lines = collectOrderLinesForTable(t);
    deductInventoryForLines(lines);

    const subtotal = tableTotal(t);
    const total = subtotal;
    const iva = 0;
    const linePayload = buildSalesLinesFromSession(s);

    let saleRecorded = true;
    try {
      const res = await fetch(`${API_BASE}/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: t,
          subtotal,
          iva,
          total,
          paymentMethod: state.activePayMethod,
          waiterName: s.waiterName || null,
          guests: s.guests,
          dayKey: localDayKeyMexico(),
          paidAt: new Date().toISOString(),
          lines: linePayload
        })
      });
      if (!res.ok) saleRecorded = false;
    } catch (err) {
      console.error(err);
      saleRecorded = false;
    }

    delete state.sessions[t];
    state.activeCashierTable = null;

    if (!saleRecorded) {
      toast(`Pago ${fmt(total)} · Mesa ${t} cerrada · no se guardó el resumen en base de datos`, 'alarm');
    } else {
      toast(`✓ Pago de ${fmt(total)} procesado · Mesa ${t} liberada`, 'success');
    }
    renderCashier();
    refreshBadges();
    updateInventoryTabBadge();
  }

  /* ---------------------------------------------------------------
     KITCHEN / KDS
     --------------------------------------------------------------- */
  function renderKitchen() {
    const grid = $('#kds-grid');
    const tickets = [];

    Object.values(state.sessions).forEach(s => {
      const sentItems = [];
      s.seats.forEach(seat => seat.items.forEach(it => {
        if (it.sent && !it.delivered) {
          sentItems.push({ ...it, seatId: seat.seatId });
        }
      }));
      if (sentItems.length === 0) return;
      const earliest = Math.min(...sentItems.map(x => x.sentAt || x.addedAt));
      const allReady = sentItems.every(it => it.status === 'ready');
      const anyPrep  = sentItems.some(it => it.status === 'preparing');
      let tStatus = 'pending';
      if (allReady)     tStatus = 'ready';
      else if (anyPrep) tStatus = 'preparing';
      tickets.push({ tableId: s.tableId, items: sentItems, earliest, status: tStatus });
    });

    tickets.sort((a, b) => a.earliest - b.earliest);

    let pending = 0, prep = 0, ready = 0;
    tickets.forEach(t => {
      if (t.status === 'pending')        pending++;
      else if (t.status === 'preparing') prep++;
      else                                ready++;
    });
    $('#kds-pending').textContent = pending;
    $('#kds-prep').textContent    = prep;
    $('#kds-ready').textContent   = ready;

    if (tickets.length === 0) {
      grid.innerHTML = `
        <div class="kds-empty">
          <div class="ico">
            <svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="24" cy="24" r="18"/>
              <path d="M24 14v10l6 4"/>
            </svg>
          </div>
          <p>No hay comandas pendientes.<br/>Las nuevas órdenes aparecerán aquí.</p>
        </div>`;
      return;
    }

    grid.innerHTML = tickets.map(t => {
      const mins = minutesAgo(t.earliest);
      const urgent = mins >= CONFIG.urgentMinutes;
      // group by seat
      const bySeat = {};
      t.items.forEach(it => {
        bySeat[it.seatId] = bySeat[it.seatId] || [];
        bySeat[it.seatId].push(it);
      });

      return `
        <div class="ticket ${t.status}">
          <div class="ticket-head">
            <div class="table-num"><span>Mesa</span>${t.tableId}</div>
            <div class="ticket-time ${urgent ? 'urgent' : ''}">${mins} min</div>
          </div>
          <div class="ticket-body">
            ${state.sessions[t.tableId]?.waiterName ? `<div class="ticket-seat-label">Mesero: ${state.sessions[t.tableId].waiterName}</div>` : ''}
            ${Object.entries(bySeat).map(([seat, items]) => `
              <div class="ticket-seat-group">
                <div class="ticket-seat-label"><span class="badge">${seat}</span> Comensal ${seat}</div>
                ${items.map(it => `
                  <div class="ticket-item">
                    <span class="qty">${it.qty}×</span>
                    <span>
                      <span class="name">${dish(it.menuId).name}</span>
                      ${dish(it.menuId).desc ? `<span class="desc">${dish(it.menuId).desc}</span>` : ''}
                    </span>
                  </div>
                `).join('')}
              </div>
            `).join('')}
          </div>
          <div class="ticket-foot">
            ${t.status === 'pending' ? `
              <button class="btn btn-purple" onclick="App.setTicketStatus(${t.tableId}, 'preparing')">Empezar →</button>
            ` : ''}
            ${t.status === 'preparing' ? `
              <button class="btn btn-primary" onclick="App.setTicketStatus(${t.tableId}, 'ready')">Marcar listo ✓</button>
            ` : ''}
            ${t.status === 'ready' ? `
              <button class="btn btn-teal" onclick="App.setTicketStatus(${t.tableId}, 'delivered')">Entregar al mesero</button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function setTicketStatus(tableId, newStatus) {
    const s = state.sessions[tableId];
    if (!s) return;
    s.seats.forEach(seat => seat.items.forEach(it => {
      if (it.sent && !it.delivered) {
        if (newStatus === 'delivered') it.delivered = true;
        else it.status = newStatus;
      }
    }));
    if (newStatus === 'preparing') toast(`Mesa ${tableId} · cocina iniciada`);
    if (newStatus === 'ready')     toast(`Mesa ${tableId} · ¡lista para servir!`, 'success');
    if (newStatus === 'delivered') toast(`Mesa ${tableId} · entregada al mesero`, 'success');
    renderKitchen();
    refreshBadges();
  }

  /* ---------------------------------------------------------------
     BADGES + CLOCK
     --------------------------------------------------------------- */
  function refreshBadges() {
    let kitchenCount = 0;
    Object.values(state.sessions).forEach(s => {
      if (s.seats.some(seat => seat.items.some(it => it.sent && !it.delivered))) kitchenCount++;
    });
    const kbadge = $('#tab-kitchen-badge');
    kbadge.textContent = kitchenCount;
    kbadge.style.display = kitchenCount > 0 ? '' : 'none';

    const openCount = Object.values(state.sessions).filter(s =>
      s.seats.some(x => x.items.length > 0)
    ).length;
    const cbadge = $('#tab-cashier-badge');
    cbadge.textContent = openCount;
    cbadge.style.display = openCount > 0 ? '' : 'none';
  }

  function tickClock() {
    const d = new Date();
    $('#clock').textContent = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }

  /* ---------------------------------------------------------------
     EVENT WIRING
     --------------------------------------------------------------- */
  async function init() {
    // role tabs
    $$('.role-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        showView(btn.dataset.view);
      });
    });

    // order tabs (menu / order)
    $$('.order-tab').forEach(t => t.addEventListener('click', e => {
      $$('.order-tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      const which = t.dataset.otab;
      $('#otab-menu').style.display  = which === 'menu' ? 'flex' : 'none';
      $('#otab-order').style.display = which === 'order' ? 'flex' : 'none';
      $('#otab-order').classList.toggle('show', which === 'order');
    }));

    // menu search
    $('#menu-search').addEventListener('input', e => {
      state.menuSearch = e.target.value;
      renderMenu();
    });

    // waiter auth
    $('#btn-waiter-session').addEventListener('click', () => {
      setAuthMode('login');
      openAuthModal();
    });
    $('#btn-waiter-logout').addEventListener('click', logoutWaiter);
    $('#auth-close').addEventListener('click', closeAuthModal);
    $('#auth-tab-login').addEventListener('click', () => setAuthMode('login'));
    $('#auth-tab-register').addEventListener('click', () => setAuthMode('register'));

    $('#auth-form-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#auth-login-name').value.trim();
      const pin = $('#auth-login-pin').value.trim();
      try {
        const waiter = await loginWaiter(name, pin);
        persistWaiter(waiter);
        closeAuthModal();
        toast(`Bienvenido ${waiter.name}`, 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('#auth-form-register').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#auth-register-name').value.trim();
      const pin = $('#auth-register-pin').value.trim();
      try {
        await registerWaiter(name, pin);
        toast('Mesero registrado. Ahora inicia sesión.', 'success');
        setAuthMode('login');
        $('#auth-login-name').value = name;
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // clock
    setInterval(tickClock, 1000);
    tickClock();

    // refresh KDS timers occasionally
    setInterval(() => {
      if ($('#view-kitchen').classList.contains('active')) renderKitchen();
      if ($('#view-waiter').classList.contains('active'))  renderFloor();
    }, 30000);

    await Promise.all([
      loadSessionsFromApi().catch(() => {
        seedDemoData();
        saveSessionsToApi();
      }),
      loadInventoryFromApi().catch(() => {
        mergeInventoryFromServer(null);
        inventoryHash = hashInventory();
      })
    ]);

    // Persistencia periódica hacia MongoDB.
    setInterval(saveSessionsToApi, 4000);
    setInterval(saveInventoryToApi, 4000);
    restoreWaiter();
    setWaiterUI();
    if (!state.waiter) openAuthModal();
    updateInventoryTabBadge();
    TableSelector.init();
    TableCombiner.init();
    renderFloor();
  }

  /* ---------------------------------------------------------------
     DEMO SEED — datos iniciales para que las pantallas se vean vivas
     --------------------------------------------------------------- */
  function seedDemoData() {
    // Mesa 5 (4 personas) — desayunos en preparación
    const s5 = ensureSession(5, 4);
    s5.openedAt = Date.now() - 24 * 60000;
    s5.seats[0].items = [
      { menuId:'h1', qty:1, sent:true, delivered:false, status:'preparing', addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 },
      { menuId:'be5',qty:1, sent:true, delivered:false, status:'ready',     addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 }
    ];
    s5.seats[1].items = [
      { menuId:'h6', qty:1, sent:true, delivered:false, status:'preparing', addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 },
      { menuId:'be1',qty:1, sent:true, delivered:false, status:'ready',     addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 }
    ];
    s5.seats[2].items = [
      { menuId:'h8', qty:1, sent:true, delivered:false, status:'preparing', addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 },
      { menuId:'be8',qty:1, sent:true, delivered:false, status:'ready',     addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 }
    ];
    s5.seats[3].items = [
      { menuId:'h12',qty:1, sent:true, delivered:false, status:'preparing', addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 },
      { menuId:'be6',qty:1, sent:true, delivered:false, status:'ready',     addedAt: Date.now()-22*60000, sentAt: Date.now()-20*60000 }
    ];

    // Mesa 8 (6 personas) — recién enviada, todo pendiente
    const s8 = ensureSession(8, 6);
    s8.openedAt = Date.now() - 6 * 60000;
    s8.seats[0].items = [{ menuId:'t1', qty:1, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];
    s8.seats[1].items = [{ menuId:'t2', qty:1, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];
    s8.seats[2].items = [{ menuId:'t4', qty:1, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];
    s8.seats[3].items = [{ menuId:'p1', qty:1, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];
    s8.seats[4].items = [{ menuId:'p5', qty:1, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];
    s8.seats[5].items = [{ menuId:'be3',qty:2, sent:true, delivered:false, status:'pending', addedAt: Date.now()-4*60000, sentAt: Date.now()-3*60000 }];

    // Mesa 11 (2 personas) — listo para pagar (todo entregado)
    const s11 = ensureSession(11, 2);
    s11.openedAt = Date.now() - 55 * 60000;
    s11.seats[0].items = [
      { menuId:'p1', qty:1, sent:true, delivered:true, status:'ready', addedAt: Date.now()-50*60000, sentAt: Date.now()-48*60000 },
      { menuId:'be8',qty:1, sent:true, delivered:true, status:'ready', addedAt: Date.now()-50*60000, sentAt: Date.now()-48*60000 }
    ];
    s11.seats[1].items = [
      { menuId:'to3',qty:1, sent:true, delivered:true, status:'ready', addedAt: Date.now()-50*60000, sentAt: Date.now()-48*60000 },
      { menuId:'be3',qty:1, sent:true, delivered:true, status:'ready', addedAt: Date.now()-50*60000, sentAt: Date.now()-48*60000 }
    ];

    // Mesa 2 (4 personas) — apenas tomando orden, sin enviar
    const s2 = ensureSession(2, 4);
    s2.openedAt = Date.now() - 3 * 60000;
    s2.seats[0].items = [
      { menuId:'h2', qty:1, sent:false, delivered:false, addedAt: Date.now()-1*60000 }
    ];
    s2.seats[1].items = [
      { menuId:'h9', qty:2, sent:false, delivered:false, addedAt: Date.now()-1*60000 }
    ];
  }

  /* ---------------------------------------------------------------
     PUBLIC API
     --------------------------------------------------------------- */
  return {
    init,
    showView, goWaiter, openTable, combineTables,
    changeQty, clearPendingOrders, sendToKitchen,
    processPayment, setTicketStatus,
    adjustStock,
    _hasSession: (tableId) => !!state.sessions[tableId]
  };

})();

// Auto-init
document.addEventListener('DOMContentLoaded', App.init);
