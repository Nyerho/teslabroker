import { collection, doc, getDoc, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { auth, db } from './firebase-client.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { accruedInvestment } from './investment-ledger.js';

const $ = (selector) => document.querySelector(selector);
const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
const firstValue = (profile, keys) => keys.map((key) => profile[key]).find((value) => value !== undefined && value !== null && value !== '');

async function loadDashboard(user) {
  let profile = {};
  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    if (profileSnap.exists()) profile = profileSnap.data();
  } catch (error) { console.warn('Direct profile lookup unavailable:', error.code || error.message); }
  if (!Object.keys(profile).length) {
    try { const profileQuery = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid))); if (!profileQuery.empty) profile = profileQuery.docs[0].data(); } catch (error) { console.warn('UID profile lookup unavailable:', error.code || error.message); }
  }
  let investments = [];
  try {
    const investmentSnap = await getDocs(query(collection(db, 'investments'), where('userId', '==', user.uid)));
    investments = investmentSnap.docs.map((item) => ({ id: item.id, ...item.data() }));
  } catch (error) { console.warn('Optional investment data unavailable:', error.code || error.message); }
  const name = firstValue(profile, ['name', 'displayName', 'fullName', 'username']) || user.displayName || user.email?.split('@')[0] || 'Investor';
  const balance = Number(firstValue(profile, ['availableBalance', 'currentBalance', 'balance', 'walletBalance', 'cashBalance']) || 0);
  const storedPortfolio = Number(firstValue(profile, ['portfolioValue', 'totalBalance', 'accountBalance']) || 0);
  const investmentValue = investments.reduce((sum, item) => sum + (['approved', 'active', 'recorded'].includes(String(item.status || '').toLowerCase()) ? accruedInvestment(item).currentValue : 0), 0);
  const portfolio = investmentValue ? balance + investmentValue : Number(storedPortfolio || balance);
  const returns = Number(firstValue(profile, ['totalReturns', 'returns', 'profit']) || 0);
  $('#dashboard-user-name')?.replaceChildren(document.createTextNode(name)); $('#top-user-name')?.replaceChildren(document.createTextNode(name));
  document.querySelectorAll('[data-user-avatar]').forEach((avatar) => { if (profile.photoURL || user.photoURL) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${profile.photoURL || user.photoURL}")`; avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center'; } else avatar.textContent = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(); });
  $('#dashboard-date')?.replaceChildren(document.createTextNode(new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })));
  $('#dashboard-subtitle')?.replaceChildren(document.createTextNode(`Live account data for ${profile.email || user.email || 'your account'}.`));
  $('#portfolio-value')?.replaceChildren(document.createTextNode(money(portfolio))); $('#available-balance')?.replaceChildren(document.createTextNode(money(balance)));
  $('#active-investments')?.replaceChildren(document.createTextNode(String(investments.filter((item) => String(item.status).toLowerCase() === 'active').length))); $('#investment-summary')?.replaceChildren(document.createTextNode(investments.length ? `${investments.length} Firestore record${investments.length === 1 ? '' : 's'}` : 'No investment data'));
  $('#total-returns')?.replaceChildren(document.createTextNode(money(returns))); $('#returns-summary')?.replaceChildren(document.createTextNode(returns ? 'From Firestore records' : 'No return data'));
  const list = $('#investment-list'); if (list) list.innerHTML = investments.length ? investments.map((item) => { const value = accruedInvestment(item).currentValue; return `<div class="investment-row"><span class="asset-icon asset-red">◈</span><div><strong>${esc(item.plan || item.name || item.type || 'Investment')}</strong><small>${esc(item.status || 'Recorded')} · Investment value ${money(value)}</small></div><b>${money(accruedInvestment(item).accruedProfit)}</b><span class="status status-live">${esc(item.status || 'Recorded')}</span></div>`; }).join('') : '<p class="empty-cell">No investments in Firestore.</p>';
}

document.addEventListener('DOMContentLoaded', () => { document.querySelector('[data-sidebar-toggle]')?.addEventListener('click', () => document.querySelector('#sidebar')?.classList.toggle('is-open')); onAuthStateChanged(auth, (user) => { if (!user) { window.location.replace('Login.html'); return; } loadDashboard(user).catch((error) => console.error('Dashboard Firestore load failed:', error)); }); });
