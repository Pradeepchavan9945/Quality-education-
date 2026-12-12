const user = getUser();
if (!user || !getToken()) {
  window.location.href = 'login.html';
}

document.getElementById('welcomeTitle').textContent = `Welcome, ${user.name}`;
document.getElementById('userRoleInfo').textContent = `Role: ${user.role.toUpperCase()} (${user.email})`;

let currentFilter = 'all';

function showGlobalAlert(msg, type = 'success') {
  const box = document.getElementById('globalAlert');
  box.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  setTimeout(() => (box.innerHTML = ''), 4000);
}

function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
}

// ================= STUDENT DASHBOARD =================
if (user.role === 'student') {
  document.getElementById('studentUploadSection').style.display = 'block';
  loadStudentResources();

  document.getElementById('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', document.getElementById('resTitle').value.trim());
    formData.append('subject', document.getElementById('resSubject').value.trim());
    formData.append('description', document.getElementById('resDesc').value.trim());
    formData.append('keywords', document.getElementById('resKeywords').value.trim());
    formData.append('file', document.getElementById('resFile').files[0]);

    try {
      await apiRequest('/resources/upload', { method: 'POST', body: formData });
      showGlobalAlert('Resource uploaded successfully!', 'success');
      e.target.reset();
      loadStudentResources();
    } catch (err) {
      showGlobalAlert(err.message, 'error');
    }
  });
}

async function loadStudentResources() {
  const container = document.getElementById('resourcesContainer');
  container.innerHTML = '<div class="empty-state">Loading your resources...</div>';
  try {
    const data = await apiRequest('/resources/my');
    if (data.resources.length === 0) {
      container.innerHTML = '<div class="empty-state">You have not uploaded any resources yet.</div>';
      return;
    }

    container.innerHTML = data.resources
      .map(
        (res) => `
      <div class="resource-card">
        <div>
          <span class="badge badge-${res.status}">${res.status.replace('_', ' ')}</span>
          ${res.isPublished ? '<span class="badge badge-published">Published</span>' : ''}
          <h3 style="margin-top: 0.5rem;">${res.title}</h3>
          <p class="meta"><strong>Subject:</strong> ${res.subject}</p>
          <p class="meta"><strong>Version:</strong> v${res.currentVersion}</p>
          <p class="meta"><strong>Uploaded:</strong> ${new Date(res.createdAt).toLocaleDateString()}</p>
        </div>
        <div class="actions">
          <a href="${FILE_BASE}${res.filePath}" target="_blank" class="btn btn-secondary btn-sm">Preview</a>
          <button class="btn btn-secondary btn-sm" onclick="viewHistory('${res._id}')">Versions</button>
          <button class="btn btn-secondary btn-sm" onclick="viewFeedback('${res._id}')">Feedback</button>
          ${
            res.status === 'changes_requested'
              ? `<button class="btn btn-warning btn-sm" onclick="openRevisionModal('${res._id}')">Upload Revised Version</button>`
              : ''
          }
        </div>
      </div>
    `
      )
      .join('');
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function openRevisionModal(resourceId) {
  openModal(
    'Upload Revised Version',
    `
    <form id="revisionForm">
      <div class="form-group">
        <label for="revFile">Select Corrected File (PDF, DOC, DOCX)</label>
        <input type="file" id="revFile" accept=".pdf,.doc,.docx" required />
      </div>
      <button type="submit" class="btn btn-warning">Submit New Version</button>
    </form>
  `
  );

  document.getElementById('revisionForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('file', document.getElementById('revFile').files[0]);
    try {
      await apiRequest(`/resources/${resourceId}/versions`, { method: 'POST', body: formData });
      closeModal();
      showGlobalAlert('New version uploaded! Status reset to pending.', 'success');
      loadStudentResources();
    } catch (err) {
      alert(err.message);
    }
  });
}

// ================= FACULTY / ADMIN DASHBOARD =================
if (user.role === 'faculty' || user.role === 'admin') {
  document.getElementById('facultyControls').style.display = 'block';
  loadFacultyResources();

  document.querySelectorAll('#filterTabs .filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filterTabs .filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.status;
      loadFacultyResources();
    });
  });

  document.getElementById('facultySearch').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') loadFacultyResources();
  });
}

