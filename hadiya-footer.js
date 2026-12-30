/* فوتر الموقع: بيتحط في كل صفحات العميل بسطر واحد */
(function () {
  if (window.__hadFoot) return;
  window.__hadFoot = true;
  var links = [
    ['about.html', 'عن هدية'],
    ['returns.html', 'الاستبدال والإرجاع'],
    ['privacy.html', 'سياسة الخصوصية']
  ];
  var st = document.createElement('style');
  st.textContent = [
    '.hfoot{position:relative;z-index:4;max-width:560px;margin:0 auto;padding:26px 18px calc(132px + env(safe-area-inset-bottom));text-align:center}',
    '.hfoot .fl{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 20px;font-size:12.5px;font-weight:700}',
    '.hfoot a{color:#f2f8ff;text-decoration:none;padding:4px 2px;text-shadow:0 1px 4px rgba(4,8,20,.75)}',
    '.hfoot a:active{opacity:.55}',
    '.hfoot .cp{margin:14px 0 0;font-size:11px;font-weight:700;color:#d7e6f3;letter-spacing:.2px;text-shadow:0 1px 4px rgba(4,8,20,.75)}',
    '@media (max-width:560px){.hfoot{padding:22px 16px calc(140px + env(safe-area-inset-bottom))}.hfoot .fl{gap:8px 16px;font-size:12px}.hfoot .cp{font-size:10.5px}}'
  ].join('');
  document.head.appendChild(st);
  var f = document.createElement('footer');
  f.className = 'hfoot';
  f.innerHTML = '<nav class="fl">' + links.map(function (l) {
    return '<a href="' + l[0] + '">' + l[1] + '</a>';
  }).join('') + '</nav><p class="cp">© ' + new Date().getFullYear() + ' هدية — كل الحقوق محفوظة</p>';
  document.body.appendChild(f);
})();
