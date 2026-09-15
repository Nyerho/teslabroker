import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { auth, db } from './firebase-client.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
const money = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const empty = (columns, text = 'No records in Firestore.') => `<tr><td colspan="${columns}" class="empty-cell">${text}</td></tr>`;
const state = { admins: [], users: [], investments: [], deposits: [], withdrawals: [], audit: [], plans: [] };

function toast(title, text) {
  const node = document.createElement('div'); node.className = 'toast-message';
  node.innerHTML = `<strong>${esc(title)}</strong><span>${esc(text)}</span>`;
  document.body.appendChild(node); setTimeout(() => node.remove(), 3500);
}

function userName(idOrName) {
  const user = state.users.find((item) => item.id === idOrName || item.uid === idOrName || item.email === idOrName);
  return user?.name || user?.displayName || user?.username || user?.email || idOrName || 'Unknown user';
}

function statusClass(status) {
  const value = String(status || '').toLowerCase();
  return value.includes('pending') ? 'status-pending' : value.includes('reject') || value.includes('suspend') ? 'status-danger' : 'status-live';
}

function renderUsers() {
  const query = ($('#user-search')?.value || '').toLowerCase();
  const filter = $('#user-filter')?.value || 'all';
  const users = state.users.filter((user) => {
    const haystack = `${user.name || ''} ${user.email || ''} ${user.id}`.toLowerCase();
    const kyc = String(user.kycStatus || user.kyc || '').toLowerCase();
    const status = String(user.status || '').toLowerCase();
    return (!query || haystack.includes(query)) && (filter === 'all' || (filter === 'verified' && kyc === 'approved' || kyc === 'verified') || (filter === 'pending' && kyc === 'pending') || (filter === 'suspended' && status === 'suspended'));
  });
  const body = $('#users-admin-body'); if (!body) return;
  body.innerHTML = users.length ? users.map((user) => {
    const name = user.name || user.displayName || user.username || user.email || user.uid || user.id;
    const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    const kyc = user.kycStatus || user.kyc || 'pending';
    const status = user.status || 'active';
    return `<tr><td><div class="table-user"><span class="avatar avatar-small">${esc(initials)}</span><div><strong>${esc(name)}</strong><small>${esc(user.uid || user.id)}</small></div></div></td><td>${esc(user.email)}</td><td>$${money(user.balance)}</td><td><span class="status ${statusClass(kyc)}">${esc(kyc)}</span></td><td>${esc(user.role || 'user')}</td><td><div class="row-actions"><button data-user-action="edit" data-id="${esc(user.id)}">Edit</button><button data-user-action="suspend" data-id="${esc(user.id)}">${String(status).toLowerCase() === 'suspended' ? 'Restore' : 'Suspend'}</button><button class="danger-action" data-user-action="delete" data-id="${esc(user.id)}">Delete</button></div></td></tr>`;
  }).join('') : empty(6, 'No registered users in Firestore.');
}

function renderPlans() {
  const grid = $('#plans-admin-grid'); if (!grid) return;
  grid.innerHTML = state.plans.length ? state.plans.map((plan, index) => `<div class=\"plan-card\"><span class=\"plan-index\">${String(index + 1).padStart(2, '0')}</span><h3>${esc(plan.name || plan.title || plan.id)}</h3><p>${esc(plan.description || '')}</p><div class=\"plan-meta\"><span>Active investors</span><strong>${Number(plan.activeInvestors || 0)}</strong></div></div>`).join('') : '<p class=\"empty-cell\">No investment plans in Firestore.</p>';
}

