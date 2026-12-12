const user = getUser();
if (!user || !getToken() || user.role !== 'admin') {
  window.location.href = 'login.html';
}

document.getElementById('profName').textContent = user.name;
document.getElementById('profEmail').textContent = user.email;

let adminResFilter = 'all';

function showAdminAlert(msg, type = 'success') {
  const box = document.getElementById('adminAlert');
  box.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  setTimeout(() => (box.innerHTML = ''), 4000);
}

function showSection(name, btn) {
  document.querySelectorAll('.admin-section').forEach((s) => (s.style.display = 'none'));
  document.getElementById(`sec-${name}`).style.display = 'block';
  document.querySelectorAll('.sidebar-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  if (name === 'overview') loadStats();
  if (name === 'students') loadStudents();
  if (name === 'faculty') loadFaculty();
  if (name === 'resources') loadAdminResources();
  if (name === 'activities') loadActivities();
}

async function loadStats() {
  try {
    const data = await apiRequest('/admin/stats');
    const s = data.stats;
    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card"><h3>${s.totalStudents}</h3><p>Total Students</p></div>
      <div class="stat-card"><h3>${s.totalFaculty}</h3><p>Total Faculty</p></div>
      <div class="stat-card"><h3>${s.totalResources}</h3><p>Total Resources</p></div>
      <div class="stat-card"><h3>${s.pendingReviews}</h3><p>Pending Reviews</p></div>
      <div class="stat-card"><h3>${s.approvedResources}</h3><p>Approved Resources</p></div>
      <div class="stat-card"><h3>${s.rejectedResources}</h3><p>Rejected Resources</p></div>
      <div class="stat-card"><h3>${s.publishedResources}</h3><p>Published Resources</p></div>
    `;
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

async function loadStudents() {
  const search = document.getElementById('studentSearch').value.trim();
  const q = search ? `&search=${encodeURIComponent(search)}` : '';
  try {
    const data = await apiRequest(`/admin/users?role=student${q}`);
    renderUserTable('studentsTable', data.users, loadStudents);
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

async function loadFaculty() {
  const search = document.getElementById('facultySearch').value.trim();
  const q = search ? `&search=${encodeURIComponent(search)}` : '';
  try {
    const data = await apiRequest(`/admin/users?role=faculty${q}`);
    renderUserTable('facultyTable', data.users, loadFaculty);
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

function renderUserTable(containerId, users, reloadFn) {
  const el = document.getElementById(containerId);
  if (users.length === 0) {
    el.innerHTML = '<div class="empty-state">No users found.</div>';
    return;
  }
  el.innerHTML = `
    <table>
      <thead>
        <tr><th>Name</th><th>Email</th><th>Joined</th><th>Status</th><th>Action</th></tr>
      </thead>
      <tbody>
        ${users
          .map(
            (u) => `
          <tr>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${new Date(u.createdAt).toLocaleDateString()}</td>
            <td><span class="badge ${u.isActive !== false ? 'badge-approved' : 'badge-rejected'}">${u.isActive !== false ? 'Active' : 'Inactive'}</span></td>
            <td>
              <button class="btn btn-sm ${u.isActive !== false ? 'btn-danger' : 'btn-success'}" onclick="toggleUser('${u._id}', '${containerId}')">
                ${u.isActive !== false ? 'Deactivate' : 'Activate'}
              </button>
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

async function toggleUser(userId, containerId) {
  try {
    const data = await apiRequest(`/admin/users/${userId}/toggle-active`, { method: 'PATCH' });
    showAdminAlert(data.message, 'success');
    if (containerId === 'studentsTable') loadStudents();
    else loadFaculty();
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

document.getElementById('addFacultyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/admin/faculty', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('facName').value.trim(),
        email: document.getElementById('facEmail').value.trim(),
        password: document.getElementById('facPassword').value,
      }),
    });
    showAdminAlert('Faculty account created!', 'success');
    e.target.reset();
    loadFaculty();
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
});

document.querySelectorAll('#adminResFilters .filter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#adminResFilters .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    adminResFilter = btn.dataset.status;
    loadAdminResources();
  });
});

async function loadAdminResources() {
  const search = document.getElementById('adminResSearch').value.trim();
  const params = new URLSearchParams();
  if (adminResFilter !== 'all') params.append('status', adminResFilter);
  if (search) params.append('search', search);

  try {
    const data = await apiRequest(`/admin/resources?${params.toString()}`);
    const el = document.getElementById('adminResourcesTable');
    if (data.resources.length === 0) {
      el.innerHTML = '<div class="empty-state">No resources found.</div>';
      return;
    }
    el.innerHTML = `
      <table>
        <thead>
          <tr><th>Title</th><th>Subject</th><th>Uploader</th><th>Status</th><th>Published</th><th>Versions</th></tr>
        </thead>
        <tbody>
          ${data.resources
            .map(
              (r) => `
            <tr>
              <td>${r.title}</td>
              <td>${r.subject}</td>
              <td>${r.uploadedBy?.name || 'Unknown'}</td>
              <td><span class="badge badge-${r.status}">${r.status.replace('_', ' ')}</span></td>
              <td>${r.isPublished ? 'Yes' : 'No'}</td>
              <td><button class="btn btn-secondary btn-sm" onclick="viewAdminVersions('${r._id}')">v${r.currentVersion} History</button></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

async function viewAdminVersions(resourceId) {
  document.getElementById('modal').classList.add('open');
  document.getElementById('modalBody').innerHTML = '<p>Loading...</p>';
  try {
    const data = await apiRequest(`/resources/${resourceId}/versions`);
    document.getElementById('modalBody').innerHTML = data.versions
      .map(
        (v) => `
      <div style="border-bottom: 1px solid #e2e8f0; padding: 0.6rem 0;">
        <strong>Version ${v.versionNumber}</strong> — ${v.originalFileName || 'File'}<br/>
        <span class="meta">${new Date(v.uploadedAt).toLocaleString()}</span><br/>
        <a href="${FILE_BASE}${v.filePath}" target="_blank" class="btn btn-secondary btn-sm" style="margin-top:0.3rem;">Open</a>
      </div>
    `
      )
      .join('');
  } catch (err) {
    document.getElementById('modalBody').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
}

async function loadActivities() {
  try {
    const data = await apiRequest('/admin/activities');
    const el = document.getElementById('activitiesList');
    if (data.activities.length === 0) {
      el.innerHTML = '<div class="empty-state">No recent activities.</div>';
      return;
    }
    el.innerHTML = data.activities
      .map(
        (a) => `
      <div style="border-bottom: 1px solid #e2e8f0; padding: 0.7rem 0;">
        <strong>${a.type}</strong> — ${a.description}<br/>
        <span class="meta">${new Date(a.date).toLocaleString()}</span>
      </div>
    `
      )
      .join('');
  } catch (err) {
    showAdminAlert(err.message, 'error');
  }
}

loadStats();
