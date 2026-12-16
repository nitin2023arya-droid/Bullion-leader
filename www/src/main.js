// Native bridge is initialized before the existing ledger scripts.
import './native.js';

// Keep the original application modules and their execution order unchanged.
import '../js/utils.js';
import '../js/calc.js';
import '../js/store.js';
import '../js/balances.js';
import '../js/ui.js';
import '../js/router.js';
import '../js/customers.js';
import '../js/customerDetail.js';
import '../js/ledger.js';
import '../js/stockEntry.js';
import '../js/roundOffEntry.js';
import '../js/cashEntry.js';
import '../js/sauda.js';
import '../js/saudaActions.js';
import '../js/exportImport.js';
import '../js/pdf.js';
import '../js/app.js';
