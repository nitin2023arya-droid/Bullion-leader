/* ============ js/exportImport.js ============ */
App.ExportImport = (function () {
  const U = App.U, S = App.Store, UI = App.UI;

  function init() {
    document.getElementById('btn-export').addEventListener('click', exportData);
    document.getElementById('btn-import').addEventListener('click', function () {
      document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', importData);
  }

  async function exportData() {
    try {
      const json = S.exportJSON();
      const filename = 'bullion-ledger-' + U.todayISO() + '.json';

      // On Android, use the native share sheet so the user can choose
      // where to save or send the backup. Keep browser download as fallback.
      if (window.NativeBridge && window.NativeBridge.isNative) {
        await window.NativeBridge.shareTextFile(filename, json, 'application/json');
        U.toast('Backup ready to share', 'ok');
        return;
      }

      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      U.toast('Backup exported', 'ok');
    } catch (e) {
      console.error('JSON export failed:', e);
      U.toast('Export failed', 'err');
    }
  }

  function importData(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
      let obj;
      try { obj = JSON.parse(reader.result); }
      catch (err) { U.toast('Invalid JSON file', 'err'); return; }

      if (!obj || !Array.isArray(obj.customers)) {
        U.toast('Invalid backup file', 'err'); return;
      }

      UI.confirmBox(
        'Import ' + obj.customers.length + ' customer(s)? This will REPLACE all current data.',
        function () {
          try {
            S.importJSON(obj);
            App.Home.render();
            U.toast('Data imported', 'ok');
            App.Router.show('home');
          } catch (err) { U.toast('Import failed', 'err'); }
        },
        { title: 'Import Backup', okText: 'Import' }
      );
    };
    reader.readAsText(file);
  }

  return { init: init };
})();
