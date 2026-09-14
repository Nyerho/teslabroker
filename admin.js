const API_BASE = "/api/admin"; // backend will serve these routes; update as needed

async function apiGET(path) {
  const res = await fetch(API_BASE + path, { credentials: "include" });
  if (!res.ok) throw new Error(`GET ${path} failed`);
  return res.json();
}
async function apiPOST(path, body) {
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed`);
  return res.json();
}
async function apiPUT(path, body) {
  const res = await fetch(API_BASE + path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PUT ${path} failed`);
  return res.json();
}
async function apiDELETE(path) {
  const res = await fetch(API_BASE + path, { method: "DELETE", credentials: "include" });
  if (!res.ok) throw new Error(`DELETE ${path} failed`);
  return res.json();
}

// Users CRUD
async function loadUsers() {
  const users = await apiGET("/users");
  const tbody = document.getElementById("users-table-body");
  tbody.innerHTML = "";
  users.forEach(u => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>${u.role || "user"}</td>
      <td>
        <button data-id="${u.id}" class="btn btn-info" data-action="impersonate">Impersonate</button>
        <button data-id="${u.id}" class="btn btn-primary" data-action="edit">Edit</button>
        <button data-id="${u.id}" class="btn btn-primary" data-action="delete">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function createUser(e) {
  e.preventDefault();
  const name = document.getElementById("user-name").value.trim();
  const email = document.getElementById("user-email").value.trim();
  const password = document.getElementById("user-password").value.trim();
  await apiPOST("/users", { name, email, password });
  e.target.reset();
  await loadUsers();
}

function usersTableHandler(e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (action === "delete") return apiDELETE(`/users/${id}`).then(loadUsers);
  if (action === "edit") {
    const name = prompt("New name:");
    const email = prompt("New email:");
    if (name || email) return apiPUT(`/users/${id}`, { name, email }).then(loadUsers);
  }
  if (action === "impersonate") {
    // Admin impersonation (backend must issue admin-access token that allows acting as user)
    return apiPOST(`/users/${id}/impersonate`, {}).then(() => alert("Impersonation token issued"));
  }
}

// Account controls
async function applyAccountAction(e) {
  e.preventDefault();
  const userId = document.getElementById("account-user-id").value.trim();
  const amount = Number(document.getElementById("account-amount").value);
  const action = document.getElementById("account-action").value;

  if (action === "add_profit") {
    await apiPOST(`/accounts/${userId}/profit`, { amount });
  } else if (action === "update_balance") {
    await apiPUT(`/accounts/${userId}/balance`, { amount });
  } else if (action === "subtract_withdrawal") {
    await apiPOST(`/accounts/${userId}/withdrawals/subtract`, { amount });
  }
  e.target.reset();
  alert("Account action applied");
}

// Deposits
async function loadDeposits() {
  const deposits = await apiGET("/deposits");
  const tbody = document.getElementById("deposits-table-body");
  tbody.innerHTML = "";
  deposits.forEach(d => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${d.id}</td><td>${d.userId}</td><td>${d.amount}</td><td>${d.status}</td>
      <td>
        <button data-id="${d.id}" class="btn btn-primary" data-action="approve-deposit">Approve</button>
        <button data-id="${d.id}" class="btn btn-primary" data-action="reject-deposit">Reject</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function depositsHandler(e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (action === "approve-deposit") await apiPOST(`/deposits/${id}/approve`, {});
  if (action === "reject-deposit") await apiPOST(`/deposits/${id}/reject`, {});
  await loadDeposits();
}

// Withdrawals
async function loadWithdrawals() {
  const withdrawals = await apiGET("/withdrawals");
  const tbody = document.getElementById("withdrawals-table-body");
  tbody.innerHTML = "";
  withdrawals.forEach(w => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${w.id}</td><td>${w.userId}</td><td>${w.amount}</td><td>${w.status}</td>
      <td>
        <button data-id="${w.id}" class="btn btn-primary" data-action="approve-withdrawal">Approve</button>
        <button data-id="${w.id}" class="btn btn-primary" data-action="reject-withdrawal">Reject</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function withdrawalsHandler(e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");
  if (action === "approve-withdrawal") await apiPOST(`/withdrawals/${id}/approve`, {});
  if (action === "reject-withdrawal") await apiPOST(`/withdrawals/${id}/reject`, {});
  await loadWithdrawals();
}

// Global History (audit log)
async function loadHistory() {
  const events = await apiGET("/history");
  const ul = document.getElementById("history-list");
  ul.innerHTML = "";
  events.forEach(ev => {
    const li = document.createElement("li");
    li.textContent = `[${ev.timestamp}] ${ev.actor} -> ${ev.action} (${ev.details || ""})`;
    ul.appendChild(li);
  });
}

// Wire up events and initial load
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("create-user-form").addEventListener("submit", createUser);
  document.getElementById("users-table-body").addEventListener("click", usersTableHandler);
  document.getElementById("account-update-form").addEventListener("submit", applyAccountAction);
  document.getElementById("deposits-table-body").addEventListener("click", depositsHandler);
  document.getElementById("withdrawals-table-body").addEventListener("click", withdrawalsHandler);

  // Initial loads
  loadUsers().catch(console.error);
  loadDeposits().catch(console.error);
  loadWithdrawals().catch(console.error);
  loadHistory().catch(console.error);
});