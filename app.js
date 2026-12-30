'use strict';
const $ = (i) => document.getElementById(i), M = $('main'), N = $('nav');
const ICON = { wait: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9.5 13h6M9.5 16.5h6"/>', ok: '<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19M10 10.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M16 11.5l2 2 3.5-4"/>', order: '<path d="M4 5h2l2.2 10h9.3L20 8H7M9.5 19.5h.01M16.5 19.5h.01"/>', set: '<path d="M5 7h9M18 7h1M5 17h1M10 17h9M16 5v4M8 15v4"/>', done: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12.3l2.7 2.7L16 9.6"/>' };
const TABS = [['wait', 'ממתינות'], ['ok', 'מאושרות'], ['order', 'הזמנות'], ['set', 'הגדרות']];
let tab = 'wait', data = null, find = '', waiting = null;

function el(t, x, c) { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }
function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICON[n]; return s; }
function say(t) { $('msg').textContent = t || ''; $('msg').hidden = !t; }
const ERR = { code: 'הקוד שגוי.', locked: 'יותר מדי ניסיונות. אפשר לנסות שוב בעוד שעה.', devices: 'כבר מחוברים 5 מכשירים. צריך לנתק אחד מהם בהגדרות.', sub: 'הדפדפן הזה לא נתמך להתראות.' };
function fail(e) {
  if (e.status === 401 && e.message === 'key') { setKey(null).then(login); return; }
  say(ERR[e.message] || (navigator.onLine ? 'הפעולה לא הצליחה. נא לנסות שוב.' : 'אין חיבור לאינטרנט.'));
}
function btn(t, c, f) { const b = el('button', t, 'b ' + (c || '')); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await f(b); } catch (e) { fail(e); } b.disabled = false; }; return b; }
function twice(t, ask, c, f) { let on = 0; return btn(t, c, async (b) => { if (on) return f(b); on = 1; b.textContent = ask; setTimeout(() => { on = 0; b.textContent = t; }, 5000); }); }
function when(d) { return new Date(d).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }); }
function wa(p, t) { p = String(p).replace(/\D/g, ''); const a = el('a', '', 'b l'); a.href = 'https://wa.me/' + (p[0] === '0' ? '972' + p.slice(1) : p) + (t ? '?text=' + encodeURIComponent(t) : ''); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
function why(k) {
  if (!k) return ['הבדיקה האוטומטית לא פעלה'];
  const w = [];
  if (k.suspicious !== 'no') w.push('ייתכן שהתעודה נערכה או אינה אמיתית');
  if (k.is_certificate !== 'yes') w.push('לא בטוח שזו תעודה מקצועית');
  if (k.name_matches !== 'yes') w.push(k.name_matches === 'no' ? 'השם בתעודה שונה מהשם בטופס' : 'לא בטוח שהשם תואם');
  if (k.beauty_field !== 'yes') w.push('לא בטוח שהתחום הוא טיפוח ויופי');
  if (k.has_issuer !== 'yes') w.push('לא ברור מי הנפיק את התעודה');
  if (k.legible !== 'yes') w.push('חלק מהכתב לא ברור');
  return w.length ? w : ['צריך החלטה שלך'];
}
function empty(b, t) { const d = el('div', '', 'e'); d.append(icon('done'), el('b', b), document.createTextNode(t)); return d; }

async function cert(x, d, b) {
  const j = await api({ action: 'cert', id: x.id });
  if (!j.cert_b64) return say('הקובץ כבר נמחק.');
  const bytes = Uint8Array.from(atob(j.cert_b64), (c) => c.charCodeAt(0)), u = URL.createObjectURL(new Blob([bytes], { type: j.cert_type }));
  if (j.cert_type === 'application/pdf') { const a = el('a', 'פתיחת ה־PDF', 'b l'); a.href = u; a.target = '_blank'; b.replaceWith(a); return; }
  const m = new Image(); m.className = 'cert'; m.alt = 'התעודה של ' + x.name; m.src = u; b.closest('.r').before(m); b.remove();
}
async function linkCard(x, box) {
  const j = await api({ action: 'link', id: x.id });
  const a = wa(x.phone, 'שלום ' + x.name + ', התעודה שלך אושרה. זה קישור אישי להרשמה למחירים המיוחדים, לשימוש חד פעמי ובתוקף ל־48 שעות: ' + j.link);
  a.textContent = 'שליחת הקישור בוואטסאפ'; a.className = 'b k';
  box.replaceChildren(a);
}
function card(x) {
  const d = el('article', '', 'c'), r = el('div', '', 'r');
  d.append(el('h2', x.name), el('p', x.field + ', ' + when(x.created_at), 'd'), el('p', x.phone, 'd'), el('p', x.email, 'd'));
  if (x.status === 'review') {
    why(x.checks).forEach((t) => d.append(el('p', t, 'w')));
    if (x.cert_type) r.append(btn('הצגת התעודה', 'l', (b) => cert(x, d, b)));
    const set = (s) => async () => {
      await api({ action: 'decide', id: x.id, status: s });
      x.status = s; x.cert_type = null; count(); say('');
      const n = el('article', '', 'c'), q = el('div', '', 'r');
      n.append(el('h2', x.name), el('p', s === 'approved' ? 'אושרה. נשאר לשלוח לה את הקישור האישי.' : 'נדחתה. היא לא מקבלת הודעה אוטומטית.', 'w ' + (s === 'approved' ? 'g' : '')), q);
      d.replaceWith(n);
      if (s === 'approved') await linkCard(x, q);
      else { const a = wa(x.phone, 'שלום ' + x.name + ', תודה ששלחת לנו את התעודה. לא הצלחנו לאשר אותה למחירים לנשות מקצוע. אם יש לך תעודה נוספת בתחום הטיפוח, אפשר לשלוח לנו אותה כאן.'); a.textContent = 'לכתוב לה בוואטסאפ'; q.append(a); }
    };
    r.append(twice('אישור', 'לאשר? עוד לחיצה', 'a', set('approved')), twice('דחייה', 'לדחות? עוד לחיצה', 'x', set('rejected')));
  } else {
    d.append(el('p', x.signup === 'done' ? 'מחוברת למחירים המיוחדים' : x.signup === 'has_account' ? 'מחכה לצירוף החשבון הקיים לקבוצה' : x.signup === 'open' ? 'קיבלה קישור ועוד לא נרשמה' : 'אושרה ועוד לא נרשמה', 'w ' + (x.signup === 'done' ? 'g' : '')));
    if (x.signup === 'has_account') r.append(twice('צירפתי ידנית', 'צורפה? עוד לחיצה', '', async () => { await api({ action: 'in-group', id: x.id }); await load(); }));
    else if (x.signup !== 'done') { const q = el('div', '', 'r'); q.append(btn('קישור הרשמה אישי', 'k', () => linkCard(x, q))); d.append(q); }
    const a = wa(x.phone); a.textContent = 'וואטסאפ';
    r.append(a, twice('מחיקה', 'למחוק לתמיד? עוד לחיצה', 'x', async () => { await api({ action: 'delete', id: x.id }); await load(); }));
  }
  d.append(r);
  return d;
}
const RULE = { not_approved: 'המייל והטלפון לא נמצאים ברשימת המאושרות', below_min: 'ההזמנה מתחת ל־750 ₪', coupon: 'נוצל קופון' };
function order(x) {
  const d = el('article', '', 'c'), r = el('div', '', 'r');
  d.append(el('h2', 'הזמנה ' + x.order_id + ', ' + Number(x.total).toLocaleString('he-IL') + ' ₪'), el('p', [x.name, x.phone].filter(Boolean).join(', '), 'd'));
  (x.why || []).forEach((w) => d.append(el('p', RULE[w] || w, 'w')));
  if (x.phone) { const a = wa(x.phone); a.textContent = 'וואטסאפ'; r.append(a); }
  r.append(twice('טיפלתי', 'לסגור? עוד לחיצה', '', async () => { await api({ action: 'alert-close', id: x.id }); await load(); }));
  d.append(r);
  return d;
}

async function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'none';
  if (Notification.permission === 'denied') return 'denied';
  const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  return s && Notification.permission === 'granted' ? 'on' : 'off';
}
async function pushOn() {
  if ((await Notification.requestPermission()) !== 'granted') return settings();
  const { pub } = await api({ action: 'push-key' });
  const k = Uint8Array.from(atob(pub.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const g = await navigator.serviceWorker.ready;
  const old = await g.pushManager.getSubscription(); if (old) await old.unsubscribe();
  const s = await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api({ action: 'subscribe', sub: s.toJSON() });
  await api({ action: 'test' });
  await settings();
}
const IOS = /iPhone|iPad/.test(navigator.userAgent), APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function settings() {
  const st = await pushState(), a = el('section', '', 'c'), r = el('div', '', 'r');
  a.append(el('h2', 'התראות'));
  a.append(el('p', st === 'on' ? 'פעילות בנייד הזה' : st === 'denied' ? 'ההתראות חסומות. צריך לאפשר אותן בהגדרות הנייד, תחת האפליקציה הזאת.' : st === 'none' ? (IOS && !APP ? 'באייפון צריך קודם להוסיף את האפליקציה למסך הבית, ולפתוח אותה משם.' : 'הדפדפן הזה לא תומך בהתראות.') : 'כבויות בנייד הזה', 'w ' + (st === 'on' ? 'g' : '')));
  if (st === 'off') r.append(btn('הפעלת התראות', 'k', pushOn));
  if (st === 'on') r.append(btn('שליחת התראת ניסיון', 'l', async () => { const j = await api({ action: 'test' }); if (!j.sent) say('ההתראה לא נשלחה. כדאי להפעיל את ההתראות מחדש.'); }));
  a.append(r);
  const b = el('section', '', 'c'), v = data && data.device, on = v && v !== 'never' && Date.now() - new Date(v) < 180000;
  b.append(el('h2', 'הצירוף האוטומטי במחשב'), el('p', !v ? 'התוסף עוד לא חובר' : data.problem === 'login' ? 'CashCow מנותק. צריך להתחבר במחשב.' : on ? 'פעיל' : 'לא פעיל כרגע. ' + (v === 'never' ? '' : 'פעל לאחרונה: ' + when(v)), 'w ' + (on && !data.problem ? 'g' : '')));
  const c = el('section', '', 'c'); c.append(el('h2', 'מכשירים מחוברים'));
  const j = await api({ action: 'devices' });
  for (const x of j.rows) {
    const q = el('div', '', 'r'); c.append(el('p', x.name + (x.id === j.me ? ' (המכשיר הזה)' : '') + ', נכנס לאחרונה: ' + when(x.last_seen)), q);
    q.append(twice(x.id === j.me ? 'התנתקות' : 'ניתוק המכשיר', 'לנתק? עוד לחיצה', 'x', async () => {
      if (x.id === j.me) { const s = 'serviceWorker' in navigator && await (await navigator.serviceWorker.ready).pushManager?.getSubscription(); if (s) await s.unsubscribe(); }
      await api({ action: 'device-remove', id: x.id });
      if (x.id === j.me) { await setKey(null); login(); } else await settings();
    }));
  }
  if (tab === 'set') M.replaceChildren(a, b, c);
}

function count() {
  const n = { wait: data.rows.filter((x) => x.status === 'review').length, order: data.alerts.length, ok: data.rows.filter((x) => x.status === 'approved' && x.signup === 'has_account').length };
  N.replaceChildren(...TABS.map(([k, t]) => { const b = el('button'); b.type = 'button'; b.append(icon(k), el('span', t)); if (n[k]) { const i = el('i', String(n[k])); i.setAttribute('aria-label', n[k] + ' ממתינות'); b.append(i); } if (k === tab) b.setAttribute('aria-current', 'page'); b.onclick = () => { tab = k; say(''); draw(); scrollTo(0, 0); }; return b; }));
  const all = n.wait + n.order; if (navigator.setAppBadge) (all ? navigator.setAppBadge(all) : navigator.clearAppBadge()).catch(() => {});
}
function draw() {
  $('title').textContent = TABS.find((t) => t[0] === tab)[1]; N.hidden = false; $('reload').hidden = false; count();
  if (tab === 'set') { M.replaceChildren(el('p', 'טוען…', 'e')); settings().catch(fail); return; }
  if (tab === 'order') return M.replaceChildren(...(data.alerts.length ? data.alerts.map(order) : [empty('אין הזמנות לבדיקה', 'כאן יופיעו הזמנות במחירים מיוחדים שלא עומדות בכללים.')]));
  if (tab === 'wait') { const a = data.rows.filter((x) => x.status === 'review'); return M.replaceChildren(...(a.length ? a.map(card) : [empty('אין תעודות שמחכות לך', 'כשתגיע תעודה שצריכה החלטה, תקבל התראה.')])); }
  const list = el('div'), f = el('input'); f.type = 'search'; f.placeholder = 'חיפוש לפי שם, טלפון או מייל'; f.setAttribute('aria-label', f.placeholder); f.value = find; f.style.marginBottom = '12px';
  const fill = () => { find = f.value; const q = find.trim().toLowerCase(), a = data.rows.filter((x) => x.status === 'approved' && (!q || (x.name + ' ' + x.phone + ' ' + x.email).toLowerCase().includes(q))); list.replaceChildren(...(a.length ? a.map(card) : [empty(q ? 'לא נמצאה לקוחה' : 'עוד אין מאושרות', '')])); };
  f.oninput = fill; fill(); M.replaceChildren(f, list);
}
async function load() {
  if (waiting) return waiting;
  $('reload').className = 'spin';
  waiting = api({ action: 'list' }).then((j) => { data = j; say(''); draw(); }).finally(() => { waiting = null; $('reload').className = ''; });
  return waiting;
}
function login() {
  data = null; N.hidden = true; $('reload').hidden = true; $('title').textContent = 'גל טורן PRO';
  const f = el('form', '', 'c'), l = el('label', 'קוד הניהול'), i = el('input'), l2 = el('label', 'שם המכשיר'), n = el('input'), r = el('div', '', 'r'), b = el('button', 'כניסה', 'b');
  i.type = 'password'; i.id = 'code'; l.htmlFor = 'code'; i.autocomplete = 'current-password'; n.id = 'dev'; l2.htmlFor = 'dev'; n.value = 'הנייד של שלו'; n.maxLength = 40; b.type = 'submit'; r.append(b);
  f.append(el('h2', 'כניסה'), el('p', 'הקוד שבחרת לדף אישור נשות המקצוע. מזינים אותו פעם אחת בכל מכשיר.', 'd'), l, i, l2, n, r);
  f.onsubmit = async (e) => { e.preventDefault(); const c = i.value.trim(); if (!c) return; b.disabled = true; say(''); try { const j = await api({ action: 'login', code: c, name: n.value }); i.value = ''; await setKey(j.key); tab = 'wait'; await load(); if ((await pushState()) !== 'on') { tab = 'set'; draw(); } } catch (x) { fail(x); } b.disabled = false; };
  M.replaceChildren(f);
}
$('reload').onclick = () => load().catch(fail);
document.addEventListener('visibilitychange', () => { if (!document.hidden && data && !M.querySelector('.cert')) load().catch(fail); });
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js'); navigator.serviceWorker.addEventListener('message', () => { if (data && !M.querySelector('.cert')) load().catch(fail); }); }
getKey().then((k) => (k ? load().catch((e) => { fail(e); if (!data && e.message !== 'key') { $('reload').hidden = false; } }) : login()));
