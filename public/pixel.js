// Meta Pixel. Dimuatkan dalam <head> index.html dan terima-kasih.html.
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1215717177637908');
fbq('track', 'PageView');

// Pembelian: Billplz memulangkan pembeli ke terima-kasih.html dengan billplz[paid]=true.
(function () {
  if (!/\/terima-kasih(\.html)?$/.test(location.pathname)) return;
  var p = new URLSearchParams(location.search), bil = p.get('billplz[id]');
  if (p.get('billplz[paid]') !== 'true' || !bil) return;
  var kunci = 'pixel-beli-' + bil;
  try { if (localStorage.getItem(kunci)) return; localStorage.setItem(kunci, '1'); } catch (e) {} // muat semula tidak dikira dua kali
  fbq('track', 'Purchase', { value: 19.90, currency: 'MYR', content_name: 'Ramadan Penuh Makna' }, { eventID: bil });
})();
