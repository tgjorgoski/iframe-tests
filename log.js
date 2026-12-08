// Event log shared by every page of the three sites.
// In the top page it shows a panel listing what happened; in an iframe it forwards each
// entry to the top page with postMessage, tagged with the site it came from. Clicks are
// logged wherever they land, so a click that reached something other than its target
// shows up as exactly that.
(function () {
  var site = (function () {
    var sites = window.TEST_SITES || {};
    for (var key in sites) {
      if (location.href.indexOf(sites[key]) === 0) return key;
    }
    return location.host;
  })();
  var where = site + (window === window.top ? '' : ' (iframe)');

  function describe(el) {
    if (!el || !el.tagName) return String(el);
    var name = el.getAttribute('aria-label') || el.getAttribute('data-name') || (el.innerText || el.value || '').trim();
    return '<' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '>' + (name ? ' "' + name.slice(0, 40) + '"' : '');
  }

  var panel;
  function show(entry) {
    if (!panel) return;
    var row = document.createElement('li');
    row.textContent = new Date().toLocaleTimeString() + '  [' + entry.where + ']  ' + entry.message;
    panel.list.insertBefore(row, panel.list.firstChild);
  }

  window.testLog = function (message) {
    var entry = {where: where, message: message};
    if (window === window.top) show(entry);
    else window.top.postMessage({iframeTestLog: entry}, '*');
  };

  if (window === window.top) {
    window.addEventListener('message', function (event) {
      if (event.data && event.data.iframeTestLog) show(event.data.iframeTestLog);
    });
    document.addEventListener('DOMContentLoaded', function () {
      var box = document.createElement('aside');
      box.id = 'test-log';
      box.setAttribute('aria-label', 'Test event log');
      box.innerHTML =
        '<div class="test-log-head"><strong>Event log</strong> <button type="button" id="test-log-clear">Clear</button></div><ol></ol>';
      document.body.appendChild(box);
      panel = {list: box.querySelector('ol')};
      box.querySelector('#test-log-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        panel.list.innerHTML = '';
      });
      var style = document.createElement('style');
      style.textContent =
        '#test-log{position:fixed;right:12px;bottom:12px;width:380px;max-height:220px;overflow:auto;background:#111827;color:#e5e7eb;font:12px/1.5 ui-monospace,Menlo,monospace;border-radius:8px;padding:8px 10px;z-index:2147483000;box-shadow:0 6px 24px rgba(0,0,0,.25)}' +
        '#test-log ol{list-style:none;margin:6px 0 0;padding:0}#test-log li{padding:2px 0;border-top:1px solid #374151}' +
        '.test-log-head{display:flex;justify-content:space-between;align-items:center}#test-log button{font:inherit;background:#374151;color:#e5e7eb;border:0;border-radius:4px;padding:2px 8px;cursor:pointer}';
      document.head.appendChild(style);
    });
  }

  document.addEventListener(
    'click',
    function (event) {
      if (event.target.closest && event.target.closest('#test-log')) return;
      window.testLog('click landed on ' + describe(event.target));
    },
    true,
  );
  document.addEventListener(
    'change',
    function (event) {
      var t = event.target;
      window.testLog('changed ' + describe(t) + ' to "' + (t.type === 'checkbox' ? t.checked : t.value) + '"');
    },
    true,
  );
})();
