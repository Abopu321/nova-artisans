/* NOVA OS — Task actions (Phase 3) · FORGE
   Task move (column change), edit, delete on RTDB `novaos/tasks`,
   with activity log (`novaos/activity`), confirm dialogs and XSS escaping.
   Self-contained: load after Firebase compat SDK + app script. Does not
   modify index.html; it enhances live task cards (`[data-id]`) in the
   kanban board and exposes window.NovaTaskActions for manual wiring. */
(function () {
  'use strict';

  var COLUMNS = ['Backlog', 'Building', 'Review', 'Done'];
  var MAX_TITLE = 160;
  var MAX_OWNER = 60;

  /* ---------- XSS escape (for any HTML string we build) ---------- */
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Firebase helpers ---------- */
  function db() {
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) {
      throw new Error('Firebase not initialized yet');
    }
    return firebase.database();
  }
  function taskRef(id) { return db().ref('novaos/tasks/' + id); }

  function logActivity(text) {
    return db().ref('novaos/activity')
      .push({ text: String(text).slice(0, 300), at: Date.now() })
      .catch(function () { /* activity log must never block the action */ });
  }

  function fail(action, err) {
    var code = (err && err.code) || (err && err.message) || 'unknown';
    alert(action + ' failed: ' + code + ' — RTDB rules publish korecho?');
  }

  function clean(value, max) {
    return String(value == null ? '' : value).trim().slice(0, max);
  }
  function validCol(col) { return COLUMNS.indexOf(col) !== -1; }

  /* Read current task once (for confirm text + activity log). */
  function readTask(id) {
    return taskRef(id).once('value').then(function (snap) {
      var v = snap.val();
      if (!v) throw new Error('Task not found (already deleted?)');
      return v;
    });
  }

  /* ---------- Move: change column ---------- */
  function move(id, toCol) {
    if (!id || !validCol(toCol)) return Promise.reject(new Error('Invalid task or column'));
    return readTask(id).then(function (task) {
      var from = validCol(task.col) ? task.col : 'Backlog';
      if (from === toCol) return task;
      return taskRef(id).update({ col: toCol, updatedAt: Date.now() }).then(function () {
        logActivity('Task moved: ' + clean(task.title, MAX_TITLE) + ' (' + from + ' → ' + toCol + ')');
        return task;
      });
    }).catch(function (err) { fail('Move', err); throw err; });
  }

  function moveStep(id, dir) {
    return readTask(id).then(function (task) {
      var i = COLUMNS.indexOf(validCol(task.col) ? task.col : 'Backlog');
      var next = COLUMNS[Math.min(COLUMNS.length - 1, Math.max(0, i + dir))];
      return move(id, next);
    }).catch(function (err) { fail('Move', err); throw err; });
  }

  /* ---------- Edit: title / owner / column (prompt dialogs) ---------- */
  function edit(id) {
    if (!id) return Promise.reject(new Error('Invalid task'));
    return readTask(id).then(function (task) {
      var title = prompt('Task title:', task.title || '');
      if (title === null) return null; // cancelled
      title = clean(title, MAX_TITLE);
      if (!title) { alert('Title khali rakha jabe na.'); return null; }

      var owner = prompt('Owner agent:', task.owner || '');
      if (owner === null) return null;
      owner = clean(owner, MAX_OWNER);

      var col = prompt('Column (' + COLUMNS.join(' / ') + '):', task.col || 'Backlog');
      if (col === null) return null;
      col = clean(col, 20);
      // Accept case-insensitive column names, store canonical form.
      var canonical = COLUMNS.filter(function (c) { return c.toLowerCase() === col.toLowerCase(); })[0];
      if (!canonical) { alert('Column hote hobe: ' + COLUMNS.join(', ')); return null; }

      if (!confirm('Save changes to "' + title + '"?')) return null;

      return taskRef(id).update({ title: title, owner: owner, col: canonical, updatedAt: Date.now() })
        .then(function () {
          logActivity('Task edited: ' + title + (owner ? ' (' + owner + ')' : '') + ' [' + canonical + ']');
          return { title: title, owner: owner, col: canonical };
        });
    }).catch(function (err) { fail('Edit', err); throw err; });
  }

  /* ---------- Delete: confirm dialog first ---------- */
  function remove(id) {
    if (!id) return Promise.reject(new Error('Invalid task'));
    return readTask(id).then(function (task) {
      var label = clean(task.title, MAX_TITLE) || '(untitled)';
      if (!confirm('Delete task "' + label + '"?\nEta ar ferot ana jabe na.')) return null;
      return taskRef(id).remove().then(function () {
        logActivity('Task deleted: ' + label);
        return task;
      });
    }).catch(function (err) { fail('Delete', err); throw err; });
  }

  /* ---------- UI: action buttons on live task cards ---------- */
  var BTN = 'background:#13131c;border:1px solid #1e1e28;color:#9a9aa8;border-radius:7px;' +
            'padding:3px 9px;font:inherit;font-size:12px;cursor:pointer';
  var BTN_DANGER = BTN + ';color:#ef4444';

  function makeButton(label, title, style, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;           // textContent — no HTML injection
    b.title = title;
    b.style.cssText = style;
    b.addEventListener('click', function (e) { e.stopPropagation(); onClick(); });
    return b;
  }

  function enhanceCard(card) {
    var id = card.getAttribute('data-id');
    if (!id || card.dataset.actions) return;
    card.dataset.actions = '1';

    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:6px;margin-top:10px;flex-wrap:wrap';
    bar.appendChild(makeButton('◀', 'Move to previous column', BTN, function () { moveStep(id, -1); }));
    bar.appendChild(makeButton('▶', 'Move to next column', BTN, function () { moveStep(id, 1); }));
    bar.appendChild(makeButton('Edit', 'Edit task', BTN, function () { edit(id); }));
    bar.appendChild(makeButton('Delete', 'Delete task', BTN_DANGER, function () { remove(id); }));
    card.appendChild(bar);
  }

  function attach(root) {
    (root || document).querySelectorAll('.task[data-id]').forEach(enhanceCard);
  }

  /* Kanban re-renders on realtime updates — watch for new live cards. */
  function watch() {
    attach(document);
    if (typeof MutationObserver === 'undefined') return;
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; attach(document); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watch);
  } else {
    watch();
  }

  window.NovaTaskActions = {
    move: move,
    moveStep: moveStep,
    edit: edit,
    remove: remove,
    attach: attach,
    esc: esc,
    COLUMNS: COLUMNS.slice()
  };
})();
