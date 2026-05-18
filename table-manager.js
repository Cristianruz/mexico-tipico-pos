/* =============================================================
   table-manager.js — TableSelector + TableCombiner
   ============================================================= */

const TableSelector = (() => {

  function open(tableId) {
    const tbl = TABLES.find(t => t.id === tableId);
    if (!tbl) return;

    const isOccupied = App._hasSession(tableId);
    const modal        = document.getElementById('table-selector-modal');
    const titleEl      = document.getElementById('ts-title');
    const seatSection  = document.getElementById('ts-seat-section');
    const seatGrid     = document.getElementById('ts-seat-grid');
    const occupiedSec  = document.getElementById('ts-occupied-section');
    const gotoBtn      = document.getElementById('ts-goto-btn');
    const combineSec   = document.getElementById('ts-combine-section');
    const combineList  = document.getElementById('ts-combine-list');

    if (isOccupied) {
      titleEl.textContent = `Mesa ${tableId} · Ocupada`;
      seatSection.style.display  = 'none';
      occupiedSec.style.display  = '';
      gotoBtn.onclick = () => { close(); App.openTable(tableId); };
    } else {
      titleEl.textContent = `Mesa ${tableId} · ¿Cuántos comensales?`;
      seatSection.style.display  = '';
      occupiedSec.style.display  = 'none';

      seatGrid.innerHTML = '';
      for (let i = 1; i <= 8; i++) {
        const btn = document.createElement('button');
        btn.className = 'ts-seat-btn';
        btn.textContent = i;
        btn.setAttribute('aria-label', `${i} comensales`);
        btn.addEventListener('click', () => { close(); App.openTable(tableId, i); });
        seatGrid.appendChild(btn);
      }
    }

    // Combine section: only when current table is occupied and other occupied tables exist
    const othersOccupied = TABLES.filter(t => t.id !== tableId && App._hasSession(t.id));
    if (isOccupied && othersOccupied.length > 0) {
      combineSec.style.display = '';
      combineList.innerHTML = '';
      othersOccupied.forEach(t => {
        const btn = document.createElement('button');
        btn.className = 'ts-combine-btn';
        btn.textContent = `Mesa ${t.id}`;
        btn.addEventListener('click', () => { close(); TableCombiner.open(tableId, t.id); });
        combineList.appendChild(btn);
      });
    } else {
      combineSec.style.display = 'none';
    }

    modal.style.display = 'grid';
  }

  function close() {
    const modal = document.getElementById('table-selector-modal');
    if (modal) modal.style.display = 'none';
  }

  function init() {
    const backdrop = document.getElementById('table-selector-modal');
    const closeBtn  = document.getElementById('ts-close');
    if (closeBtn)  closeBtn.addEventListener('click', close);
    if (backdrop)  backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
  }

  return { init, open };
})();


const TableCombiner = (() => {
  let _t1 = null;
  let _t2 = null;

  function open(tableId1, tableId2) {
    _t1 = tableId1;
    _t2 = tableId2;
    const modal   = document.getElementById('table-combiner-modal');
    const titleEl = document.getElementById('tc-title');
    if (titleEl) titleEl.textContent = `Combinar Mesa ${tableId1} con Mesa ${tableId2}`;
    if (modal)   modal.style.display = 'grid';
  }

  function confirm() {
    if (_t1 !== null && _t2 !== null) App.combineTables(_t1, _t2);
    close();
  }

  function close() {
    const modal = document.getElementById('table-combiner-modal');
    if (modal) modal.style.display = 'none';
    _t1 = null;
    _t2 = null;
  }

  function init() {
    const backdrop  = document.getElementById('table-combiner-modal');
    const closeBtn  = document.getElementById('tc-close');
    const cancelBtn = document.getElementById('tc-cancel');
    const confirmBtn = document.getElementById('tc-confirm');
    if (closeBtn)   closeBtn.addEventListener('click', close);
    if (cancelBtn)  cancelBtn.addEventListener('click', close);
    if (confirmBtn) confirmBtn.addEventListener('click', confirm);
    if (backdrop)   backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
  }

  return { init, open };
})();


function showToast(msg, type = 'info') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    el.style.transition = '.3s';
  }, 2400);
  setTimeout(() => el.remove(), 2800);
}
