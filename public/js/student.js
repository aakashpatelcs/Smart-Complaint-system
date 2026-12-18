document.addEventListener('DOMContentLoaded', async () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.href = '/login';
      } catch (error) {
        console.error('Logout failed', error);
      }
    });
  }

  const requireAuth = async () => {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) {
      window.location.href = '/login';
      return null;
    }
    return await res.json();
  };

  const userData = await requireAuth();
  if (!userData || userData.user.role !== 'student') {
    if (window.location.pathname.startsWith('/admin')) {
      window.location.href = '/admin/login';
    }
    return;
  }

  const welcomeName = document.getElementById('welcomeName');
  if (welcomeName) welcomeName.textContent = `Welcome, ${userData.user.name}`;

  const renderStats = async () => {
    const complaintsRes = await fetch('/api/complaints', { credentials: 'same-origin' });
    const complaints = complaintsRes.ok ? await complaintsRes.json() : [];
    const inProgress = complaints.filter((item) => item.status === 'In Progress').length;
    const resolved = complaints.filter((item) => item.status === 'Resolved').length;
    const total = complaints.length;
    const notificationRes = await fetch('/api/notifications', { credentials: 'same-origin' });
    const notifications = notificationRes.ok ? await notificationRes.json() : [];

    const totalEl = document.getElementById('totalComplaints');
    const inProgressEl = document.getElementById('inProgressCount');
    const resolvedEl = document.getElementById('resolvedCount');
    const notificationEl = document.getElementById('notificationCount');

    if (totalEl) totalEl.textContent = total;
    if (inProgressEl) inProgressEl.textContent = inProgress;
    if (resolvedEl) resolvedEl.textContent = resolved;
    if (notificationEl) notificationEl.textContent = notifications.length;
  };

  const renderRecentComplaints = async () => {
    const complaintsRes = await fetch('/api/complaints', { credentials: 'same-origin' });
    const complaints = complaintsRes.ok ? await complaintsRes.json() : [];
    const list = document.getElementById('recentComplaints');
    if (!list) return;

    if (!complaints.length) {
      list.innerHTML = '<div class="card"><p>No complaints yet.</p></div>';
      return;
    }

    list.innerHTML = complaints.slice(0, 4).map((item) => `
      <div class="card">
        <div class="card-header">
          <strong>#${item.id} ${item.title}</strong>
          <span class="badge ${item.priority.toLowerCase()}">${item.priority}</span>
        </div>
        <div class="meta">Status: ${item.status} · ${item.category} · ${item.location || 'Campus'} </div>
        <div class="meta">Submitted: ${new Date(item.created_at).toLocaleString()}</div>
        <a class="btn small" href="/complaint-details?id=${item.id}">View</a>
      </div>
    `).join('');
  };

  const renderComplaintHistory = async () => {
    const complaintsRes = await fetch('/api/complaints', { credentials: 'same-origin' });
    const complaints = complaintsRes.ok ? await complaintsRes.json() : [];
    const list = document.getElementById('complaintHistoryList');
    if (!list) return;

    if (!complaints.length) {
      list.innerHTML = '<div class="card"><p>No complaints found.</p></div>';
      return;
    }

    list.innerHTML = complaints.map((item) => `
      <div class="card">
        <div class="card-header">
          <strong>#${item.id} ${item.title}</strong>
          <span class="badge ${item.status.toLowerCase().replace(/\s+/g, '-')}">${item.status}</span>
        </div>
        <div class="meta">${item.description}</div>
        <div class="meta">Priority: ${item.priority} · Category: ${item.category} · Location: ${item.location || 'N/A'}</div>
        <div class="meta">Submitted: ${new Date(item.created_at).toLocaleString()}</div>
        <a class="btn small" href="/complaint-details?id=${item.id}">Open</a>
      </div>
    `).join('');
  };

  const renderComplaintDetail = async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const detailView = document.getElementById('detailView');
    if (!detailView || !id) return;

    const res = await fetch(`/api/complaints/${id}`, { credentials: 'same-origin' });
    if (!res.ok) {
      detailView.innerHTML = '<p>Complaint not found.</p>';
      return;
    }

    const { complaint, updates, feedback } = await res.json();
    detailView.innerHTML = `
      <h3>#${complaint.id}: ${complaint.title}</h3>
      <div class="meta"><strong>Category:</strong> ${complaint.category}</div>
      <div class="meta"><strong>Status:</strong> ${complaint.status}</div>
      <div class="meta"><strong>Priority:</strong> ${complaint.priority}</div>
      <div class="meta"><strong>Location:</strong> ${complaint.location || 'N/A'}</div>
      <p>${complaint.description}</p>
      <h4>Updates</h4>
      ${updates.length ? updates.map((item) => `<p class="meta">${new Date(item.created_at).toLocaleString()} - ${item.message}</p>`).join('') : '<p>No updates yet.</p>'}
      <h4>Feedback</h4>
      ${feedback.length ? feedback.map((item) => `<p class="meta">${item.user_name}: ${item.rating}/5 - ${item.comment || 'No comment'}</p>`).join('') : '<p>No feedback yet.</p>'}
    `;
  };

  const renderFeedback = async () => {
    const complaintsRes = await fetch('/api/complaints', { credentials: 'same-origin' });
    const complaints = complaintsRes.ok ? await complaintsRes.json() : [];
    const feedbackView = document.getElementById('feedbackView');
    if (!feedbackView) return;

    if (!complaints.length) {
      feedbackView.innerHTML = '<div class="card"><p>No complaints available to rate.</p></div>';
      return;
    }

    feedbackView.innerHTML = complaints.map((item) => `
      <div class="card">
        <div class="card-header">
          <strong>#${item.id} ${item.title}</strong>
          <span class="badge ${item.status.toLowerCase().replace(/\s+/g, '-')}">${item.status}</span>
        </div>
        <div class="meta">${item.description}</div>
        <form class="feedbackForm" data-id="${item.id}">
          <label>Rating
            <select name="rating">
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Good</option>
              <option value="3">3 - Average</option>
              <option value="2">2 - Poor</option>
              <option value="1">1 - Very poor</option>
            </select>
          </label>
          <label>Comment
            <textarea name="comment" rows="3" placeholder="Share your experience..."></textarea>
          </label>
          <button type="submit" class="btn small">Submit feedback</button>
        </form>
      </div>
    `).join('');

    document.querySelectorAll('.feedbackForm').forEach((form) => {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const complaintId = form.dataset.id;
        const rating = form.querySelector('select[name="rating"]').value;
        const comment = form.querySelector('textarea[name="comment"]').value;

        const response = await fetch(`/api/complaints/${complaintId}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ rating, comment }),
        });

        const result = await response.json();
        if (!response.ok) {
          alert(result.message || 'Failed to submit feedback');
          return;
        }

        alert('Feedback submitted successfully');
        window.location.reload();
      });
    });
  };

  const complaintForm = document.getElementById('complaintForm');
  if (complaintForm) {
    complaintForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        category: document.getElementById('category').value,
        location: document.getElementById('location').value.trim(),
      };

      const messageEl = document.getElementById('complaintMessage');
      try {
        const response = await fetch('/api/complaints', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(payload),
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to submit complaint');

        messageEl.className = 'message success';
        messageEl.textContent = `Complaint submitted successfully. Duplicate warning: ${data.duplicateWarning ? 'Possible duplicate detected' : 'None'} | Priority: ${data.detectedPriority.priority}`;
        complaintForm.reset();
        setTimeout(() => window.location.href = '/complaint-history', 800);
      } catch (error) {
        messageEl.className = 'message error';
        messageEl.textContent = error.message;
      }
    });
  }

  if (document.getElementById('recentComplaints')) {
    await renderStats();
    await renderRecentComplaints();
  }

  if (document.getElementById('complaintHistoryList')) {
    await renderComplaintHistory();
  }

  if (document.getElementById('detailView')) {
    await renderComplaintDetail();
  }

  if (document.getElementById('feedbackView')) {
    await renderFeedback();
  }
});
