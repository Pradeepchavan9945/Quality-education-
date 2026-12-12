const user = getUser();
const navLinks = document.getElementById('navLinks');
if (user && navLinks) {
  navLinks.innerHTML = `
    <a href="index.html">Library</a>
    <a href="dashboard.html">Dashboard (${user.role})</a>
    <a href="#" onclick="logout()">Logout</a>
  `;
}

async function loadPublished() {
  const container = document.getElementById('publishedList');
  const search = document.getElementById('searchInput').value.trim();
  container.innerHTML = '<div class="empty-state">Loading...</div>';

  try {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const data = await apiRequest(`/resources/published${query}`);

    if (data.resources.length === 0) {
      container.innerHTML = '<div class="empty-state">No published resources found.</div>';
      return;
    }

    container.innerHTML = data.resources
      .map(
        (res) => `
      <div class="resource-card">
        <div>
          <span class="badge badge-published">Published • v${res.currentVersion}</span>
          <h3 style="margin-top: 0.5rem;">${res.title}</h3>
          <p class="meta"><strong>Subject:</strong> ${res.subject}</p>
          <p class="meta"><strong>Author:</strong> ${res.uploadedBy?.name || 'Student'}</p>
          ${res.description ? `<p class="meta" style="margin-top:0.4rem;">${res.description}</p>` : ''}
        </div>
        <div class="actions">
          <a href="${FILE_BASE}${res.filePath}" target="_blank" class="btn btn-primary btn-sm">Preview / Download</a>
        </div>
      </div>
    `
      )
      .join('');
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

document.getElementById('searchInput').addEventListener('keyup', (e) => {
  if (e.key === 'Enter') loadPublished();
});

loadPublished();
