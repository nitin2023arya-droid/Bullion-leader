/* ============ js/stockEntry.js ============ */
App.StockEntry = (function () {
  const U = App.U, C = App.Calc, S = App.Store, UI = App.UI;
  let custId = null;
  let editEntry = null;
  let blocks = [];
  let bodyEl = null;

  function blankBlock() {
    return {
      entryType: 'cash', txnType: 'cash', action: 'sale',
      metal: 'gold', mType: 'pure',
      weight: '', purity: '99.5', mcx: '', premium: '',
      date: U.todayISO(), notes: ''
    };
  }

  function blockHTML(b, i, count) {
    return '' +
      '<div class="entry-block" data-idx="' + i + '">' +
        '<div class="block-head">' +
          '<span class="block-title">Entry ' + (i + 1) + '</span>' +
          '<div class="block-head-actions">' +
            '<button type="button" class="btn-mini" data-reset="' + i + '">Reset</button>' +
            (count > 1 ? '<button type="button" class="btn-icon danger" data-remove="' + i + '">✕</button>' : '') +
          '</div>' +
        '</div>' +

        '<div class="fgroup"><label class="flabel">Entry Type</label>' +
          UI.radio('entryType', [
            { v: 'cash', t: 'Cash' }, { v: 'mcx', t: 'MCX' },
            { v: 'premium', t: 'Premium' }, { v: 'weight', t: 'Weight' }
          ], b.entryType) + '</div>' +

        '<div class="fgroup"><label class="flabel">Transaction</label>' +
          UI.radio('txnType', [{ v: 'cash', t: 'Cash' }, { v: 'bank', t: 'Bank' }], b.txnType) + '</div>' +

        '<div class="fgroup"><label class="flabel">Action</label>' +
          UI.radio('action', [{ v: 'sale', t: 'Sale' }, { v: 'purchase', t: 'Purchase' }], b.action) + '</div>' +

        '<div class="fgroup"><label class="flabel">Metal</label>' +
          UI.radio('metal', [{ v: 'gold', t: 'Gold' }, { v: 'silver', t: 'Silver' }], b.metal) + '</div>' +

        '<div class="fgroup"><label class="flabel">Metal Type</label>' +
          UI.radio('mType', [{ v: 'pure', t: 'Pure' }, { v: 'impure', t: 'Impure' }], b.mType) + '</div>' +

        '<div class="frow">' +
          '<div class="ffield"><label>Weight (g)</label>' +
            '<input type="number" inputmode="decimal" step="0.001" data-f="weight" value="' + b.weight + '"></div>' +
          '<div class="ffield"><label>Purity</label>' +
            '<input type="number" inputmode="decimal" step="0.01" data-f="purity" value="' + b.purity + '"></div>' +
          '<div class="ffield ro"><label>Fine Wt</label>' +
            '<div class="ro-val" data-c="fine">0.000</div></div>' +
        '</div>' +

        '<div class="frow">' +
          '<div class="ffield"><label>MCX</label>' +
            '<input type="number" inputmode="numeric" step="1" data-f="mcx" value="' + b.mcx + '"></div>' +
          '<div class="ffield"><label>Premium</label>' +
            '<input type="number" inputmode="numeric" step="1" data-f="premium" value="' + b.premium + '"></div>' +
          '<div class="ffield ro"><label>Bhav</label>' +
            '<div class="ro-val" data-c="bhav">—</div></div>' +
        '</div>' +

        '<div class="frow">' +
          '<div class="ffield wide ro"><label>Amount</label>' +
            '<div class="ro-val big" data-c="amount">₹0</div></div>' +
        '</div>' +

        '<div class="frow">' +
          '<div class="ffield"><label>Date</label>' +
            '<input type="date" data-f="date" value="' + b.date + '"></div>' +
          '<div class="ffield wide"><label>Notes</label>' +
            '<input type="text" data-f="notes" value="' + U.esc(b.notes) + '" placeholder="Optional"></div>' +
        '</div>' +
      '</div>';
  }

  /* Snapshot the DOM back into blocks[] BEFORE any mutation of blocks[]
     (add, remove, reset). Without this, renderBlocks() rebuilds every
     block from the stale array and the user's typed values are lost. */
  function syncBlocksFromDOM() {
    if (!bodyEl) return;
    const blockEls = U.$$('.entry-block', bodyEl);
    if (blockEls.length !== blocks.length) return;   /* guard against drift */
    blockEls.forEach(function (el, i) {
      blocks[i].entryType = UI.radioValue(el, 'entryType') || blocks[i].entryType;
      blocks[i].txnType   = UI.radioValue(el, 'txnType')   || blocks[i].txnType;
      blocks[i].action    = UI.radioValue(el, 'action')    || blocks[i].action;
      blocks[i].metal     = UI.radioValue(el, 'metal')     || blocks[i].metal;
      blocks[i].mType     = UI.radioValue(el, 'mType')     || blocks[i].mType;
      /* Raw .value strings — NOT U.num() — so an emptied field stays
         empty instead of snapping back to "0" after re-render. */
      blocks[i].weight  = el.querySelector('[data-f="weight"]').value;
      blocks[i].purity  = el.querySelector('[data-f="purity"]').value;
      blocks[i].mcx     = el.querySelector('[data-f="mcx"]').value;
      blocks[i].premium = el.querySelector('[data-f="premium"]').value;
      blocks[i].date    = el.querySelector('[data-f="date"]').value;
      blocks[i].notes   = el.querySelector('[data-f="notes"]').value;
    });
  }

  function renderBlocks() {
    const wrap = bodyEl.querySelector('#stock-blocks');
    wrap.innerHTML = blocks.map(function (b, i) {
      return blockHTML(b, i, blocks.length);
    }).join('');
    recalcAll();
  }

  function recalcBlock(el) {
    const entryType = UI.radioValue(el, 'entryType');
    const metal = UI.radioValue(el, 'metal');
    const mType = UI.radioValue(el, 'mType');

    const wEl = el.querySelector('[data-f="weight"]');
    const pEl = el.querySelector('[data-f="purity"]');
    const mcxEl = el.querySelector('[data-f="mcx"]');
    const prEl = el.querySelector('[data-f="premium"]');

    mcxEl.disabled = (entryType === 'premium' || entryType === 'weight');
    prEl.disabled  = (entryType === 'mcx'     || entryType === 'weight');

    const weight  = U.num(wEl.value);
    const purity  = U.num(pEl.value);
    const mcx     = U.num(mcxEl.value);
    const premium = U.num(prEl.value);

    const fine = C.fineWeight(metal, mType, weight, purity);
    let bhavVal = 0, amt = 0;

    if (entryType === 'cash') {
      bhavVal = C.bhav(mcx, premium);
      amt = C.amount(fine, bhavVal, metal);
    } else if (entryType === 'mcx') {
      bhavVal = mcx;
      amt = C.amount(fine, mcx, metal);
    } else if (entryType === 'premium') {
      bhavVal = premium;
      amt = C.amount(fine, premium, metal);
    }

    el.querySelector('[data-c="fine"]').textContent = U.w3(fine);
    el.querySelector('[data-c="bhav"]').textContent = bhavVal ? '₹' + U.money(bhavVal) : '—';
    el.querySelector('[data-c="amount"]').textContent = '₹' + U.money(amt);

    el._calc = { fine: fine, bhav: bhavVal, amount: amt };
  }

  function recalcAll() {
    const blockEls = U.$$('.entry-block', bodyEl);
    let saleFine = 0, purchFine = 0, saleAmt = 0, purchAmt = 0;

    blockEls.forEach(function (el) {
      recalcBlock(el);
      if (!el._calc) return;

      /* sale = +1, purchase = -1  →  matches Balances.applyOne */
      if (UI.radioValue(el, 'action') === 'sale') {
        saleFine += el._calc.fine;
        saleAmt  += el._calc.amount;
      } else {
        purchFine += el._calc.fine;
        purchAmt  += el._calc.amount;
      }
    });

    const netFine = saleFine - purchFine;
    const netAmt  = saleAmt  - purchAmt;

    /* innerHTML — U.signed / U.signedMoney emit <span class="cr|dr|zero">. */
    bodyEl.querySelector('#tot-fine').innerHTML = U.signed(netFine, { unit: 'g' });
    bodyEl.querySelector('#tot-amt').innerHTML  = U.signedMoney(netAmt);

    /* Read-only breakdown sub-line. Plain text → textContent. */
    bodyEl.querySelector('#tot-fine-sub').textContent =
      'Sale ' + U.w3(saleFine) + ' · Purchase ' + U.w3(purchFine);
    bodyEl.querySelector('#tot-amt-sub').textContent =
      'Sale ₹' + U.money(saleAmt) + ' · Purchase ₹' + U.money(purchAmt);
  }

  function readBlock(el) {
    return {
      entryType: UI.radioValue(el, 'entryType'),
      txnType: UI.radioValue(el, 'txnType'),
      action: UI.radioValue(el, 'action'),
      metal: UI.radioValue(el, 'metal'),
      mType: UI.radioValue(el, 'mType'),
      weight: U.num(el.querySelector('[data-f="weight"]').value),
      purity: U.num(el.querySelector('[data-f="purity"]').value),
      mcx: U.num(el.querySelector('[data-f="mcx"]').value),
      premium: U.num(el.querySelector('[data-f="premium"]').value),
      date: el.querySelector('[data-f="date"]').value || U.todayISO(),
      notes: el.querySelector('[data-f="notes"]').value.trim()
    };
  }

  function open(cId, entry) {
    custId = cId;
    editEntry = entry || null;
    blocks = [];

    if (editEntry) {
      blocks.push({
        entryType: editEntry.entryType, txnType: editEntry.txnType,
        action: editEntry.action, metal: editEntry.metal, mType: editEntry.mType,
        weight: editEntry.weight, purity: editEntry.purity,
        mcx: editEntry.mcx, premium: editEntry.premium,
        date: editEntry.date, notes: editEntry.notes || ''
      });
    } else {
      blocks.push(blankBlock());
    }

    UI.openModal({
      title: editEntry ? 'Edit Stock Entry' : 'New Stock Entry',
      content:
        '<div id="stock-blocks"></div>' +
        (editEntry ? '' : '<button type="button" class="block-add" id="add-block">+ Add Entry</button>'),
      footer:
        '<div class="form-totals">' +
          '<div>Total Fine Weight' +
            '<b id="tot-fine">0.000 g</b>' +
            '<span class="tot-sub" id="tot-fine-sub">Sale 0.000 · Purchase 0.000</span>' +
          '</div>' +
          '<div>Total Amount' +
            '<b id="tot-amt">₹0</b>' +
            '<span class="tot-sub" id="tot-amt-sub">Sale ₹0 · Purchase ₹0</span>' +
          '</div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button type="button" class="btn-ghost" data-close>Cancel</button>' +
          '<button type="button" class="btn-ghost" id="btn-reset">Reset</button>' +
          '<button type="button" class="btn-primary" id="btn-submit">Submit Entry</button>' +
        '</div>',
      onMount: function (body) {
        /* bodyEl points to the whole .modal so querySelector reaches
           BOTH body content (#stock-blocks) AND footer (#tot-fine, #btn-submit). */
        bodyEl = body.closest('.modal');
        renderBlocks();

        const wrap = bodyEl.querySelector('#stock-blocks');
        wrap.addEventListener('input', function (e) {
          if (e.target.matches('[data-f]')) recalcAll();
        });
        wrap.addEventListener('radiochange', function (e) {
          const el = e.target.closest('.entry-block');
          const name = e.target.dataset.radio;
          if (name === 'metal' || name === 'mType') {
            const metal = UI.radioValue(el, 'metal');
            el.querySelector('[data-f="purity"]').value = metal === 'silver' ? '100' : '99.5';
          }
          recalcAll();
        });
        wrap.addEventListener('click', function (e) {
          /* Per-block Reset — full blank of this block only, other blocks preserved */
          const resetBtn = e.target.closest('[data-reset]');
          if (resetBtn) {
            syncBlocksFromDOM();
            blocks[parseInt(resetBtn.dataset.reset, 10)] = blankBlock();
            renderBlocks();
            return;
          }
          /* Remove block */
          const rmBtn = e.target.closest('[data-remove]');
          if (rmBtn) {
            syncBlocksFromDOM();
            blocks.splice(parseInt(rmBtn.dataset.remove, 10), 1);
            renderBlocks();
          }
        });

        const addBtn = bodyEl.querySelector('#add-block');
        if (addBtn) addBtn.addEventListener('click', function () {
          syncBlocksFromDOM();
          blocks.push(blankBlock());
          renderBlocks();
        });

        /* Footer Reset — wipes to a single blank block.
           Works in edit mode too (edit mode has 1 block → same as per-block reset). */
        bodyEl.querySelector('#btn-reset').addEventListener('click', function () {
          blocks = [blankBlock()];
          renderBlocks();
        });

        bodyEl.querySelector('#btn-submit').addEventListener('click', submit);
      }
    });
  }

  function submit() {
    const blockEls = U.$$('.entry-block', bodyEl);
    const out = [];

    for (let i = 0; i < blockEls.length; i++) {
      const el = blockEls[i];
      const d = readBlock(el);

      if (!(d.weight > 0)) { U.toast('Entry ' + (i + 1) + ': weight required', 'err'); return; }
      if (!(d.purity > 0)) { U.toast('Entry ' + (i + 1) + ': purity required', 'err'); return; }
      if (d.entryType === 'cash' && !(d.mcx + d.premium > 0)) {
        U.toast('Entry ' + (i + 1) + ': enter MCX / Premium', 'err'); return;
      }
      if (d.entryType === 'mcx' && !(d.mcx > 0)) {
        U.toast('Entry ' + (i + 1) + ': enter MCX', 'err'); return;
      }
      if (d.entryType === 'premium' && !(d.premium > 0)) {
        U.toast('Entry ' + (i + 1) + ': enter Premium', 'err'); return;
      }

      const fine = C.fineWeight(d.metal, d.mType, d.weight, d.purity);
      let bhavVal = 0, amt = 0;
      if (d.entryType === 'cash') {
        bhavVal = C.bhav(d.mcx, d.premium);
        amt = C.amount(fine, bhavVal, d.metal);
      } else if (d.entryType === 'mcx') {
        bhavVal = d.mcx; amt = C.amount(fine, d.mcx, d.metal);
      } else if (d.entryType === 'premium') {
        bhavVal = d.premium; amt = C.amount(fine, d.premium, d.metal);
      }

      out.push({
        kind: 'stock',
        entryType: d.entryType, txnType: d.txnType, action: d.action,
        metal: d.metal, mType: d.mType,
        weight: C.r3(d.weight), purity: d.purity, fineWeight: fine,
        mcx: d.mcx, premium: d.premium, bhav: bhavVal, amount: amt,
        date: d.date, notes: d.notes
      });
    }

    if (editEntry) {
      S.updateEntry(custId, editEntry.id, out[0]);
    } else {
      out.forEach(function (e) { S.addEntry(custId, e); });
    }

    UI.closeModal();
    App.Detail.refresh();
    U.toast('Stock entry saved', 'ok');
  }

  return { open: open };
})();