async function loadFacultyResources() {
  const container = document.getElementById('resourcesContainer');
  container.innerHTML = '<div class="empty-state">Loading resources...</div>';
  const search = document.getElementById('facultySearch').value.trim();
  const params = new URLSearchParams();
  if (currentFilter !== 'all') params.append('status', currentFilter);
  if (search) params.append('search', search);

  try {
    const data = await apiRequest(`/resources?${params.toString()}`);
    if (data.resources.length === 0) {
      container.innerHTML = '<div class="empty-state">No resources match your filter.</div>';
      return;
    }

    container.innerHTML = data.resources
      .map(
        (res) => `
      <div class="resource-card">
        <div>
          <span class="badge badge-${res.status}">${res.status.replace('_', ' ')}</span>
          ${res.isPublished ? '<span class="badge badge-published">Published</span>' : ''}
          <h3 style="margin-top: 0.5rem;">${res.title}</h3>
          <p class="meta"><strong>Subject:</strong> ${res.subject}</p>
          <p class="meta"><strong>Uploaded By:</strong> ${res.uploadedBy?.name || 'Unknown'}</p>
          <p class="meta"><strong>Version:</strong> v${res.currentVersion} • ${new Date(res.createdAt).toLocaleDateString()}</p>
        </div>
        <div class="actions">
          <a href="${FILE_BASE}${res.filePath}" target="_blank" class="btn btn-secondary btn-sm">Preview / Download</a>
          <button class="btn btn-secondary btn-sm" onclick="viewHistory('${res._id}')">Versions</button>
          <button class="btn btn-primary btn-sm" onclick="openReviewModal('${res._id}', '${res.title.replace(/'/g, "\\'")}')">Review</button>
          ${
            res.status === 'approved'
              ? `<button class="btn ${res.isPublished ? 'btn-warning' : 'btn-success'} btn-sm" onclick="togglePublish('${res._id}')">
                  ${res.isPublished ? 'Unpublish' : 'Publish'}
                </button>`
              : ''
          }
        </div>
      </div>
    `
      )
      .join('');
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function openReviewModal(resourceId, title) {
  openModal(
    `Review: ${title}`,
    `
    <form id="reviewForm">
      <div class="form-group">
        <label for="decision">Decision *</label>
        <select id="decision" required>
          <option value="approved">Approve</option>
          <option value="changes_requested">Request Changes</option>
          <option value="rejected">Reject</option>
        </select>
      </div>
      <div class="form-group">
        <label for="feedback">Faculty Feedback</label>
        <textarea id="feedback" rows="3" placeholder="Explain your decision or requested changes..."></textarea>
      </div>
      <button type="submit" class="btn btn-primary">Submit Review</button>
    </form>
  `
  );

  document.getElementById('reviewForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const decision = document.getElementById('decision').value;
    const feedback = document.getElementById('feedback').value.trim();

    if ((decision === 'approved' || decision === 'rejected') && !confirm(`Are you sure you want to mark this resource as "${decision}"?`)) {
      return;
    }

    try {
      await apiRequest(`/reviews/${resourceId}`, {
        method: 'POST',
        body: JSON.stringify({ decision, feedback }),
      });
      closeModal();
      showGlobalAlert('Review submitted successfully!', 'success');
      loadFacultyResources();
    } catch (err) {
      alert(err.message);
    }
  });
}

async function togglePublish(resourceId) {
  try {
    const data = await apiRequest(`/resources/${resourceId}/publish`, { method: 'PATCH' });
    showGlobalAlert(data.message, 'success');
    loadFacultyResources();
  } catch (err) {
    showGlobalAlert(err.message, 'error');
  }
}

// ================= SHARED MODALS =================
async function viewHistory(resourceId) {
  openModal('Version History', '<p>Loading versions...</p>');
  try {
    const data = await apiRequest(`/resources/${resourceId}/versions`);
    if (data.versions.length === 0) {
      document.getElementById('modalBody').innerHTML = '<p>No versions found.</p>';
      return;
    }
    document.getElementById('modalBody').innerHTML = data.versions
      .map(
        (v) => `
      <div style="border-bottom: 1px solid #e2e8f0; padding: 0.6rem 0;">
        <strong>Version ${v.versionNumber}</strong> — ${v.originalFileName || 'File'}<br/>
        <span class="meta">Uploaded by ${v.uploadedBy?.name || 'Student'} on ${new Date(v.uploadedAt).toLocaleString()}</span><br/>
        <a href="${FILE_BASE}${v.filePath}" target="_blank" class="btn btn-secondary btn-sm" style="margin-top:0.35rem;">Open File</a>
      </div>
    `
      )
      .join('');
  } catch (err) {
    document.getElementById('modalBody').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

async function viewFeedback(resourceId) {
  openModal('Faculty Feedback', '<p>Loading feedback...</p>');
  try {
    const data = await apiRequest(`/reviews/${resourceId}`);
    if (data.reviews.length === 0) {
      document.getElementById('modalBody').innerHTML = '<p>No faculty reviews yet.</p>';
      return;
    }
    document.getElementById('modalBody').innerHTML = data.reviews
      .map(
        (r) => `
      <div style="border-bottom: 1px solid #e2e8f0; padding: 0.6rem 0;">
        <span class="badge badge-${r.decision}">${r.decision.replace('_', ' ')}</span>
        <span class="meta" style="margin-left:0.5rem;">by ${r.reviewerId?.name || 'Faculty'} (${new Date(r.reviewedAt).toLocaleString()})</span>
        <p style="margin-top:0.4rem;">${r.feedback || 'No comments provided.'}</p>
      </div>
    `
      )
      .join('');
  } catch (err) {
    document.getElementById('modalBody').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}
