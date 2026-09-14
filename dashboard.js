import { collection, doc, getDoc, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { auth, db } from './firebase-client.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';

const $ = (selector) => document.querySelector(selector);
const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));

async function loadDashboard(user) {
  const profileSnap = await getDoc(doc(db, 'users', user.uid));
  const profile = profileSnap.exists() ? profileSnap.data() : {};
  const investmentSnap = await getDocs(query(collection(db, 'investments'), where('userId', '==', user.uid)));
  const investments = investmentSnap.docs.map((item) => ({ id: item.id, ...item.data() }));
  const portfolio = Number(profile.portfolioValue || profile.balance || 0);
  const available = Number(profile.availableBalance || profile.balance || 0);
  const returns = Number(profile.totalReturns || 0);
  $('#dashboard-date')?.replaceChildren(document.createTextNode(new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })));
  $('#dashboard-subtitle')?.replaceChildren(document.createTextNode(profile.email ? `Live account data for ${profile.email}.` : 'Your live account data will appear here from Firestore.'));
  $('#portfolio-value')?.replaceChildren(document.createTextNode(money(portfolio)));
  $('#available-balance')?.replaceChildren(document.createTextNode(money(available)));
  $('#active-investments')?.replaceChildren(document.createTextNode(String(investments.filter((item) => String(item.status).toLowerCase() === 'active').length)));
  $('#investment-summary')?.replaceChildren(document.createTextNode(investments.length ? `${investments.length} Firestore record${investments.length === 1 ? '' : 's'}` : 'No investment data'));
  $('#total-returns')?.replaceChildren(document.createTextNode(money(returns)));
  $('#returns-summary')?.replaceChildren(document.createTextNode(returns ? 'From Firestore records' : 'No return data'));
  const list = $('#investment-list');
  if (list) list.innerHTML = investments.length ? investments.map((item) => `<div class="investment-row"><span class="asset-icon asset-red">◈</span><div><strong>${esc(item.plan || item.name || item.type || 'Investment')}</strong><small>${esc(item.status || 'Recorded')}</small></div><b>${money(item.returnAmount || item.returns || 0)}</b><span class="status status-live">${esc(item.status || 'Recorded')}</span></div>`).join('') : '<p class="empty-cell">No investments in Firestore.</p>';
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('[data-sidebar-toggle]')?.addEventListener('click', () => document.querySelector('#sidebar')?.classList.toggle('is-open'));
  onAuthStateChanged(auth, (user) => {
    if (!user) { window.location.replace('Login.html'); return; }
    loadDashboard(user).catch((error) => console.error('Dashboard Firestore load failed:', error));
  });
});
