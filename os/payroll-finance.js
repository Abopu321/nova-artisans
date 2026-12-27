/*
 * NOVA OS — Payroll + Finance (Phase 3)
 *
 * Standalone snippet. Integration examples:
 *
 *   Payroll: () => renderPayrollFinance(firebase.database(), 'Payroll')
 *   Finance: () => renderPayrollFinance(firebase.database(), 'Finance')
 *
 * `db` may be:
 *   - firebase.database()
 *   - firebase.database().ref()          (root reference)
 *   - firebase.database().ref('novaos')  (novaos reference)
 *
 * With no page argument, both sections are returned. With an HTMLElement as
 * the second argument, both sections are rendered into that element and a
 * cleanup function is returned.
 *
 * Data written:
 *   novaos/payroll      { agent, amount, signedAmount, reason, type, at }
 *   novaos/transactions { type, amount, signedAmount, note, at }
 *   novaos/activity     best-effort audit entries for both forms
 */
(function (global) {
  'use strict';

  var AGENTS = [
    'AVYA', 'FORGE', 'PIXEL', 'NOVA', 'MAYA OPS',
    'BACKEND', 'CRAFT', 'SENTINEL', 'AUDITOR', 'DEPLOY'
  ];

  var activeBindings = Object.create(null);
  var instanceCounter = 0;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch];
    });
  }

  function novaosRef(db) {
    if (!db) throw new Error('renderPayrollFinance(db): db is required');

    // firebase.database() instance.
    if (typeof db.ref === 'function') return db.ref('novaos');

    // A Realtime Database reference.
    if (typeof db.child === 'function') {
      if (db.key === 'novaos') return db;
      if ((db.key === 'payroll' || db.key === 'transactions') && db.parent) {
        return db.parent;
      }
      return db.child('novaos');
    }

    throw new Error('renderPayrollFinance(db): unsupported db argument');
  }

  function amountOf(entry) {
    var amount = Math.abs(Number(entry && entry.amount));
    return Number.isFinite(amount) ? amount : 0;
  }

  function signedPayroll(entry) {
    return entry && entry.type === 'deduction' ? -amountOf(entry) : amountOf(entry);
  }

  function signedTransaction(entry) {
    return entry && entry.type === 'expense' ? -amountOf(entry) : amountOf(entry);
  }

  function entriesFromSnapshot(snapshot) {
    var value = snapshot && typeof snapshot.val === 'function' ? snapshot.val() : null;
    if (!value || typeof value !== 'object') return [];
    return Object.keys(value).map(function (id) {
      var entry = value[id] && typeof value[id] === 'object' ? value[id] : {};
      return Object.assign({ id: id }, entry);
    }).sort(function (a, b) {
      return (Number(b.at) || 0) - (Number(a.at) || 0);
    });
  }

  function formatNumber(value, decimals) {
    return Number(value || 0).toLocaleString('en-US', {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals || 0
    });
  }

  function formatMoney(value) {
    var sign = value < 0 ? '-' : '';
    return sign + '৳' + formatNumber(Math.abs(value), 2);
  }

  function formatDate(at) {
    var time = Number(at);
    if (!Number.isFinite(time) || time <= 0) return '—';
    return new Date(time).toLocaleString([], {
      day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function payrollHTML(id) {
    var options = AGENTS.map(function (agent) {
      return '<option value="' + esc(agent) + '">' + esc(agent) + '</option>';
    }).join('');

    return '' +
      '<div class="pf-payroll" id="' + id + '-payroll">' +
        '<form class="form" id="' + id + '-payroll-form">' +
          '<select name="agent" aria-label="Agent" required>' + options + '</select>' +
          '<input name="amount" type="number" min="1" step="1" inputmode="numeric" ' +
            'placeholder="Tokens" aria-label="Token amount" required>' +
          '<input name="reason" type="text" maxlength="160" ' +
            'placeholder="Reason" aria-label="Reason" required>' +
          '<select name="type" aria-label="Entry type" required>' +
            '<option value="credit">Credit</option>' +
            '<option value="deduction">Deduction</option>' +
          '</select>' +
          '<button type="submit">Add entry</button>' +
        '</form>' +
        '<p id="' + id + '-payroll-status" role="status" ' +
          'style="color:var(--mut);font-size:13px;margin:-6px 0 16px"></p>' +
        '<div class="kpis">' +
          '<div class="kpi"><span>Total credited</span>' +
            '<b id="' + id + '-payroll-credits">0</b><p>All token credits</p></div>' +
          '<div class="kpi"><span>Total deducted</span>' +
            '<b id="' + id + '-payroll-deductions">0</b><p>All token deductions</p></div>' +
          '<div class="kpi"><span>Net tokens</span>' +
            '<b id="' + id + '-payroll-net">0</b><p>Credits minus deductions</p></div>' +
        '</div>' +
        '<div class="grid">' +
          '<div class="card"><h3>Agent balances</h3>' +
            '<div id="' + id + '-payroll-balances"><div class="row"><span>Loading…</span></div></div>' +
          '</div>' +
          '<div class="card"><h3>Payroll ledger</h3>' +
            '<div id="' + id + '-payroll-list"><div class="row"><span>Loading…</span></div></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function financeHTML(id) {
    return '' +
      '<div class="pf-finance" id="' + id + '-finance">' +
        '<form class="form" id="' + id + '-finance-form">' +
          '<select name="type" aria-label="Transaction type" required>' +
            '<option value="revenue">Revenue</option>' +
            '<option value="expense">Expense</option>' +
          '</select>' +
          '<input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" ' +
            'placeholder="Amount (৳)" aria-label="Amount in taka" required>' +
          '<input name="note" type="text" maxlength="200" ' +
            'placeholder="Note" aria-label="Note" required>' +
          '<button type="submit">Add transaction</button>' +
        '</form>' +
        '<p id="' + id + '-finance-status" role="status" ' +
          'style="color:var(--mut);font-size:13px;margin:-6px 0 16px"></p>' +
        '<div class="kpis">' +
          '<div class="kpi"><span>Revenue</span>' +
            '<b id="' + id + '-finance-revenue">৳0.00</b><p>Total income</p></div>' +
          '<div class="kpi"><span>Expenses</span>' +
            '<b id="' + id + '-finance-expenses">৳0.00</b><p>Total spending</p></div>' +
          '<div class="kpi"><span>Net</span>' +
            '<b id="' + id + '-finance-net">৳0.00</b><p>Revenue minus expenses</p></div>' +
        '</div>' +
        '<div class="card"><h3>Transactions</h3>' +
          '<div id="' + id + '-finance-list"><div class="row"><span>Loading…</span></div></div>' +
        '</div>' +
      '</div>';
  }

  function setStatus(el, message, isError) {
    if (!el) return;
    el.textContent = message || '';
    el.style.color = isError ? 'var(--red)' : 'var(--mut)';
  }

  function logActivity(root, text) {
    // Audit logging must never block the actual payroll/finance write.
    try {
      root.child('activity').push({ text: text, at: Date.now() }).catch(function () {});
    } catch (e) { /* ignore */ }
  }

  function bindPayroll(root, id) {
    var form = document.getElementById(id + '-payroll-form');
    if (!form || form.dataset.pfBound) return null;
    form.dataset.pfBound = '1';

    var status = document.getElementById(id + '-payroll-status');
    var creditsEl = document.getElementById(id + '-payroll-credits');
    var deductionsEl = document.getElementById(id + '-payroll-deductions');
    var netEl = document.getElementById(id + '-payroll-net');
    var balancesEl = document.getElementById(id + '-payroll-balances');
    var listEl = document.getElementById(id + '-payroll-list');
    var ref = root.child('payroll');

    function render(snapshot) {
      var entries = entriesFromSnapshot(snapshot);
      var credits = 0;
      var deductions = 0;
      var balances = Object.create(null);

      entries.forEach(function (entry) {
        var signed = signedPayroll(entry);
        if (signed >= 0) credits += signed;
        else deductions += Math.abs(signed);
        var agent = String(entry.agent || 'Unknown');
        balances[agent] = (balances[agent] || 0) + signed;
      });

      if (creditsEl) creditsEl.textContent = formatNumber(credits);
      if (deductionsEl) deductionsEl.textContent = formatNumber(deductions);
      if (netEl) netEl.textContent = formatNumber(credits - deductions);

      if (balancesEl) {
        var names = Object.keys(balances).sort(function (a, b) {
          return balances[b] - balances[a] || a.localeCompare(b);
        });
        balancesEl.innerHTML = names.length ? names.map(function (agent) {
          return '<div class="row"><div>' + esc(agent) + '</div><b>' +
            esc(formatNumber(balances[agent])) + ' tokens</b></div>';
        }).join('') : '<div class="row"><span>No payroll entries yet</span></div>';
      }

      if (listEl) {
        listEl.innerHTML = entries.length ? entries.slice(0, 50).map(function (entry) {
          var deduction = entry.type === 'deduction';
          return '<div class="row"><div>' + esc(entry.reason || 'Payroll entry') +
            '<div style="color:var(--mut);font-size:12.5px">' +
              esc(formatDate(entry.at)) + ' · ' + esc(entry.agent || 'Unknown') +
            '</div></div>' +
            '<span class="badge ' + (deduction ? 'r' : 'g') + '">' +
              (deduction ? '−' : '+') + esc(formatNumber(amountOf(entry))) +
            '</span></div>';
        }).join('') : '<div class="row"><span>No payroll entries yet</span></div>';
      }
    }

    function onError(error) {
      setStatus(status, 'Payroll load failed: ' + (error && error.code ? error.code : 'permission denied'), true);
    }

    ref.on('value', render, onError);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var agent = form.elements.agent.value;
      var amount = Math.round(Number(form.elements.amount.value));
      var reason = form.elements.reason.value.trim();
      var type = form.elements.type.value === 'deduction' ? 'deduction' : 'credit';
      var button = form.querySelector('button[type="submit"]');

      if (AGENTS.indexOf(agent) === -1 || !Number.isFinite(amount) || amount <= 0 || !reason) {
        setStatus(status, 'Agent, positive token amount and reason are required.', true);
        return;
      }

      if (button) button.disabled = true;
      setStatus(status, 'Saving…');

      ref.push({
        agent: agent,
        amount: amount,
        signedAmount: type === 'deduction' ? -amount : amount,
        reason: reason,
        type: type,
        at: Date.now()
      }).then(function () {
        form.reset();
        setStatus(status, 'Payroll entry saved.');
        logActivity(root, 'Payroll ' + type + ': ' + agent + ' ' +
          (type === 'deduction' ? '−' : '+') + amount + ' tokens — ' + reason);
      }).catch(function (error) {
        setStatus(status, 'Save failed: ' + (error && error.code ? error.code : 'unknown error') +
          ' — RTDB rules publish korecho?', true);
      }).finally(function () {
        if (button) button.disabled = false;
      });
    });

    return function cleanup() { ref.off('value', render); };
  }

  function bindFinance(root, id) {
    var form = document.getElementById(id + '-finance-form');
    if (!form || form.dataset.pfBound) return null;
    form.dataset.pfBound = '1';

    var status = document.getElementById(id + '-finance-status');
    var revenueEl = document.getElementById(id + '-finance-revenue');
    var expensesEl = document.getElementById(id + '-finance-expenses');
    var netEl = document.getElementById(id + '-finance-net');
    var listEl = document.getElementById(id + '-finance-list');
    var ref = root.child('transactions');

    function render(snapshot) {
      var entries = entriesFromSnapshot(snapshot);
      var revenue = 0;
      var expenses = 0;

      entries.forEach(function (entry) {
        if (entry.type === 'expense') expenses += amountOf(entry);
        else revenue += amountOf(entry);
      });

      if (revenueEl) revenueEl.textContent = formatMoney(revenue);
      if (expensesEl) expensesEl.textContent = formatMoney(expenses);
      if (netEl) netEl.textContent = formatMoney(revenue - expenses);

      if (listEl) {
        listEl.innerHTML = entries.length ? entries.slice(0, 50).map(function (entry) {
          var expense = entry.type === 'expense';
          return '<div class="row"><div>' + esc(entry.note || 'Transaction') +
            '<div style="color:var(--mut);font-size:12.5px">' +
              esc(formatDate(entry.at)) + ' · ' + (expense ? 'Expense' : 'Revenue') +
            '</div></div>' +
            '<span class="badge ' + (expense ? 'r' : 'g') + '">' +
              esc(formatMoney(signedTransaction(entry))) +
            '</span></div>';
        }).join('') : '<div class="row"><span>No transactions yet</span></div>';
      }
    }

    function onError(error) {
      setStatus(status, 'Finance load failed: ' + (error && error.code ? error.code : 'permission denied'), true);
    }

    ref.on('value', render, onError);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var type = form.elements.type.value === 'expense' ? 'expense' : 'revenue';
      var amount = Math.round(Number(form.elements.amount.value) * 100) / 100;
      var note = form.elements.note.value.trim();
      var button = form.querySelector('button[type="submit"]');

      if (!Number.isFinite(amount) || amount <= 0 || !note) {
        setStatus(status, 'Positive amount and note are required.', true);
        return;
      }

      if (button) button.disabled = true;
      setStatus(status, 'Saving…');

      ref.push({
        type: type,
        amount: amount,
        signedAmount: type === 'expense' ? -amount : amount,
        note: note,
        at: Date.now()
      }).then(function () {
        form.reset();
        setStatus(status, 'Transaction saved.');
        logActivity(root, 'Finance ' + type + ': ' + formatMoney(amount) + ' — ' + note);
      }).catch(function (error) {
        setStatus(status, 'Save failed: ' + (error && error.code ? error.code : 'unknown error') +
          ' — RTDB rules publish korecho?', true);
      }).finally(function () {
        if (button) button.disabled = false;
      });
    });

    return function cleanup() { ref.off('value', render); };
  }

  function bind(root, id, page) {
    var cleanups = [];
    if (page !== 'Finance') {
      var payrollCleanup = bindPayroll(root, id);
      if (payrollCleanup) cleanups.push(payrollCleanup);
    }
    if (page !== 'Payroll') {
      var financeCleanup = bindFinance(root, id);
      if (financeCleanup) cleanups.push(financeCleanup);
    }
    return cleanups;
  }

  function bindWhenReady(root, id, page) {
    var cleanups = bind(root, id, page);
    if (cleanups.length || typeof document === 'undefined') return cleanups;

    // The caller may insert the returned HTML after this function returns.
    var observer = new MutationObserver(function () {
      cleanups = bind(root, id, page);
      if (cleanups.length) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 10000);

    return [function () {
      observer.disconnect();
      cleanups.forEach(function (cleanup) { cleanup(); });
    }];
  }

  function renderPayrollFinance(db, pageOrContainer) {
    var root = novaosRef(db);
    var page = null;
    var container = null;

    if (typeof pageOrContainer === 'string') {
      page = pageOrContainer.toLowerCase() === 'finance' ? 'Finance' : 'Payroll';
    } else if (pageOrContainer && typeof pageOrContainer === 'object' &&
               'innerHTML' in pageOrContainer) {
      container = pageOrContainer;
    }

    var key = page || 'Both';
    if (activeBindings[key]) {
      activeBindings[key].forEach(function (cleanup) { cleanup(); });
      delete activeBindings[key];
    }

    instanceCounter += 1;
    var id = 'pf-' + instanceCounter;
    var html = page === 'Payroll' ? payrollHTML(id)
      : page === 'Finance' ? financeHTML(id)
      : payrollHTML(id) + financeHTML(id);

    if (container) {
      container.innerHTML = html;
      activeBindings[key] = bind(root, id, page);
      return function cleanup() {
        (activeBindings[key] || []).forEach(function (fn) { fn(); });
        delete activeBindings[key];
      };
    }

    // Defer binding until the caller has inserted the returned HTML.
    setTimeout(function () {
      activeBindings[key] = bindWhenReady(root, id, page);
    }, 0);
    return html;
  }

  global.renderPayrollFinance = renderPayrollFinance;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { renderPayrollFinance: renderPayrollFinance };
  }
})(typeof window !== 'undefined' ? window : globalThis);
