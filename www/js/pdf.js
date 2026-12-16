/* ============ js/pdf.js ============ */
App.PDF = (function () {
  const U = App.U, S = App.Store, B = App.Balances;

  function share(custId) {
    const c = S.byId(custId);
    if (!c) return;

    const bal = B.compute(c);
    const rows = B.timeline(c).slice().reverse();
    const openSaudas = B.openSaudas(c);

    let h = '<div class="print-doc">';
    h += '<h1>Billion Ledger</h1>';
    h += '<div class="p-sub">CUSTOMER STATEMENT</div>';
    h += '<div class="p-cust">' + U.esc(c.name) + '</div>';
    h += '<div style="font-size:11px;color:#555;margin-bottom:12px">Generated: ' + U.nowStamp() + '</div>';

    /* balances */
    h += '<h2>Balances</h2>';
    h += '<table><tr><th>Account</th><th style="text-align:right">Balance</th></tr>';
    h += row('Gold — MCX', U.w3(bal.gold.mcx) + ' g');
    h += row('Gold — Premium', U.w3(bal.gold.premium) + ' g');
    h += row('Gold — Weight Only', U.w3(bal.gold.weight) + ' g');
    h += row('<b>Total Gold</b>', U.w3(bal.gold.total) + ' g');
    h += row('Silver — MCX', U.w3(bal.silver.mcx) + ' g');
    h += row('Silver — Premium', U.w3(bal.silver.premium) + ' g');
    h += row('Silver — Weight Only', U.w3(bal.silver.weight) + ' g');
    h += row('<b>Total Silver</b>', U.w3(bal.silver.total) + ' g');
    h += row('Cash Account', '₹' + Math.abs(bal.cash).toLocaleString('en-IN') + ' ' + (bal.cash >= 0 ? 'Cr' : 'Dr'));
    h += row('Bank Account', '₹' + Math.abs(bal.bank).toLocaleString('en-IN') + ' ' + (bal.bank >= 0 ? 'Cr' : 'Dr'));
    h += row('<b>Total Cash + Bank</b>', '₹' + Math.abs(bal.totalCash).toLocaleString('en-IN') + ' ' + (bal.totalCash >= 0 ? 'Cr' : 'Dr'));
    h += '</table>';

    /* pending sauda */
    if (openSaudas.length) {
      h += '<h2>Pending Sauda</h2>';
      h += '<table><tr><th>Date</th><th>Action</th><th>Metal</th><th style="text-align:right">Bhav</th>' +
        '<th style="text-align:right">Weight</th><th style="text-align:right">Pending</th></tr>';
      openSaudas.forEach(function (s) {
        h += '<tr><td>' + U.fmtDate(s.date) + '</td><td>' + U.capitalize(s.action) + '</td><td>' +
          U.capitalize(s.metal) + '</td><td class="num">₹' + U.money(s.bhav) + '</td><td class="num">' +
          U.w3(s.weight) + ' g</td><td class="num">' + U.w3(s.pendingWeight) + ' g</td></tr>';
      });
      h += '</table>';
    }

    /* entries */
    h += '<h2>All Entries (' + rows.length + ')</h2>';
    h += '<table><tr><th>Date</th><th>Particulars</th><th style="text-align:right">Amount / Weight</th></tr>';
    rows.forEach(function (r) {
      const e = r.entry;
      h += '<tr><td>' + U.fmtDate(e.date) + '</td><td>' + describe(e) + '</td><td class="num">' + valueOf(e) + '</td></tr>';
    });
    h += '</table>';

    h += '</div>';

    function row(k, v) {
      return '<tr><td>' + k + '</td><td class="num">' + v + '</td></tr>';
    }
    function describe(e) {
      if (e.kind === 'stock') return 'Stock ' + U.capitalize(e.action) + ' — ' + U.capitalize(e.metal) +
        ' (' + e.entryType.toUpperCase() + ') ' + U.w3(e.weight) + 'g @ ' + Number(e.purity).toFixed(2);
      if (e.kind === 'roundoff') return 'Round-off — ' + e.stockType.toUpperCase() + ' ' + U.capitalize(e.metal) +
        ' ' + U.w3(e.weight) + 'g';
      if (e.kind === 'cash') return 'Cash — ' + (e.dir > 0 ? 'Customer Paid' : 'Customer Received') +
        ' (' + (e.txnType === 'bank' ? 'Bank' : 'Cash') + ')';
      if (e.kind === 'sauda-paid') return 'Sauda Paid — ' + U.capitalize(e.metal) + ' ' + U.w3(e.weight) + 'g';
      if (e.kind === 'sauda-settle') return 'Sauda Settle — ' + U.capitalize(e.metal) + ' ' + U.w3(e.weight) + 'g';
      if (e.kind === 'sauda-exchange') return 'Sauda Exchange — ' + U.capitalize(e.metal) + ' ' + U.w3(e.weight) + 'g';
      return '';
    }
    function valueOf(e) {
      if (e.kind === 'stock' || e.kind === 'sauda-paid') return '₹' + U.money(e.amount);
      if (e.kind === 'roundoff') return '₹' + U.money(e.amount) + ' (' + U.w3(e.weight) + 'g)';
      if (e.kind === 'cash') return '₹' + U.money(e.amount) + ' ' + (e.dir > 0 ? 'Cr' : 'Dr');
      if (e.kind === 'sauda-settle' || e.kind === 'sauda-exchange') {
        const v = e.cashDelta || 0;
        return '₹' + U.money(v) + ' ' + (v >= 0 ? 'Cr' : 'Dr');
      }
      return '';
    }

    const area = document.getElementById('print-area');
    area.innerHTML = h;
    document.body.classList.add('printing');

    // Android: create a real PDF file and open the native Android share sheet.
    // Chrome/browser: preserve the original print-to-PDF workflow.
    if (window.NativeBridge && window.NativeBridge.isNative) {
      const safeName = String(c.name || 'customer').replace(/[^a-z0-9_-]+/gi, '-');
      const filename = 'Billion-Ledger-' + safeName + '-' + U.todayISO() + '.pdf';
      area.style.display = 'block';
      window.NativeBridge.sharePdf(area, filename)
        .catch(function (err) {
          console.error('PDF share failed:', err);
          U.toast('PDF sharing failed', 'err');
        })
        .finally(function () {
          area.style.display = '';
          document.body.classList.remove('printing');
        });
      return;
    }

    setTimeout(function () {
      window.print();
      setTimeout(function () { document.body.classList.remove('printing'); }, 400);
    }, 60);
  }

  return { share: share };
})();