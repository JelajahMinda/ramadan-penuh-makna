// Render menjalankan fail ini. Nilai datang daripada Environment di Render, dan semuanya umum (bukan rahsia).
const e = process.env, api = (e.APPS_SCRIPT_URL || '').trim();
if (api && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(api)) throw new Error('APPS_SCRIPT_URL mesti berakhir dengan /exec');
require('fs').writeFileSync('public/config.js', 'window.KEDAI = ' + JSON.stringify({ api, penulis: (e.PENULIS || '').trim(), hubungi: (e.HUBUNGI || '').trim() }).replace(/</g, '\\u003c') + ';\n');
