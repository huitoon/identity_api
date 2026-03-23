const API = 'http://localhost:5000/api';
let token = localStorage.getItem('token') || null;

// ─── Navigation ───────────────────────────────────────────────────────────
function showSection(name) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('section-' + name).classList.add('active');
    event.target.classList.add('active');
}

// ─── Helpers ──────────────────────────────────────────────────────────────
function showResponse(id, data, ok) {
    const el = document.getElementById(id);
    const status = ok ? 'ok' : 'err';
    const statusText = ok ? '200 OK' : 'Error';
    el.innerHTML = `
        <div class="response-box">
            <div class="response-header">
                <span>Response</span>
                <span class="response-status ${status}">${statusText}</span>
            </div>
            <div class="response-body">${JSON.stringify(data, null, 2)}</div>
        </div>`;
}

function authHeaders() {
    return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

async function apiFetch(path, options = {}) {
    const res = await fetch(API + path, options);
    const data = await res.json();
    return { data, ok: res.ok, status: res.status };
}

function updateAuthStatus(loggedIn, email = '') {
    const dot = document.getElementById('status-dot');
    const text = document.getElementById('status-text');
    const logoutBtn = document.getElementById('logout-btn');
    if (loggedIn) {
        dot.classList.add('active');
        text.textContent = email;
        logoutBtn.style.display = 'block';
    } else {
        dot.classList.remove('active');
        text.textContent = 'Not logged in';
        logoutBtn.style.display = 'none';
    }
}

function logout() {
    token = null;
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    updateAuthStatus(false);
    showSection('auth');
}

function formatDate(d) {
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── Auth ─────────────────────────────────────────────────────────────────
async function register() {
    const full_name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const { data, ok } = await apiFetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name, email, password })
    });
    showResponse('reg-response', data, ok);
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const { data, ok } = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    showResponse('login-response', data, ok);
    if (ok && data.token) {
        token = data.token;
        localStorage.setItem('token', token);
        localStorage.setItem('userEmail', email);
        document.getElementById('token-display').style.display = 'block';
        document.getElementById('token-value').textContent = token;
        updateAuthStatus(true, email);
    }
}

// Export data as downloadable JSON file
async function exportData() {
    const { data, ok } = await apiFetch('/auth/export-data', { headers: authHeaders() });
    if (!ok) {
        alert('Export failed: ' + data.message);
        return;
    }
    const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-identity-data.json';
    a.click();
    URL.revokeObjectURL(url);
}

// Delete account
async function deleteAccount() {
    if (!confirm('Are you sure? This will permanently delete your account and all data.')) return;
    if (!confirm('This cannot be undone. Are you absolutely sure?')) return;
    const { data, ok } = await apiFetch('/auth/delete-account', {
        method: 'DELETE',
        headers: authHeaders()
    });
    if (ok) {
        token = null;
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        updateAuthStatus(false);
        alert('Account deleted successfully.');
        showSection('auth');
    } else {
        alert('Delete failed: ' + data.message);
    }
}

// ─── Identities ───────────────────────────────────────────────────────────
async function createIdentity() {
    let attributes;
    try { attributes = JSON.parse(document.getElementById('identity-attributes').value || '{}'); }
    catch { return showResponse('identity-create-response', { error: 'Invalid JSON in attributes' }, false); }

    const { data, ok } = await apiFetch('/identities', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
            profile_type: document.getElementById('identity-type').value,
            display_name: document.getElementById('identity-display-name').value,
            attributes
        })
    });
    showResponse('identity-create-response', data, ok);
    if (ok) loadIdentities();
}

async function loadIdentities() {
    const { data, ok } = await apiFetch('/identities', { headers: authHeaders() });
    const list = document.getElementById('identity-list');
    if (!ok || !data.length) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">○</div>No profiles found</div>';
        return;
    }
    list.innerHTML = data.map(p => `
        <div class="data-item">
            <div class="data-item-header">
                <div class="data-item-title">${p.display_name || p.profile_type}</div>
                <div style="display:flex;gap:0.4rem;">
                    <span class="badge badge-type">${p.profile_type}</span>
                    <span class="badge ${p.is_active ? 'badge-active' : 'badge-inactive'}">${p.is_active ? 'active' : 'inactive'}</span>
                </div>
            </div>
            <div class="data-item-meta">
                ID: ${p.id} · Created: ${formatDate(p.created_at)}
            </div>
            <div class="data-item-actions">
                ${p.is_active
                    ? `<button class="btn btn-danger btn-sm" onclick="toggleIdentity(${p.id}, false)">Deactivate</button>`
                    : `<button class="btn btn-success btn-sm" onclick="toggleIdentity(${p.id}, true)">Activate</button>`
                }
                <button class="btn btn-ghost btn-sm" onclick="deleteIdentity(${p.id})">Delete</button>
            </div>
        </div>`).join('');
}

