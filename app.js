'use strict';
const $ = id => document.getElementById(id);
const TZ = 'Asia/Dhaka';
const bn = n => Number(n).toLocaleString('bn-BD');
// ব্যক্তিগত ব্রাউজিংয়ে স্টোরেজ বন্ধ থাকলেও অ্যাপ যেন চলে
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('hidayah.' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hidayah.' + k, JSON.stringify(v)); } catch {} }
};

/* ---------- পেজ পরিবর্তন ---------- */
function show(page) {
  document.querySelectorAll('[data-page]').forEach(s => s.hidden = s.dataset.page !== page);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.go === page));
  window.scrollTo(0, 0);
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

/* ---------- নামাজের সময় ---------- */
const CITIES = {
  'ঢাকা': [23.8103, 90.4125], 'চট্টগ্রাম': [22.3569, 91.7832], 'রাজশাহী': [24.3745, 88.6042],
  'খুলনা': [22.8456, 89.5403], 'বরিশাল': [22.7010, 90.3535], 'সিলেট': [24.8949, 91.8687],
  'রংপুর': [25.7439, 89.2752], 'ময়মনসিংহ': [24.7471, 90.4203], 'কুমিল্লা': [23.4607, 91.1809],
  'কক্সবাজার': [21.4272, 92.0058]
};
const NAMES = { fajr: 'ফজর', sunrise: 'সূর্যোদয়', dhuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'এশা' };
const MY = 'আমার অবস্থান';

// বাংলাদেশের আজকের (বা offset দিন পরের) তারিখ
function dhakaDay(offset = 0) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date()).split('-').map(Number);
  return new Date(y, m - 1, d + offset);
}
function prayerTimes(offset) {
  const [lat, lng] = store.get('city', 'ঢাকা') === MY ? store.get('coords', CITIES['ঢাকা']) : CITIES[store.get('city', 'ঢাকা')] || CITIES['ঢাকা'];
  const p = adhan.CalculationMethod.Karachi();
  p.madhab = store.get('madhab', 'hanafi') === 'shafi' ? adhan.Madhab.Shafi : adhan.Madhab.Hanafi;
  return new adhan.PrayerTimes(new adhan.Coordinates(lat, lng), dhakaDay(offset), p);
}
const clock = d => d.toLocaleTimeString('bn-BD', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });

function renderPrayer() {
  const now = new Date(), t = prayerTimes(0);
  let next = Object.keys(NAMES).find(k => t[k] > now);
  const nextAt = next ? t[next] : prayerTimes(1).fajr;
  next = next || 'fajr';
  $('times').replaceChildren(...Object.keys(NAMES).map(k => {
    const row = document.createElement('div');
    row.className = 'row' + (k === next && t[k] > now ? ' now' : '');
    row.innerHTML = `<span>${NAMES[k]}</span><span>${clock(t[k])}</span>`;
    return row;
  }));
  const mins = Math.ceil((nextAt - now) / 60000);
  $('nextName').textContent = `পরবর্তী: ${NAMES[next]} (${store.get('city', 'ঢাকা')})`;
  $('nextTime').textContent = clock(nextAt);
  $('countdown').textContent = `আর ${mins >= 60 ? bn(Math.floor(mins / 60)) + ' ঘণ্টা ' : ''}${bn(mins % 60)} মিনিট`;
  $('today').textContent = now.toLocaleDateString('bn-BD', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function fillCities() {
  const names = Object.keys(CITIES);
  if (store.get('coords', null)) names.push(MY);
  $('city').replaceChildren(...names.map(n => new Option(n, n)));
  $('city').value = store.get('city', 'ঢাকা');
}
$('city').addEventListener('change', e => { store.set('city', e.target.value); $('gpsMsg').textContent = ''; renderPrayer(); });
$('madhab').value = store.get('madhab', 'hanafi');
$('madhab').addEventListener('change', e => { store.set('madhab', e.target.value); renderPrayer(); });
$('gps').addEventListener('click', () => {
  const msg = t => $('gpsMsg').textContent = t;
  if (!navigator.geolocation) return msg('এই ডিভাইসে অবস্থান সুবিধা নেই। তালিকা থেকে শহর বেছে নিন।');
  msg('অবস্থান খোঁজা হচ্ছে…');
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    if (c.latitude < 20.3 || c.latitude > 26.7 || c.longitude < 88 || c.longitude > 92.7)
      return msg('আপনি বাংলাদেশের বাইরে আছেন বলে মনে হচ্ছে। এই সংস্করণ শুধু বাংলাদেশের সময় দেখায়।');
    store.set('coords', [c.latitude, c.longitude]); store.set('city', MY);
    fillCities(); renderPrayer(); msg('আপনার অবস্থান ব্যবহার করা হচ্ছে।');
  }, () => msg('অবস্থান পাওয়া যায়নি। অনুমতি দিন অথবা তালিকা থেকে শহর বেছে নিন।'), { timeout: 10000 });
});

/* ---------- তাসবিহ ---------- */
const DHIKR = {
  subhan: ['সুবহানাল্লাহ', 'سُبْحَانَ اللَّهِ', 33],
  hamd: ['আলহামদুলিল্লাহ', 'الْحَمْدُ لِلَّهِ', 33],
  akbar: ['আল্লাহু আকবার', 'اللَّهُ أَكْبَرُ', 34]
};
const key = () => $('dhikr').value;
function renderTasbih() {
  const count = store.get('count.' + key(), 0), target = store.get('target.' + key(), DHIKR[key()][2]);
  $('dhikrAr').textContent = DHIKR[key()][1];
  $('target').value = target;
  $('count').textContent = bn(count);
  $('progress').textContent = `লক্ষ্য ${bn(target)}`;
  $('done').textContent = count >= target ? '✓ লক্ষ্য পূর্ণ হয়েছে' : '';
}
$('dhikr').replaceChildren(...Object.entries(DHIKR).map(([k, v]) => new Option(v[0], k)));
$('dhikr').value = store.get('dhikr', 'subhan');
$('dhikr').addEventListener('change', () => { store.set('dhikr', key()); renderTasbih(); });
$('target').addEventListener('change', e => {
  const n = Math.floor(Number(e.target.value));
  if (n >= 1 && n <= 100000) store.set('target.' + key(), n);
  renderTasbih();
});
$('tap').addEventListener('click', () => { store.set('count.' + key(), store.get('count.' + key(), 0) + 1); renderTasbih(); });
$('reset').addEventListener('click', () => { if (confirm('গণনা শূন্য করবেন?')) { store.set('count.' + key(), 0); renderTasbih(); } });

/* ---------- শুরু ---------- */
show('home'); fillCities(); renderPrayer(); renderTasbih();
setInterval(renderPrayer, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderPrayer(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
