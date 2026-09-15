import { addDoc, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';

const $ = (selector) => document.querySelector(selector);
const notice = (text, error = false) => { let node = $('#financial-form-message'); if (!node) { node = document.createElement('p'); node.id = 'financial-form-message'; document.querySelector('form')?.prepend(node); } node.textContent = text; node.style.color = error ? '#b3132b' : '#198a56'; };

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.replace('Login.html'); return; }
  const depositForm = $('#deposit-form');
  depositForm?.addEventListener('submit', async (event) => { event.preventDefault(); const button = depositForm.querySelector('button[type="submit"]'); const amount = Number($('#deposit-amount').value); if (!Number.isFinite(amount) || amount < 100) return notice('Enter a deposit of at least $100.00.', true); button.disabled = true; try { await addDoc(collection(db, 'deposits'), { userId: user.uid, amount, method: $('#deposit-method').value, reference: $('#deposit-reference').value.trim(), note: $('#deposit-note').value.trim(), status: 'pending', createdAt: serverTimestamp() }); depositForm.reset(); notice('Deposit submitted. It is pending admin confirmation.'); } catch (error) { notice(error.message || 'The deposit could not be submitted.', true); } finally { button.disabled = false; } });
  const withdrawalForm = $('#withdrawal-form');
  withdrawalForm?.addEventListener('submit', async (event) => { event.preventDefault(); const button = withdrawalForm.querySelector('button[type="submit"]'); const amount = Number($('#withdrawal-amount').value); if (!Number.isFinite(amount) || amount <= 0) return notice('Enter a valid withdrawal amount.', true); button.disabled = true; try { await addDoc(collection(db, 'withdrawals'), { userId: user.uid, amount, method: $('#withdrawal-method').value, destination: $('#withdrawal-destination').value.trim(), accountName: $('#withdrawal-account-name').value.trim(), bankName: $('#withdrawal-bank-name').value.trim(), note: $('#withdrawal-note').value.trim(), status: 'pending', createdAt: serverTimestamp() }); withdrawalForm.reset(); notice('Withdrawal submitted. It is pending admin confirmation.'); } catch (error) { notice(error.message || 'The withdrawal could not be submitted.', true); } finally { button.disabled = false; } });
});