async function toggleIdentity(id, activate) {
    const action = activate ? 'activate' : 'deactivate';
    await apiFetch(`/identities/${id}/${action}`, { method: 'PATCH', headers: authHeaders() });
    loadIdentities();
}

async function deleteIdentity(id) {
    if (!confirm('Delete this profile?')) return;
    await apiFetch(`/identities/${id}`, { method: 'DELETE', headers: authHeaders() });
    loadIdentities();
}

// ─── Contexts ─────────────────────────────────────────────────────────────
async function createContext() {
    const { data, ok } = await apiFetch('/contexts', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
            context_name: document.getElementById('context-name').value,
            description: document.getElementById('context-description').value
        })
    });
    showResponse('context-create-response', data, ok);
    if (ok) loadContexts();
}

async function loadContexts() {
    const { data, ok } = await apiFetch('/contexts', { headers: authHeaders() });
    const list = document.getElementById('context-list');
    if (!ok || !data.length) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">○</div>No contexts found</div>';
        return;
    }
    list.innerHTML = data.map(c => `
        <div class="data-item">
            <div class="data-item-header">
                <div class="data-item-title">${c.context_name}</div>
                <span style="font-size:0.7rem;color:var(--text-muted)">ID: ${c.id}</span>
            </div>
            <div class="data-item-meta">${c.description || 'No description'}</div>
        </div>`).join('');
}

async function assignContextRule() {
    const { data, ok } = await apiFetch('/contexts/rules', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
            context_id: parseInt(document.getElementById('rule-context-id').value),
            profile_type: document.getElementById('rule-profile-type').value
        })
    });
    showResponse('rule-create-response', data, ok);
    if (ok) loadContextRules();
}

async function loadContextRules() {
    const { data, ok } = await apiFetch('/contexts/rules/my', { headers: authHeaders() });
    const list = document.getElementById('rule-list');
    if (!ok || !data.length) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">○</div>No rules found</div>';
        return;
    }
    list.innerHTML = data.map(r => `
        <div class="data-item">
            <div class="data-item-header">
                <div class="data-item-title">${r.context_name}</div>
                <span class="badge badge-type">${r.profile_type}</span>
            </div>
            <div class="data-item-meta">
                Rule ID: ${r.id} · Status: ${r.is_active ? 'Active' : 'Inactive'}
            </div>
        </div>`).join('');
}

// ─── Third Parties ────────────────────────────────────────────────────────
async function createThirdParty() {
    const { data, ok } = await apiFetch('/third-parties', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
            name: document.getElementById('tp-name').value,
            description: document.getElementById('tp-description').value
        })
    });
    showResponse('tp-create-response', data, ok);
    if (ok && data.third_party?.api_key) {
        document.getElementById('tp-apikey-display').style.display = 'block';
        document.getElementById('tp-apikey-value').textContent = data.third_party.api_key;
        loadThirdParties();
    }
}

async function loadThirdParties() {
    const { data, ok } = await apiFetch('/third-parties', { headers: authHeaders() });
    const list = document.getElementById('tp-list');
    if (!ok || !data.length) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">○</div>No third parties found</div>';
        return;
    }
    list.innerHTML = data.map(tp => `
        <div class="data-item">
            <div class="data-item-header">
                <div class="data-item-title">${tp.name}</div>
                <span class="badge ${tp.is_active ? 'badge-active' : 'badge-inactive'}">${tp.is_active ? 'active' : 'inactive'}</span>
            </div>
            <div class="data-item-meta">
                ID: ${tp.id} · ${tp.description || 'No description'}
            </div>
            <div class="data-item-actions">
                ${tp.is_active
                    ? `<button class="btn btn-danger btn-sm" onclick="toggleThirdParty(${tp.id}, false)">Deactivate</button>`
                    : `<button class="btn btn-success btn-sm" onclick="toggleThirdParty(${tp.id}, true)">Activate</button>`
                }
                <button class="btn btn-ghost btn-sm" onclick="regenerateKey(${tp.id})">Regen Key</button>
            </div>
        </div>`).join('');
}

async function toggleThirdParty(id, activate) {
    const action = activate ? 'activate' : 'deactivate';
    await apiFetch(`/third-parties/${id}/${action}`, { method: 'PATCH', headers: authHeaders() });
    loadThirdParties();
}

async function regenerateKey(id) {
    if (!confirm('Regenerate API key? The old key will stop working immediately.')) return;
    const { data, ok } = await apiFetch(`/third-parties/${id}/regenerate-key`, { method: 'PATCH', headers: authHeaders() });
    if (ok) {
        document.getElementById('tp-apikey-display').style.display = 'block';
        document.getElementById('tp-apikey-value').textContent = data.api_key;
    }
}

