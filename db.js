/* Keeps this phone's key where both the page and the service worker can read it. */
const API = 'https://bhzjvpczlngsouukstwf.supabase.co/functions/v1/pro-approval/app';
const kv = (mode, f) => new Promise((ok, no) => {
  const r = indexedDB.open('gtpro', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onerror = () => no(r.error);
  r.onsuccess = () => { const t = r.result.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = () => no(t.error); };
});
const getKey = () => kv('readonly', (s) => s.get('key'));
const setKey = (k) => kv('readwrite', (s) => (k ? s.put(k, 'key') : s.delete('key')));
async function api(b) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: await getKey(), ...b }) });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error || 'server'), { status: r.status });
  return j;
}
function summaryText(j) {
  const t = [];
  if (j.review) t.push(j.review === 1 ? 'תעודה אחת מחכה להחלטה שלך' : j.review + ' תעודות מחכות להחלטה שלך');
  if (j.orders) t.push(j.orders === 1 ? 'הזמנה אחת לבדיקה' : j.orders + ' הזמנות לבדיקה');
  if (j.group) t.push(j.group === 1 ? 'לקוחה אחת מחכה לצירוף לקבוצה' : j.group + ' לקוחות מחכות לצירוף לקבוצה');
  if (j.problem === 'login') t.push('CashCow מנותק במחשב');
  if (j.problem === 'stuck') t.push('יש לקוחה שהתוסף לא הצליח לצרף');
  return t;
}
