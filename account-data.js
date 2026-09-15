import { collection, doc, getDoc, getDocs, query, where, updateDoc } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged, updateProfile } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js';
import { auth, db, storage } from './firebase-client.js';
import { accruedInvestment } from './investment-ledger.js';
const $ = (s) => document.querySelector(s);
const money = (v) => `$${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (v) => String(v ?? '').replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const firstValue = (profile, keys) => keys.map((key) => profile[key]).find((value) => value !== undefined && value !== null && value !== '');
const recordAmount = (record) => record.type === 'Investment' ? accruedInvestment(record).currentValue : Number(record.amount || 0);
async function records(name, uid) { try { const snap = await getDocs(query(collection(db, name), where('userId', '==', uid))); return snap.docs.map((d) => ({ id: d.id, ...d.data() })); } catch (error) { console.warn(`Optional ${name} data unavailable:`, error.code || error.message); return []; } }
async function load(user) {
  let profile = {};
  let profileDocId = user.uid;
  try { const profileSnap = await getDoc(doc(db, 'users', user.uid)); if (profileSnap.exists()) profile = profileSnap.data(); } catch (error) { console.warn('Direct profile lookup unavailable:', error.code || error.message); }
  if (!Object.keys(profile).length) { try { const profileQuery = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid))); if (!profileQuery.empty) { profileDocId = profileQuery.docs[0].id; profile = profileQuery.docs[0].data(); } } catch (error) { console.warn('UID profile lookup unavailable:', error.code || error.message); } }
  const [deposits, withdrawals, investments] = await Promise.all([records('deposits', user.uid), records('withdrawals', user.uid), records('investments', user.uid)]);
  const balance = Number(firstValue(profile, ['availableBalance', 'currentBalance', 'balance', 'walletBalance', 'cashBalance']) || 0);
  const walletBalance = $('#wallet-balance'); if (walletBalance) walletBalance.textContent = money(balance);
  const available = $('#available-balance'); if (available) available.textContent = money(balance);
  const totalDeposits = $('#total-deposits'); if (totalDeposits) totalDeposits.textContent = money(deposits.reduce((n, x) => n + Number(x.amount || 0), 0));
  const totalWithdrawals = $('#total-withdrawals'); if (totalWithdrawals) totalWithdrawals.textContent = money(withdrawals.reduce((n, x) => n + Number(x.amount || 0), 0));
  const name = firstValue(profile, ['name', 'displayName', 'fullName', 'username']) || user.displayName || user.email?.split('@')[0] || '';
  if ($('#profile-name')) $('#profile-name').value = name; if ($('#profile-email')) $('#profile-email').value = profile.email || user.email || ''; if ($('#profile-phone')) $('#profile-phone').value = profile.phone || '';
  const avatars = document.querySelectorAll('.avatar');
  const applyAvatar = (url) => avatars.forEach((avatar) => { if (url) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${url}")`; avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center'; } });
  applyAvatar(profile.photoURL || user.photoURL);
  const panel = $('#profile-name')?.closest('.dash-panel');
  if (panel && !$('#profile-photo-input')) {
    const photoRow = document.createElement('div'); photoRow.className = 'profile-photo-upload'; photoRow.innerHTML = '<div class="profile-photo-preview avatar">TE</div><div><strong>Profile photo</strong><small>JPG, PNG, or WEBP up to 5 MB</small><label class="app-button app-button-dark" for="profile-photo-input">Choose photo</label><input id="profile-photo-input" type="file" accept="image/png,image/jpeg,image/webp" hidden></div>'; panel.insertBefore(photoRow, panel.querySelector('.app-button'));
    applyAvatar(profile.photoURL || user.photoURL);
    $('#profile-photo-input').addEventListener('change', async (event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) return alert('Please choose an image smaller than 5 MB.'); try { const photoRef = ref(storage, `profilePhotos/${user.uid}`); await uploadBytes(photoRef, file, { contentType: file.type }); const photoURL = await getDownloadURL(photoRef); await updateProfile(user, { photoURL }); await updateDoc(doc(db, 'users', profileDocId), { photoURL, updatedAt: new Date() }); applyAvatar(photoURL); } catch (error) { console.error('Profile photo upload failed:', error); alert('The profile photo could not be uploaded.'); } });
  }
  const tbody = $('#transactions-body'); const all = [...deposits.map((x) => ({...x, type:'Deposit'})), ...withdrawals.map((x) => ({...x, type:'Withdrawal'})), ...investments.map((x) => ({...x, type:'Investment'}))].sort((a,b) => String(b.createdAt?.seconds || '').localeCompare(String(a.createdAt?.seconds || '')));
  if (tbody) tbody.innerHTML = all.length ? all.map((x) => `<tr><td><strong>${esc(x.type)}</strong></td><td>${esc(x.date || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</td><td>${esc(x.method || x.plan || x.name || '')}</td><td>${money(recordAmount(x))}</td><td><span class="status">${esc(x.status || 'Recorded')}</span></td></tr>`).join('') : '<tr><td colspan="5" class="empty-cell">No transactions in Firestore.</td></tr>';
  $('#withdraw-balance')?.replaceChildren(document.createTextNode(`Available balance: ${money(balance)}`));
  const activity = $('#wallet-activity');
  const walletEvents = [...deposits.map((x) => ({ ...x, kind: 'Deposit', icon: '↓' })), ...withdrawals.map((x) => ({ ...x, kind: 'Withdrawal', icon: '↑' }))];
  if (activity) activity.innerHTML = walletEvents.length ? walletEvents.map((x) => `<div class=\"investment-row\"><span class=\"asset-icon asset-red\">${x.icon}</span><div><strong>${esc(x.kind)}</strong><small>${esc(x.method || x.type || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</small></div><b>${money(x.amount)}</b><span class=\"status\">${esc(x.status || 'Recorded')}</span></div>`).join('') : '<p class=\"empty-cell\">No wallet activity in Firestore.</p>';
  const saveProfile = async (e) => { e?.preventDefault(); await updateDoc(doc(db, 'users', profileDocId), { name: $('#profile-name')?.value || '', displayName: $('#profile-name')?.value || '', phone: $('#profile-phone')?.value || '', updatedAt: new Date() }); };
  $('#profile-form')?.addEventListener('submit', saveProfile);
  $('#profile-name')?.closest('.dash-panel')?.querySelector('.app-button')?.addEventListener('click', saveProfile);
}
onAuthStateChanged(auth, (user) => { if (!user) window.location.replace('Login.html'); else load(user).catch((e) => console.error('Firestore account data load failed:', e)); });
