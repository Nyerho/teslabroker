import { collection, doc, getDoc, getDocs, query, where, updateDoc } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';
const $ = (s) => document.querySelector(s);
const money = (v) => `$${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (v) => String(v ?? '').replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
async function records(name, uid) { const snap = await getDocs(query(collection(db, name), where('userId', '==', uid))); return snap.docs.map((d) => ({ id: d.id, ...d.data() })); }
async function load(user) {
  const profileSnap = await getDoc(doc(db, 'users', user.uid)); const profile = profileSnap.exists() ? profileSnap.data() : {};
  const [deposits, withdrawals, investments] = await Promise.all([records('deposits', user.uid), records('withdrawals', user.uid), records('investments', user.uid)]);
  const balance = Number(profile.availableBalance ?? profile.balance ?? 0);
  const walletBalance = $('#wallet-balance'); if (walletBalance) walletBalance.textContent = money(balance);
  const available = $('#available-balance'); if (available) available.textContent = money(balance);
  const totalDeposits = $('#total-deposits'); if (totalDeposits) totalDeposits.textContent = money(deposits.reduce((n, x) => n + Number(x.amount || 0), 0));
  const totalWithdrawals = $('#total-withdrawals'); if (totalWithdrawals) totalWithdrawals.textContent = money(withdrawals.reduce((n, x) => n + Number(x.amount || 0), 0));
  const name = profile.name || profile.displayName || profile.username || profile.email || user.email || '';
  $('#profile-name')?.setAttribute('value', name); $('#profile-email')?.setAttribute('value', profile.email || user.email || ''); $('#profile-phone')?.setAttribute('value', profile.phone || '');
  const tbody = $('#transactions-body'); const all = [...deposits.map((x) => ({...x, type:'Deposit'})), ...withdrawals.map((x) => ({...x, type:'Withdrawal'})), ...investments.map((x) => ({...x, type:'Investment'}))].sort((a,b) => String(b.createdAt?.seconds || '').localeCompare(String(a.createdAt?.seconds || '')));
  if (tbody) tbody.innerHTML = all.length ? all.map((x) => `<tr><td><strong>${esc(x.type)}</strong></td><td>${esc(x.date || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</td><td>${esc(x.method || x.plan || x.name || '')}</td><td>${money(x.amount)}</td><td><span class="status">${esc(x.status || 'Recorded')}</span></td></tr>`).join('') : '<tr><td colspan="5" class="empty-cell">No transactions in Firestore.</td></tr>';
  $('#withdraw-balance')?.replaceChildren(document.createTextNode(`Available balance: ${money(balance)}`));
  const activity = $('#wallet-activity');
  const walletEvents = [...deposits.map((x) => ({ ...x, kind: 'Deposit', icon: '↓' })), ...withdrawals.map((x) => ({ ...x, kind: 'Withdrawal', icon: '↑' }))];
  if (activity) activity.innerHTML = walletEvents.length ? walletEvents.map((x) => `<div class=\"investment-row\"><span class=\"asset-icon asset-red\">${x.icon}</span><div><strong>${esc(x.kind)}</strong><small>${esc(x.method || x.type || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</small></div><b>${money(x.amount)}</b><span class=\"status\">${esc(x.status || 'Recorded')}</span></div>`).join('') : '<p class=\"empty-cell\">No wallet activity in Firestore.</p>';
  const saveProfile = async (e) => { e?.preventDefault(); await updateDoc(doc(db, 'users', user.uid), { name: $('#profile-name')?.value || '', displayName: $('#profile-name')?.value || '', phone: $('#profile-phone')?.value || '', updatedAt: new Date() }); };
  $('#profile-form')?.addEventListener('submit', saveProfile);
  $('#profile-name')?.closest('.dash-panel')?.querySelector('.app-button')?.addEventListener('click', saveProfile);
}
onAuthStateChanged(auth, (user) => { if (!user) window.location.replace('Login.html'); else load(user).catch((e) => console.error('Firestore account data load failed:', e)); });
