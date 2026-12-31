(function () {
  var c = window.KEDAI || {};
  document.querySelectorAll('[data-penulis]').forEach(function (n) { if (c.penulis) n.textContent = ', oleh ' + c.penulis; });
  document.querySelectorAll('[data-hubungi]').forEach(function (n) {
    if (!c.hubungi) return;
    var emel = c.hubungi.indexOf('@') > 0, a = document.createElement('a');
    a.href = emel ? 'mailto:' + c.hubungi : 'https://wa.me/' + c.hubungi.replace(/\D/g, '').replace(/^0/, '60');
    a.textContent = c.hubungi; a.style.color = '#1f5b67';
    n.append(emel ? 'E-mel: ' : 'WhatsApp: ', a, ' \u00a0 ');
  });
  var gagal = document.getElementById('gagal');
  if (gagal && new URLSearchParams(location.search).get('billplz[paid]') === 'false') {
    gagal.hidden = false; document.getElementById('berjaya').hidden = true;
  }
  var f = document.getElementById('borang');
  if (!f) return;
  var ralat = document.getElementById('ralat'), butang = f.querySelector('button'), label = butang.textContent;
  function tunjuk(m, medan) {
    ralat.textContent = m; butang.disabled = false; butang.textContent = label;
    if (medan) { medan.setAttribute('aria-invalid', 'true'); medan.focus(); }
  }
  // Kiraan untuk iklan: sampai ke borang, kemudian mula mengisi. Tiada nama atau e-mel dihantar.
  var bayar = document.getElementById('bayar'), bar = document.getElementById('bar');
  function kira(cara, nama, data) { if (window.fbq) fbq(cara, nama, data); }
  if (window.IntersectionObserver) {
    var lihat = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      lihat.disconnect(); kira('track', 'ViewContent', { content_name: 'Borang beli', value: 19.90, currency: 'MYR' });
    }, { threshold: 0.4 });
    lihat.observe(bayar);
    // Butang bawah skrin telefon: tersembunyi apabila borang atau butang beli lain kelihatan
    var kelihatan = new Set(), pantau = new IntersectionObserver(function (e) {
      e.forEach(function (i) { kelihatan[i.isIntersecting ? 'add' : 'delete'](i.target); });
      bar.classList.toggle('nampak', !kelihatan.size);
    });
    [document.querySelector('header'), document.querySelector('#video a'), bayar].forEach(function (n) { pantau.observe(n); });
  }
  f.addEventListener('input', function () { kira('trackCustom', 'MulaIsiBorang'); }, { once: true });
  // Tontonan video laman: main, separuh dan habis, sekali setiap satu bagi setiap lawatan
  var video = document.querySelector('#video video'), dikira = {};
  function tonton(nama) { if (!dikira[nama]) { dikira[nama] = 1; kira('trackCustom', nama); } }
  video.addEventListener('play', function () { tonton('VideoMain'); });
  video.addEventListener('timeupdate', function () { if (video.currentTime >= video.duration / 2) tonton('VideoSeparuh'); });
  video.addEventListener('ended', function () { tonton('VideoHabis'); });
  window.addEventListener('pageshow', function () { butang.disabled = false; butang.textContent = label; });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    ralat.textContent = ''; [f.nama, f.emel].forEach(function (i) { i.removeAttribute('aria-invalid'); });
    if (f.nama.value.trim().length < 2) return tunjuk('Sila isi nama anda.', f.nama);
    if (!f.emel.value.trim() || !f.emel.checkValidity()) return tunjuk('Sila isi alamat e-mel yang betul.', f.emel);
    if (!c.api) return tunjuk('Pembelian belum dibuka. Sila kembali sebentar lagi.');
    butang.disabled = true; butang.textContent = 'Menyediakan bil…';
    if (window.fbq && !f.dataset.dikira) { f.dataset.dikira = '1'; fbq('track', 'InitiateCheckout', { value: 19.90, currency: 'MYR' }); }
    // text/plain mengelakkan semakan preflight, yang tidak disokong oleh Apps Script
    fetch(c.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ nama: f.nama.value, emel: f.emel.value, telefon: f.telefon.value, laman: f.laman.value }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) return tunjuk(d.mesej);
        if (!/^https:\/\/www\.billplz(-sandbox)?\.com\//.test(d.url)) return tunjuk('Pautan bayaran tidak sah. Sila hubungi kami.');
        location.href = d.url;
      })
      .catch(function () { tunjuk('Sambungan terputus. Semak internet anda dan cuba lagi.'); });
  });
})();