function renderRows() {
  const pending = [...state.investments, ...state.deposits, ...state.withdrawals].filter((item) => String(item.status || '').toLowerCase() === 'pending');
  $('#stat-users')?.replaceChildren(document.createTextNode(String(state.users.length)));
  $('#stat-pending')?.replaceChildren(document.createTextNode(String(pending.length).padStart(2, '0')));
  $('#stat-balance')?.replaceChildren(document.createTextNode(`$${money(state.users.reduce((sum, user) => sum + Number(user.balance || 0), 0))}`));
  const currentAdmin = state.admins.find((admin) => admin.uid === auth.currentUser?.uid || admin.id === auth.currentUser?.uid);
  document.querySelectorAll('[data-admin-identity]').forEach((element) => { element.textContent = currentAdmin?.displayName || `${currentAdmin?.firstName || ''} ${currentAdmin?.lastName || ''}`.trim() || currentAdmin?.email || auth.currentUser?.email || 'Administrator'; });
  const queue = $('#overview-queue');
  if (queue) queue.innerHTML = pending.length ? pending.slice(0, 8).map((item) => `<div class="admin-list-row"><span class="quick-icon">${item.method ? '↓' : '◈'}</span><div><strong>${esc(item.type || item.plan || item.method || 'Approval request')}</strong><small>${esc(userName(item.userId || item.user || item.uid))} · $${money(item.amount)}</small></div><span class="status status-pending">Pending</span></div>`).join('') : '<p class="empty-cell">No pending approvals in Firestore.</p>';
  const auditRows = state.audit.slice(0, 4);
  const overviewAudit = $('#overview-audit');
  if (overviewAudit) overviewAudit.innerHTML = auditRows.length ? auditRows.map((item) => `<div class="admin-list-row"><span class="audit-dot"></span><div><strong>${esc(item.action || 'Admin event')}</strong><small>${esc(item.target || item.targetId || '')} · ${esc(item.result || 'Recorded')}</small></div><span class="status ${statusClass(item.result)}">${esc(item.result || 'Recorded')}</span></div>`).join('') : '<p class="empty-cell">No audit events in Firestore.</p>';
  const investments = $('#investments-admin-body');
  if (investments) investments.innerHTML = state.investments.length ? state.investments.map((item) => `<tr><td>${esc(userName(item.userId || item.user))}</td><td>${esc(item.plan || item.name || item.type)}</td><td>$${money(item.amount)}</td><td>${esc(item.date || item.createdAt?.toDate?.().toLocaleDateString?.() || '')}</td><td><span class="status ${statusClass(item.status)}">${esc(item.status || 'unknown')}</span></td><td>${String(item.status).toLowerCase() === 'pending' ? `<div class="row-actions"><button data-approve="investment" data-id="${esc(item.id)}">Approve</button><button class="danger-action" data-reject="investment" data-id="${esc(item.id)}">Reject</button></div>` : '—'}</td></tr>`).join('') : empty(6);
  const deposits = $('#deposits-admin-body');
  if (deposits) deposits.innerHTML = state.deposits.length ? state.deposits.map((item) => `<tr><td>${esc(userName(item.userId || item.user))}</td><td>${esc(item.method || item.type)}</td><td>$${money(item.amount)}</td><td><span class="status ${statusClass(item.status)}">${esc(item.status || 'unknown')}</span></td><td>${String(item.status).toLowerCase() === 'pending' ? `<div class="row-actions"><button data-approve="deposit" data-id="${esc(item.id)}">Approve</button><button class="danger-action" data-reject="deposit" data-id="${esc(item.id)}">Reject</button></div>` : '—'}</td></tr>`).join('') : empty(5);
  const withdrawals = $('#withdrawals-admin-body');
  if (withdrawals) withdrawals.innerHTML = state.withdrawals.length ? state.withdrawals.map((item) => `<tr><td>${esc(userName(item.userId || item.user))}</td><td>$${money(item.amount)}</td><td><span class="status ${statusClass(item.status)}">${esc(item.status || 'unknown')}</span></td><td>${String(item.status).toLowerCase() === 'pending' ? `<div class="row-actions"><button data-approve="withdrawal" data-id="${esc(item.id)}">Approve</button><button class="danger-action" data-reject="withdrawal" data-id="${esc(item.id)}">Reject</button></div>` : '—'}</td></tr>`).join('') : empty(4);
  const audit = $('#audit-admin-body');
  if (audit) audit.innerHTML = state.audit.length ? state.audit.map((item) => `<tr><td>${esc(item.time || item.createdAt?.toDate?.().toLocaleString?.() || '')}</td><td>${esc(item.admin || item.actorEmail || item.actorId || '')}</td><td>${esc(item.action)}</td><td>${esc(item.target || item.targetId || '')}</td><td><span class="status ${statusClass(item.result)}">${esc(item.result || 'Recorded')}</span></td></tr>`).join('') : empty(5, 'No audit events in Firestore.');
}

