document.addEventListener('DOMContentLoaded', async () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
      window.location.href = '/admin/login';
    });
  }

  const requireAdmin = async () => {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) {
      window.location.href = '/admin/login';
      return null;
    }
    const data = await res.json();
    if (data.user.role !== 'admin') {
      window.location.href = '/login';
      return null;
    }
    return data;
  };

  const adminData = await requireAdmin();
  if (!adminData) return;

  const renderDashboardStats = async () => {
    const response = await fetch('/api/admin/dashboard', { credentials: 'same-origin' });
    if (!response.ok) return;

    const data = await response.json();
    document.getElementById('totalComplaints').textContent = data.totals.totalComplaints;
    document.getElementById('openComplaints').textContent = data.totals.openComplaints;
    document.getElementById('resolvedComplaints').textContent = data.totals.resolvedComplaints;
    document.getElementById('activeUsers').textContent = data.totals.activeUsers;

    renderChart('categoryChart', data.byCategory, 'category');
    renderChart('statusChart', data.byStatus, 'status');
  };

  const renderChart = (elementId, entries, key) => {
    const el = document.getElementById(elementId);
    if (!el || !entries || !entries.length) {
      if (el) el.innerHTML = '<p>No data</p>';
      return;
    }

    const total = entries.reduce((sum, item) => sum + Number(item.total || 0), 0);
    el.innerHTML = entries.map((item) => {
      const share = total ? ((Number(item.total) / total) * 100).toFixed(0) : 0;
      return `
        <div class="chart-row">
          <div class="chart-label">${item[key]} <span>${item.total}</span></div>
          <div class="chart-bar"><div style="width:${share}%"></div></div>
        </div>
      `;
    }).join('');
  };

  const renderComplaints = async () => {
    const response = await fetch('/api/complaints', { credentials: 'same-origin' });
    if (!response.ok) return;
    const complaints = await response.json();
    const list = document.getElementById('complaintList');
    if (!list) return;

    list.innerHTML = complaints.map((item) => `
      <div class="card">
        <div class="card-header">
          <strong>#${item.id} ${item.title}</strong>
          <span class="badge ${item.priority.toLowerCase()}">${item.priority}</span>
        </div>
        <div class="meta">Submitted by ${item.student_name} · ${item.category} · ${item.location || 'Campus'}</div>
        <div class="meta">Status: ${item.status}</div>
        <div class="meta">${item.description}</div>
        <div class="actions-row">
          <select data-id="${item.id}" class="statusSelect">
            <option value="Open" ${item.status === 'Open' ? 'selected' : ''}>Open</option>
            <option value="In Progress" ${item.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Resolved" ${item.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
            <option value="Closed" ${item.status === 'Closed' ? 'selected' : ''}>Closed</option>
          </select>
          <button data-id="${item.id}" class="btn small updateStatusBtn">Update</button>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.updateStatusBtn').forEach((button) => {
      button.addEventListener('click', async () => {
        const complaintId = button.dataset.id;
        const select = document.querySelector(`.statusSelect[data-id="${complaintId}"]`);
        const status = select.value;

        const result = await fetch(`/api/admin/complaints/${complaintId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ status, note: `Marked as ${status}` }),
        });

        if (result.ok) {
          window.location.reload();
        }
      });
    });
  };

  const renderUsers = async () => {
    const response = await fetch('/api/admin/users', { credentials: 'same-origin' });
    if (!response.ok) return;
    const users = await response.json();
    const list = document.getElementById('userList');
    if (!list) return;

    list.innerHTML = users.map((user) => `
      <div class="card">
        <div class="card-header">
          <strong>${user.name}</strong>
          <span class="badge ${user.role === 'admin' ? 'open' : 'resolved'}">${user.role}</span>
        </div>
        <div class="meta">${user.email}</div>
        <div class="meta">Status: ${user.is_active ? 'Active' : 'Inactive'}</div>
        <button data-id="${user.id}" class="btn small toggleUserBtn">${user.is_active ? 'Deactivate' : 'Activate'}</button>
      </div>
    `).join('');

    document.querySelectorAll('.toggleUserBtn').forEach((button) => {
      button.addEventListener('click', async () => {
        const userId = button.dataset.id;
        const userRes = await fetch(`/api/admin/users/${userId}/toggle-status`, {
          method: 'PATCH',
          credentials: 'same-origin',
        });
        if (userRes.ok) window.location.reload();
      });
    });
  };

  if (document.getElementById('categoryChart')) {
    await renderDashboardStats();
  }

  if (document.getElementById('complaintList')) {
    await renderComplaints();
  }

  if (document.getElementById('userList')) {
    await renderUsers();
  }
});