// ─── Consent ──────────────────────────────────────────────────────────────
async function createConsent() {
    const expiresRaw = document.getElementById('consent-expires').value;
    const expires_at = expiresRaw ? new Date(expiresRaw).toISOString().slice(0, 19).replace('T', ' ') : null;
    const { data, ok } = await apiFetch('/consents', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
            third_party_id: parseInt(document.getElementById('consent-tp-id').value),
            context_id: parseInt(document.getElementById('consent-context-id').value),
            expires_at
        })
    });
    showResponse('consent-create-response', data, ok);
    if (ok && data.consent?.token) {
        document.getElementById('consent-token-display').style.display = 'block';
        document.getElementById('consent-token-value').textContent = data.consent.token;
        loadConsents();
    }
}

async function loadConsents() {
    const { data, ok } = await apiFetch('/consents', { headers: authHeaders() });
    const list = document.getElementById('consent-list');
    if (!ok || !data.length) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">○</div>No consent tokens found</div>';
        return;
    }
    list.innerHTML = data.map(c => `
        <div class="data-item">
            <div class="data-item-header">
                <div class="data-item-title">${c.third_party_name}</div>
                <span class="badge ${c.is_active ? 'badge-active' : 'badge-inactive'}">${c.is_active ? 'active' : 'revoked'}</span>
            </div>
            <div class="data-item-meta">
                Context: ${c.context_name} · Expires: ${formatDate(c.expires_at)}
            </div>
            <div class="data-item-actions">
                ${c.is_active
                    ? `<button class="btn btn-danger btn-sm" onclick="revokeConsent(${c.id})">Revoke</button>`
                    : `<button class="btn btn-success btn-sm" onclick="activateConsent(${c.id})">Reactivate</button>`
                }
            </div>
        </div>`).join('');
}

async function revokeConsent(id) {
    await apiFetch(`/consents/${id}/revoke`, { method: 'PATCH', headers: authHeaders() });
    loadConsents();
}

async function activateConsent(id) {
    await apiFetch(`/consents/${id}/activate`, { method: 'PATCH', headers: authHeaders() });
    loadConsents();
}

// ─── Resolve ──────────────────────────────────────────────────────────────
async function resolveInternal() {
    const context_id = parseInt(document.getElementById('resolve-context-id').value);
    const { data, ok } = await apiFetch('/resolve/internal', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ context_id })
    });

    const result = document.getElementById('resolve-internal-result');
    if (!ok) {
        result.innerHTML = `<div class="response-box"><div class="response-header"><span>Response</span><span class="response-status err">Error</span></div><div class="response-body">${JSON.stringify(data, null, 2)}</div></div>`;
        return;
    }

    const p = data.resolved_profile;
    result.innerHTML = `
        <div class="resolve-result">
            <div class="resolve-result-title">✓ Identity Resolved</div>
            <div class="resolve-field"><span class="resolve-field-key">Context ID</span><span class="resolve-field-val">${data.context_id}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Profile Type</span><span class="resolve-field-val">${p.profile_type}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Display Name</span><span class="resolve-field-val">${p.display_name || '—'}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Attributes</span><span class="resolve-field-val">${JSON.stringify(p.attributes, null, 2)}</span></div>
        </div>`;
}

async function resolveExternal() {
    const api_key = document.getElementById('resolve-api-key').value;
    const consent_token = document.getElementById('resolve-consent-token').value;
    const { data, ok } = await fetch(`${API}/resolve/external`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': api_key },
        body: JSON.stringify({ consent_token })
    }).then(async r => ({ data: await r.json(), ok: r.ok }));

    const result = document.getElementById('resolve-external-result');
    if (!ok) {
        result.innerHTML = `<div class="response-box"><div class="response-header"><span>Response</span><span class="response-status err">Error</span></div><div class="response-body">${JSON.stringify(data, null, 2)}</div></div>`;
        return;
    }

    const p = data.resolved_profile;
    result.innerHTML = `
        <div class="resolve-result">
            <div class="resolve-result-title">✓ External Identity Resolved</div>
            <div class="resolve-field"><span class="resolve-field-key">Third Party</span><span class="resolve-field-val">${data.third_party.name} (ID: ${data.third_party.id})</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Context ID</span><span class="resolve-field-val">${data.context_id}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Profile Type</span><span class="resolve-field-val">${p.profile_type}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Display Name</span><span class="resolve-field-val">${p.display_name || '—'}</span></div>
            <div class="resolve-field"><span class="resolve-field-key">Attributes</span><span class="resolve-field-val">${JSON.stringify(p.attributes, null, 2)}</span></div>
        </div>`;
}

// ─── On page load ─────────────────────────────────────────────────────────
if (token) {
    const email = localStorage.getItem('userEmail') || 'Logged in';
    updateAuthStatus(true, email);
}