async function readCollection(name) {
  const snapshot = await getDocs(collection(db, name));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

async function loadFirestoreData() {
  const names = Object.keys(state);
  const results = await Promise.all(names.map(async (name) => {
    try { return [name, await readCollection(name === 'audit' ? 'auditLogs' : name)]; }
    catch (error) { console.warn(`Unable to read ${name}:`, error.code || error.message); return [name, []]; }
  }));
  results.forEach(([name, records]) => { state[name] = records; });
  renderUsers(); renderPlans(); renderRows(); fillUserSelects();
}

function fillUserSelects() {
  ['#balance-user', '#trade-user'].forEach((selector) => {
    const element = $(selector); if (!element) return;
    element.innerHTML = state.users.length ? state.users.map((user) => `<option value="${esc(user.id)}">${esc(userName(user.id))} · ${esc(user.email || user.uid)}</option>`).join('') : '<option value="">No registered users</option>';
  });
}

async function writeAudit(action, target, result = 'Success') {
  try { await addDoc(collection(db, 'auditLogs'), { actorId: auth.currentUser?.uid || '', actorEmail: auth.currentUser?.email || '', action, target, result, createdAt: serverTimestamp() }); } catch (error) { console.warn('Audit write failed:', error.code || error.message); }
}

function openUser(user) {
  $('#user-modal')?.classList.add('is-open'); $('#user-modal-title').textContent = user ? 'Edit user' : 'Create user';
  $('#edit-user-id').value = user?.id || ''; $('#form-user-name').value = user?.name || user?.displayName || user?.username || '';
  $('#form-user-email').value = user?.email || ''; $('#form-user-role').value = user?.role || 'user'; $('#form-user-password').value = '';
  $('#form-user-kyc').value = user?.kycStatus || user?.kyc || 'pending';
}

function wireEvents() {
  const activateTab = (tab) => {
    const target = $(`#tab-${tab}`) ? tab : 'overview';
    $$('.admin-tab').forEach((item) => item.classList.toggle('active', item.id === `tab-${target}`));
    $$('[data-admin-tab]').forEach((item) => item.classList.toggle('active', item.dataset.adminTab === target));
  };
  $$('[data-admin-tab]').forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); const tab = link.dataset.adminTab; activateTab(tab); history.replaceState(null, '', `#${tab}`); }));
  activateTab(location.hash.slice(1));
  $('[data-open-user]')?.addEventListener('click', () => openUser()); $('[data-close-modal]')?.addEventListener('click', () => $('#user-modal')?.classList.remove('is-open'));
  $('#user-modal')?.addEventListener('click', (event) => { if (event.target.id === 'user-modal') $('#user-modal').classList.remove('is-open'); });
  $('#user-search')?.addEventListener('input', renderUsers); $('#user-filter')?.addEventListener('change', renderUsers); $('[data-sidebar-toggle]')?.addEventListener('click', () => $('#sidebar')?.classList.toggle('is-open'));
  $('#user-form')?.addEventListener('submit', async (event) => { event.preventDefault(); const id = $('#edit-user-id').value || crypto.randomUUID(); const payload = { name: $('#form-user-name').value.trim(), email: $('#form-user-email').value.trim(), role: $('#form-user-role').value.toLowerCase(), kycStatus: $('#form-user-kyc').value.toLowerCase(), status: 'active', uid: id, updatedAt: serverTimestamp() }; await setDoc(doc(db, 'users', id), payload, { merge: true }); await writeAudit($('#edit-user-id').value ? 'Edited user profile' : 'Created user profile', id); $('#user-modal')?.classList.remove('is-open'); await loadFirestoreData(); toast('Firestore saved', 'The user profile was saved to Firestore.'); });
  document.body.addEventListener('click', async (event) => { const action = event.target.closest('[data-approve], [data-reject]'); if (!action) return; const type = action.dataset.approve || action.dataset.reject; const collectionName = type === 'investment' ? 'investments' : `${type}s`; const id = action.dataset.id; const status = action.dataset.approve ? 'approved' : 'rejected'; await updateDoc(doc(db, collectionName, id), { status, reviewedBy: auth.currentUser?.uid || '', reviewedAt: serverTimestamp() }); await writeAudit(`${status} ${type}`, id); await loadFirestoreData(); toast('Firestore updated', `${type} marked ${status}.`); });
}

document.addEventListener('DOMContentLoaded', () => { wireEvents(); loadFirestoreData().catch((error) => { console.error('Firestore load failed:', error); renderUsers(); renderPlans(); renderRows(); }); });
