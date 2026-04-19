/**
 * ═══════════════════════════════════════════════════════════════
 *  Real Estate CRM – Shared Frontend JavaScript
 *  Handles: Auth, API, UI utilities, Toast, Chatbot, Navigation
 * ═══════════════════════════════════════════════════════════════
 */

/* ── Config ───────────────────────────────────────────────── */
const API_BASE = 'http://localhost:5000/api';

/* ── Auth Helpers ─────────────────────────────────────────── */
const Auth = {
  getToken:  () => localStorage.getItem('crm_token'),
  getUser:   () => { try { return JSON.parse(localStorage.getItem('crm_user')); } catch { return null; } },
  setSession:(token, user) => { localStorage.setItem('crm_token', token); localStorage.setItem('crm_user', JSON.stringify(user)); },
  clear:     () => { localStorage.removeItem('crm_token'); localStorage.removeItem('crm_user'); },
  isLoggedIn:() => !!localStorage.getItem('crm_token'),
  isAdmin:   () => { const u = Auth.getUser(); return u && (u.role === 'admin'); },
  isManager: () => { const u = Auth.getUser(); return u && (u.role === 'admin' || u.role === 'manager'); },
};

/* ── Guard – redirect to login if not authenticated ───────── */
function requireAuth() {
  if (!Auth.isLoggedIn()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/* ── API Fetch Wrapper ────────────────────────────────────── */
async function api(endpoint, options = {}) {
  const token = Auth.getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json();

    if (res.status === 401) {
      Auth.clear();
      window.location.href = 'login.html';
      return null;
    }
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  } catch (err) {
    if (err.name === 'TypeError') {
      Toast.error('Cannot connect to server. Make sure backend is running on port 5000.');
    } else {
      Toast.error(err.message);
    }
    throw err;
  }
}

/* ── Toast Notifications ──────────────────────────────────── */
const Toast = {
  _container: null,

  _getContainer() {
    if (!this._container) {
      this._container = document.getElementById('toast-container');
      if (!this._container) {
        this._container = document.createElement('div');
        this._container.id = 'toast-container';
        document.body.appendChild(this._container);
      }
    }
    return this._container;
  },

  _show(msg, type = 'info', duration = 4000) {
    const icons = { success: 'fa-check-circle', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type]} toast-icon"></i>
      <span class="toast-msg">${msg}</span>
      <button class="toast-close" onclick="this.parentElement.remove()"><i class="fa-solid fa-xmark"></i></button>
    `;
    this._getContainer().appendChild(toast);
    setTimeout(() => toast.remove(), duration);
  },

  success: (msg) => Toast._show(msg, 'success'),
  error:   (msg) => Toast._show(msg, 'error'),
  info:    (msg) => Toast._show(msg, 'info'),
  warning: (msg) => Toast._show(msg, 'warning'),
};

/* ── Format Helpers ───────────────────────────────────────── */
const Fmt = {
  currency: (n) => {
    if (n >= 10000000) return `₹${(n/10000000).toFixed(2)} Cr`;
    if (n >= 100000)   return `₹${(n/100000).toFixed(2)} L`;
    return `₹${Number(n || 0).toLocaleString('en-IN')}`;
  },
  date: (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
  },
  timeAgo: (d) => {
    if (!d) return '';
    const diff = Date.now() - new Date(d);
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins < 1)   return 'just now';
    if (mins < 60)  return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7)   return `${days}d ago`;
    return Fmt.date(d);
  },
  initials: (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) : '??',
  score:    (n) => {
    const cls = n >= 70 ? 'high' : n >= 40 ? 'medium' : 'low';
    return `<span class="score-chip ${cls}"><i class="fa-solid fa-star"></i>${n}</span>`;
  }
};

/* ── Badge Builder ────────────────────────────────────────── */
function badge(text) {
  const key = (text || '').toLowerCase().replace(/\s+/g, '').replace('undernegotiation', 'negotiation');
  const classMap = {
    new:'new', contacted:'contacted', qualified:'qualified', closed:'closed', lost:'lost',
    available:'available', sold:'sold', rented:'rented', undernegotiation:'negotiation',
    negotiation:'negotiation', agreement:'agreement', inspection:'inspection',
    financing:'financing', admin:'admin', manager:'manager', agent:'agent',
    buyer:'buyer', seller:'seller', both:'both', active:'active', inactive:'inactive'
  };
  const cls = classMap[key] || 'new';
  return `<span class="badge badge-${cls}">${text}</span>`;
}

/* ── Sidebar Builder ──────────────────────────────────────── */
function buildSidebar() {
  const user = Auth.getUser();
  if (!user) return;

  const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';

  const navItems = [
    { href: 'dashboard.html',   icon: 'fa-gauge-high',     label: 'Dashboard'   },
    { href: 'leads.html',       icon: 'fa-user-plus',      label: 'Leads'       },
    { href: 'properties.html',  icon: 'fa-building',       label: 'Properties'  },
    { href: 'clients.html',     icon: 'fa-users',          label: 'Clients'     },
    { href: 'deals.html',       icon: 'fa-handshake',      label: 'Deals'       },
    { href: 'activities.html',  icon: 'fa-timeline',       label: 'Activities'  },
  ];

  const sidebarHTML = `
    <div class="sidebar-logo">
      <div class="logo-icon">🏡</div>
      <div class="logo-text">Estate<span>CRM</span></div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">Main Menu</div>
      ${navItems.map(item => `
        <a href="${item.href}" class="nav-item ${currentPage === item.href ? 'active' : ''}">
          <i class="fa-solid ${item.icon}"></i>
          <span>${item.label}</span>
        </a>
      `).join('')}
      ${Auth.isManager() ? `
        <div class="nav-section-label" style="margin-top:8px">Management</div>
        <a href="users.html" class="nav-item ${currentPage === 'users.html' ? 'active' : ''}">
          <i class="fa-solid fa-user-shield"></i><span>Users</span>
        </a>
      ` : ''}
    </nav>
    <div class="sidebar-footer">
      <div class="sidebar-user" onclick="logout()">
        <div class="user-avatar">${Fmt.initials(user.name)}</div>
        <div class="user-info">
          <div class="user-name">${user.name}</div>
          <div class="user-role">${user.role} · Sign Out</div>
        </div>
        <i class="fa-solid fa-right-from-bracket" style="color:var(--text-muted);font-size:0.8rem"></i>
      </div>
    </div>
  `;

  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.innerHTML = sidebarHTML;

  // Mobile hamburger
  const hamburger = document.getElementById('hamburger-btn');
  if (hamburger) {
    hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
}

/* ── Logout ───────────────────────────────────────────────── */
function logout() {
  Auth.clear();
  window.location.href = 'login.html';
}

/* ── Modal Helpers ────────────────────────────────────────── */
const Modal = {
  open:  (id) => document.getElementById(id)?.classList.add('open'),
  close: (id) => document.getElementById(id)?.classList.remove('open'),
  closeAll: () => document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')),
};

// Close modals on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) Modal.closeAll();
});

/* ── Loading Skeleton ─────────────────────────────────────── */
function skeletonRows(cols = 5, rows = 5) {
  return Array(rows).fill('').map(() => `
    <tr class="skeleton-row">
      ${Array(cols).fill('').map(() => `<td><div class="skeleton skeleton-line" style="width:${60 + Math.random()*40}%"></div></td>`).join('')}
    </tr>
  `).join('');
}

/* ── Animated Counter ─────────────────────────────────────── */
function animateCounter(el, target) {
  if (!el) return;
  const start   = 0;
  const duration = 800;
  const startTime = performance.now();

  const update = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString('en-IN');
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

/* ══════════════════════════════════════════════════════════════
   CHATBOT (Rule-based Real Estate Assistant)
   ══════════════════════════════════════════════════════════════ */
const Chatbot = {
  rules: [
    { patterns: ['hi', 'hello', 'hey'], response: 'Hello! 👋 I\'m your Real Estate Assistant. Ask me about leads, properties, deals, or market insights!' },
    { patterns: ['lead'], response: '🎯 <b>Lead Management:</b> You can add leads from the Leads section. Each lead is auto-scored based on budget, source, and engagement. High-score leads need immediate follow-up!' },
    { patterns: ['score', 'scoring'], response: '⭐ <b>AI Lead Scoring</b> evaluates: Budget (30 pts), Contact completeness (10 pts), Location preference (15 pts), Source quality (15 pts), Status progress (20 pts), Follow-up (10 pts). Max = 100.' },
    { patterns: ['property', 'properties', 'listing'], response: '🏠 <b>Property Management:</b> Add properties with type, location, price, amenities and images. Filter by city, type, price range, or availability status.' },
    { patterns: ['deal', 'pipeline'], response: '💼 <b>Deal Pipeline:</b> Drag cards between Kanban columns – Negotiation → Agreement → Inspection → Financing → Closed. Commission is auto-calculated at your set rate.' },
    { patterns: ['commission'], response: '💰 Commission = (Deal Value × Rate%) / 100. Default rate is 2.5%. You can adjust per deal. Admin can view total commissions on the dashboard.' },
    { patterns: ['client', 'clients'], response: '👥 <b>Clients</b> are converted leads. They can be buyers, sellers, or both. Link them to leads and deals for a complete interaction history.' },
    { patterns: ['activity', 'timeline'], response: '📅 <b>Activities</b> track calls, emails, meetings, notes, and follow-ups. Each status change is auto-logged. Use the Activities page for your full timeline.' },
    { patterns: ['followup', 'follow-up', 'reminder'], response: '⏰ Set follow-up dates on leads to get reminders. The dashboard highlights leads due for follow-up today!' },
    { patterns: ['recommend', 'suggestion'], response: '🔍 Use the Property Recommendation engine: provide a lead\'s budget, preferred type, and city – it returns matching available properties within 50%–130% of budget.' },
    { patterns: ['role', 'admin', 'manager', 'agent'], response: '🔐 <b>Roles:</b><br>• Admin – full access<br>• Manager – view all + manage leads/deals<br>• Agent – sees only own assigns' },
    { patterns: ['login', 'password', 'credentials'], response: '🔑 Demo credentials:<br>admin@crm.com / admin123<br>manager@crm.com / manager123<br>agent1@crm.com / agent123' },
    { patterns: ['revenue', 'money', 'earnings'], response: '📊 Revenue stats are on the Dashboard. Total closed deal values, commissions earned, and monthly trends are shown with Chart.js graphs.' },
    { patterns: ['help', 'what can you do'], response: 'I can help with: leads, properties, deals, clients, activities, scoring, commissions, roles, and recommendations! Just ask 😊' },
  ],

  getResponse(input) {
    const text = input.toLowerCase();
    for (const rule of this.rules) {
      if (rule.patterns.some(p => text.includes(p))) return rule.response;
    }
    return "Hmm, I'm not sure about that. Try asking about <b>leads</b>, <b>deals</b>, <b>properties</b>, or <b>scoring</b> 🤔";
  },

  init() {
    const toggle = document.getElementById('chatbot-toggle');
    const panel  = document.getElementById('chatbot-panel');
    const input  = document.getElementById('chat-input');
    const msgs   = document.getElementById('chat-msgs');
    const sendBtn= document.getElementById('chat-send');
    const closeBtn = document.getElementById('chatbot-close');

    if (!toggle) return;

    toggle.addEventListener('click', () => panel.classList.toggle('open'));
    closeBtn?.addEventListener('click', () => panel.classList.remove('open'));

    const addMsg = (text, role) => {
      const div = document.createElement('div');
      div.className = `chat-msg ${role}`;
      div.innerHTML = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
    };

    addMsg('👋 Hi! I\'m your Real Estate Assistant. How can I help you today?', 'bot');

    const send = () => {
      const text = input.value.trim();
      if (!text) return;
      addMsg(text, 'user');
      input.value = '';
      setTimeout(() => addMsg(this.getResponse(text), 'bot'), 400);
    };

    sendBtn?.addEventListener('click', send);
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  }
};

/* ══════════════════════════════════════════════════════════════
   ── LOGIN PAGE ──
   ══════════════════════════════════════════════════════════════ */
async function initLoginPage() {
  if (Auth.isLoggedIn()) { window.location.href = 'dashboard.html'; return; }

  const form    = document.getElementById('login-form');
  const emailEl = document.getElementById('login-email');
  const passEl  = document.getElementById('login-password');
  const btnEl   = document.getElementById('login-btn');
  const toggle  = document.getElementById('toggle-pass');

  // Demo credential fill
  document.querySelectorAll('.demo-cred-item').forEach(item => {
    item.addEventListener('click', () => {
      emailEl.value = item.dataset.email;
      passEl.value  = item.dataset.pass;
    });
  });

  // Password toggle
  toggle?.addEventListener('click', () => {
    passEl.type = passEl.type === 'password' ? 'text' : 'password';
    toggle.innerHTML = passEl.type === 'password'
      ? '<i class="fa-regular fa-eye"></i>'
      : '<i class="fa-regular fa-eye-slash"></i>';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    btnEl.disabled = true;
    btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in…';

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: emailEl.value.trim(), password: passEl.value })
      });
      if (data?.success) {
        Auth.setSession(data.token, data.user);
        Toast.success(`Welcome back, ${data.user.name}!`);
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
      }
    } catch (err) {
      btnEl.disabled = false;
      btnEl.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
    }
  });
}

/* ══════════════════════════════════════════════════════════════
   ── DASHBOARD PAGE ──
   ══════════════════════════════════════════════════════════════ */
async function initDashboardPage() {
  if (!requireAuth()) return;
  buildSidebar();

  try {
    const res = await api('/dashboard/stats');
    if (!res?.success) return;
    const d = res.data;
    const t = d.totals;

    // Stat cards
    const statMap = {
      'stat-leads':      t.leads,
      'stat-properties': t.properties,
      'stat-clients':    t.clients,
      'stat-deals':      t.deals,
      'stat-closed':     t.closedDeals,
      'stat-revenue':    null,
      'stat-commission': null,
      'stat-agents':     t.agents,
    };

    Object.entries(statMap).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el && val !== null) animateCounter(el, val);
    });

    const revEl = document.getElementById('stat-revenue');
    const comEl = document.getElementById('stat-commission');
    if (revEl) revEl.textContent = Fmt.currency(t.revenue);
    if (comEl) comEl.textContent = Fmt.currency(t.commission);

    // Recent activities
    const actList = document.getElementById('recent-activities');
    if (actList && d.recentActivities?.length) {
      const iconMap = { call:'fa-phone', email:'fa-envelope', meeting:'fa-calendar', note:'fa-note-sticky', followup:'fa-bell', status_change:'fa-arrows-rotate' };
      actList.innerHTML = d.recentActivities.map(a => `
        <div class="timeline-item">
          <div class="timeline-icon ${a.type}">
            <i class="fa-solid ${iconMap[a.type] || 'fa-circle'}"></i>
          </div>
          <div class="timeline-body">
            <div class="timeline-desc">${a.description}</div>
            <div class="timeline-meta">${a.createdBy?.name || 'System'} · ${Fmt.timeAgo(a.createdAt)}</div>
          </div>
        </div>
      `).join('');
    } else if (actList) {
      actList.innerHTML = '<div class="empty-state"><p>No recent activity</p></div>';
    }

    // Recent leads
    const leadList = document.getElementById('recent-leads');
    if (leadList && d.recentLeads?.length) {
      leadList.innerHTML = d.recentLeads.map(l => `
        <tr>
          <td class="td-bold">${l.name}</td>
          <td>${l.phone}</td>
          <td>${badge(l.status)}</td>
          <td>${Fmt.currency(l.budget)}</td>
          <td>${Fmt.score(l.score)}</td>
          <td>${l.assignedAgent?.name || '—'}</td>
        </tr>
      `).join('');
    } else if (leadList) {
      leadList.innerHTML = `<tr><td colspan="6" class="empty-state">No leads yet</td></tr>`;
    }

    // Charts
    renderDashboardCharts(d);

    // Agent performance (admin/manager)
    if (Auth.isManager()) {
      loadAgentPerformance();
    }

  } catch (err) {
    console.error(err);
  }
}

function renderDashboardCharts(d) {
  // Lead Status Doughnut
  const leadCtx = document.getElementById('lead-chart')?.getContext('2d');
  if (leadCtx && d.leadsByStatus?.length) {
    const labels = d.leadsByStatus.map(s => s._id);
    const data   = d.leadsByStatus.map(s => s.count);
    const colors = { New:'#6366f1', Contacted:'#06b6d4', Qualified:'#10b981', Closed:'#34d399', Lost:'#ef4444' };

    new Chart(leadCtx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{ data, backgroundColor: labels.map(l => colors[l] || '#6366f1'), borderWidth: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
        cutout: '70%'
      }
    });
  }

  // Monthly Revenue Bar Chart
  const revCtx = document.getElementById('revenue-chart')?.getContext('2d');
  if (revCtx) {
    const months  = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const labels  = d.monthlyRevenue?.map(m => months[(m._id.month - 1)]) || [];
    const values  = d.monthlyRevenue?.map(m => m.revenue) || [];

    new Chart(revCtx, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['No data'],
        datasets: [{
          label: 'Revenue',
          data: values.length ? values : [0],
          backgroundColor: 'rgba(99,102,241,0.5)',
          borderColor: '#6366f1',
          borderWidth: 2,
          borderRadius: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: {
            ticks: { color: '#94a3b8', callback: v => `₹${(v/100000).toFixed(0)}L` },
            grid: { color: 'rgba(255,255,255,0.04)' }
          }
        }
      }
    });
  }
}

async function loadAgentPerformance() {
  try {
    const res = await api('/dashboard/agent-performance');
    if (!res?.success) return;
    const tbody = document.getElementById('agent-perf-table');
    if (!tbody) return;

    tbody.innerHTML = res.data.map((a, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <div class="user-avatar" style="width:30px;height:30px;font-size:0.7rem">${Fmt.initials(a.agent.name)}</div>
            <div>
              <div style="font-weight:600;font-size:0.875rem">${a.agent.name}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">${a.agent.email}</div>
            </div>
          </div>
        </td>
        <td>${a.leadsCount}</td>
        <td>${a.closedDeals}</td>
        <td>${Fmt.currency(a.revenue)}</td>
        <td>${Fmt.currency(a.commission)}</td>
        <td>
          <div class="score-bar">
            <div class="score-track"><div class="score-fill" style="width:${a.conversionRate}%"></div></div>
            <span class="score-label">${a.conversionRate}%</span>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) { console.error(err); }
}

/* ══════════════════════════════════════════════════════════════
   ── LEADS PAGE ──
   ══════════════════════════════════════════════════════════════ */
let leadsState = { page:1, search:'', status:'', source:'', data:[], agents:[] };

async function initLeadsPage() {
  if (!requireAuth()) return;
  buildSidebar();

  await loadAgentsDropdown();
  await fetchLeads();

  // Toolbar
  document.getElementById('search-leads')?.addEventListener('input', debounce(v => { leadsState.search = v; leadsState.page = 1; fetchLeads(); }, 400));
  document.getElementById('filter-status')?.addEventListener('change', e => { leadsState.status = e.target.value; leadsState.page = 1; fetchLeads(); });
  document.getElementById('filter-source')?.addEventListener('change', e => { leadsState.source = e.target.value; leadsState.page = 1; fetchLeads(); });
  document.getElementById('btn-add-lead')?.addEventListener('click', () => openLeadModal());

  // Form submit
  document.getElementById('lead-form')?.addEventListener('submit', submitLeadForm);
}

async function loadAgentsDropdown() {
  if (!Auth.isManager()) return;
  try {
    const res = await api('/users');
    if (!res?.success) return;
    leadsState.agents = res.data.filter(u => u.isActive);
    const selects = document.querySelectorAll('.agent-select');
    selects.forEach(sel => {
      sel.innerHTML = '<option value="">Select Agent</option>' +
        leadsState.agents.map(a => `<option value="${a._id}">${a.name} (${a.role})</option>`).join('');
    });
  } catch (err) {}
}

async function fetchLeads() {
  const tbody = document.getElementById('leads-table-body');
  if (!tbody) return;
  tbody.innerHTML = skeletonRows(7, 5);

  const params = new URLSearchParams({ page: leadsState.page, limit: 15 });
  if (leadsState.search) params.append('search', leadsState.search);
  if (leadsState.status) params.append('status', leadsState.status);
  if (leadsState.source) params.append('source', leadsState.source);

  try {
    const res = await api(`/leads?${params}`);
    if (!res?.success) return;
    leadsState.data = res.data;
    renderLeadsTable(res.data);
    renderPagination('leads-pagination', res.pagination, (p) => { leadsState.page = p; fetchLeads(); });
  } catch (err) { tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-circle-exclamation"></i><h3>Error loading leads</h3></div></td></tr>`; }
}

function renderLeadsTable(leads) {
  const tbody = document.getElementById('leads-table-body');
  if (!tbody) return;

  if (!leads.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-user-plus"></i><h3>No leads found</h3><p>Add your first lead to get started</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = leads.map(l => `
    <tr>
      <td>
        <div class="td-bold">${l.name}</div>
        <div class="td-muted">${l.email || '—'}</div>
      </td>
      <td>${l.phone}</td>
      <td>${badge(l.status)}</td>
      <td>${Fmt.currency(l.budget)}</td>
      <td>${Fmt.score(l.score)}</td>
      <td>${l.assignedAgent?.name || '<span class="td-muted">Unassigned</span>'}</td>
      <td>${l.followUpDate ? `<span style="font-size:0.78rem;color:var(--amber)"><i class="fa-solid fa-clock"></i> ${Fmt.date(l.followUpDate)}</span>` : '—'}</td>
      <td>
        <div class="action-btns">
          <button class="btn btn-sm btn-secondary btn-icon" title="Edit" onclick="openLeadModal('${l._id}')"><i class="fa-solid fa-pen"></i></button>
          ${Auth.isManager() ? `<button class="btn btn-sm btn-danger btn-icon" title="Delete" onclick="deleteLead('${l._id}','${l.name}')"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

async function openLeadModal(id = null) {
  const form  = document.getElementById('lead-form');
  const title = document.getElementById('lead-modal-title');
  form.reset();
  document.getElementById('lead-id').value = '';

  if (id) {
    title.textContent = 'Edit Lead';
    try {
      const res = await api(`/leads/${id}`);
      const l   = res.data;
      document.getElementById('lead-id').value     = l._id;
      document.getElementById('lead-name').value   = l.name;
      document.getElementById('lead-email').value  = l.email || '';
      document.getElementById('lead-phone').value  = l.phone;
      document.getElementById('lead-budget').value = l.budget;
      document.getElementById('lead-status').value = l.status;
      document.getElementById('lead-source').value = l.source;
      document.getElementById('lead-notes').value  = l.notes || '';
      if (document.getElementById('lead-agent')) document.getElementById('lead-agent').value = l.assignedAgent?._id || '';
      if (document.getElementById('lead-followup')) document.getElementById('lead-followup').value = l.followUpDate ? l.followUpDate.split('T')[0] : '';
      if (document.getElementById('lead-ptype'))    document.getElementById('lead-ptype').value    = l.preferences?.propertyType || 'any';
      if (document.getElementById('lead-location')) document.getElementById('lead-location').value = l.preferences?.location || '';
    } catch (err) { return; }
  } else {
    title.textContent = 'Add New Lead';
  }

  Modal.open('lead-modal');
}

async function submitLeadForm(e) {
  e.preventDefault();
  const id  = document.getElementById('lead-id').value;
  const btn = document.getElementById('save-lead-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';

  const payload = {
    name:   document.getElementById('lead-name').value?.trim(),
    email:  document.getElementById('lead-email').value?.trim(),
    phone:  document.getElementById('lead-phone').value?.trim(),
    budget: parseInt(document.getElementById('lead-budget').value) || 0,
    status: document.getElementById('lead-status').value,
    source: id ? document.getElementById('lead-source').value : 'api', // New leads from webhook get 'api' source
    notes:  document.getElementById('lead-notes').value?.trim(),
    preferences: {
      propertyType: document.getElementById('lead-ptype')?.value    || 'any',
      location:     document.getElementById('lead-location')?.value?.trim() || '',
    },
    assignedAgent: document.getElementById('lead-agent')?.value    || undefined,
    followUpDate:  document.getElementById('lead-followup')?.value || undefined,
  };

  try {
    // Validation
    if (!payload.name) throw new Error('Lead name is required');
    if (!payload.phone) throw new Error('Phone number is required');
    if (payload.email && !isValidEmail(payload.email)) throw new Error('Invalid email format');

    if (id) {
      // UPDATE: Skip webhook for updates, just update backend
      await api(`/leads/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      Toast.success('Lead updated successfully!');
    } else {
      // NEW LEAD: Send to both n8n webhook AND backend API
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending to webhook…';
      
      await sendToN8nWebhook(payload);
      Toast.info('Webhook call sent');
      
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving to database…';
      await api('/leads', { method: 'POST', body: JSON.stringify(payload) });
      Toast.success('Lead created and synced successfully!');
    }
    
    Modal.close('lead-modal');
    fetchLeads();
  } catch (err) {
    Toast.error(err.message || 'Failed to save lead');
  }

  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Lead';
}

/**
 * Send lead data to n8n webhook
 * @param {Object} leadData - Lead information
 */
async function sendToN8nWebhook(leadData) {
  const webhookUrl = 'https://agnayi2026.app.n8n.cloud/webhook-test/new-lead';
  
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        source: 'crm-app',
        ...leadData
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('n8n webhook error:', errorText);
      throw new Error(`Webhook returned ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('n8n webhook response:', result);
    return result;
  } catch (err) {
    console.error('n8n webhook call failed:', err);
    // Don't throw - let the backend save happen even if webhook fails
    Toast.warning('Webhook call failed, but lead will be saved locally');
  }
}

/**
 * Email validation helper
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function deleteLead(id, name) {
  if (!confirm(`Delete lead "${name}"? This cannot be undone.`)) return;
  try {
    await api(`/leads/${id}`, { method: 'DELETE' });
    Toast.success('Lead deleted');
    fetchLeads();
  } catch (err) {}
}

/* ══════════════════════════════════════════════════════════════
   ── PROPERTIES PAGE ──
   ══════════════════════════════════════════════════════════════ */
let propsState = { page:1, search:'', status:'', type:'', data:[], view:'grid' };

async function initPropertiesPage() {
  if (!requireAuth()) return;
  buildSidebar();
  await fetchProperties();

  document.getElementById('search-props')?.addEventListener('input', debounce(v => { propsState.search = v; propsState.page = 1; fetchProperties(); }, 400));
  document.getElementById('filter-prop-status')?.addEventListener('change', e => { propsState.status = e.target.value; propsState.page = 1; fetchProperties(); });
  document.getElementById('filter-prop-type')?.addEventListener('change', e => { propsState.type = e.target.value; propsState.page = 1; fetchProperties(); });
  document.getElementById('btn-add-property')?.addEventListener('click', () => openPropertyModal());
  document.getElementById('prop-form')?.addEventListener('submit', submitPropertyForm);
  document.getElementById('view-grid')?.addEventListener('click', () => switchPropView('grid'));
  document.getElementById('view-list')?.addEventListener('click', () => switchPropView('list'));
}

async function fetchProperties() {
  const params = new URLSearchParams({ page: propsState.page, limit: 12 });
  if (propsState.search) params.append('search', propsState.search);
  if (propsState.status) params.append('status', propsState.status);
  if (propsState.type)   params.append('type',   propsState.type);

  const container = document.getElementById('properties-container');
  if (container) container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>';

  try {
    const res = await api(`/properties?${params}`);
    if (!res?.success) return;
    propsState.data = res.data;
    renderProperties(res.data);
    renderPagination('props-pagination', res.pagination, (p) => { propsState.page = p; fetchProperties(); });
    const countEl = document.getElementById('prop-count');
    if (countEl) countEl.textContent = `${res.pagination.total} properties`;
  } catch (err) {}
}

function renderProperties(props) {
  const container = document.getElementById('properties-container');
  if (!container) return;

  if (!props.length) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-building"></i><h3>No properties found</h3><p>Add your first property listing</p></div>`;
    return;
  }

  container.innerHTML = props.map(p => `
    <div class="property-card animate-in">
      <div class="property-image">
        ${p.images?.[0]
          ? `<img src="${p.images[0]}" alt="${p.title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'property-image-placeholder\\'>🏠</div>'">`
          : `<div class="property-image-placeholder">🏠</div>`
        }
        <div class="property-badge-overlay">
          ${badge(p.status)}
          ${badge(p.type)}
        </div>
      </div>
      <div class="property-info">
        <div class="property-title">${p.title}</div>
        <div class="property-location"><i class="fa-solid fa-location-dot"></i>${p.location.address}, ${p.location.city}</div>
        <div class="property-price">${Fmt.currency(p.price)}</div>
        <div class="property-specs">
          ${p.bedrooms   ? `<span class="property-spec"><i class="fa-solid fa-bed"></i>${p.bedrooms} Bed</span>` : ''}
          ${p.bathrooms  ? `<span class="property-spec"><i class="fa-solid fa-bath"></i>${p.bathrooms} Bath</span>` : ''}
          ${p.size       ? `<span class="property-spec"><i class="fa-solid fa-vector-square"></i>${p.size} sqft</span>` : ''}
        </div>
        <div class="property-actions">
          <button class="btn btn-sm btn-secondary" onclick="openPropertyModal('${p._id}')" style="flex:1"><i class="fa-solid fa-pen"></i> Edit</button>
          ${Auth.isManager() ? `<button class="btn btn-sm btn-danger btn-icon" onclick="deleteProperty('${p._id}','${p.title}')"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

function switchPropView(view) {
  propsState.view = view;
  const container = document.getElementById('properties-container');
  if (!container) return;
  if (view === 'grid') {
    container.className = 'property-grid';
    document.getElementById('view-grid')?.classList.add('active');
    document.getElementById('view-list')?.classList.remove('active');
  } else {
    container.style.gridTemplateColumns = '1fr';
    document.getElementById('view-list')?.classList.add('active');
    document.getElementById('view-grid')?.classList.remove('active');
  }
}

async function openPropertyModal(id = null) {
  const form  = document.getElementById('prop-form');
  const title = document.getElementById('prop-modal-title');
  form.reset();
  document.getElementById('prop-id').value = '';

  if (id) {
    title.textContent = 'Edit Property';
    try {
      const res = await api(`/properties/${id}`);
      const p   = res.data;
      document.getElementById('prop-id').value          = p._id;
      document.getElementById('prop-title').value       = p.title;
      document.getElementById('prop-desc').value        = p.description || '';
      document.getElementById('prop-address').value     = p.location.address;
      document.getElementById('prop-city').value        = p.location.city;
      document.getElementById('prop-price').value       = p.price;
      document.getElementById('prop-size').value        = p.size || '';
      document.getElementById('prop-type').value        = p.type;
      document.getElementById('prop-status').value      = p.status;
      document.getElementById('prop-bedrooms').value    = p.bedrooms || '';
      document.getElementById('prop-bathrooms').value   = p.bathrooms || '';
      document.getElementById('prop-amenities').value   = (p.amenities || []).join(', ');
      document.getElementById('prop-images').value      = (p.images || []).join('\n');
    } catch (err) { return; }
  } else {
    title.textContent = 'Add New Property';
  }

  Modal.open('prop-modal');
}

async function submitPropertyForm(e) {
  e.preventDefault();
  const id  = document.getElementById('prop-id').value;
  const btn = document.getElementById('save-prop-btn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const amenitiesRaw = document.getElementById('prop-amenities').value;
  const imagesRaw    = document.getElementById('prop-images').value;

  const payload = {
    title:       document.getElementById('prop-title').value,
    description: document.getElementById('prop-desc').value,
    location: {
      address: document.getElementById('prop-address').value,
      city:    document.getElementById('prop-city').value,
    },
    price:     document.getElementById('prop-price').value,
    size:      document.getElementById('prop-size').value,
    type:      document.getElementById('prop-type').value,
    status:    document.getElementById('prop-status').value,
    bedrooms:  document.getElementById('prop-bedrooms').value,
    bathrooms: document.getElementById('prop-bathrooms').value,
    amenities: amenitiesRaw.split(',').map(s => s.trim()).filter(Boolean),
    images:    imagesRaw.split('\n').map(s => s.trim()).filter(Boolean),
  };

  try {
    if (id) {
      await api(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      Toast.success('Property updated!');
    } else {
      await api('/properties', { method: 'POST', body: JSON.stringify(payload) });
      Toast.success('Property added!');
    }
    Modal.close('prop-modal');
    fetchProperties();
  } catch (err) {}

  btn.disabled = false; btn.textContent = 'Save Property';
}

async function deleteProperty(id, title) {
  if (!confirm(`Delete "${title}"?`)) return;
  try {
    await api(`/properties/${id}`, { method: 'DELETE' });
    Toast.success('Property deleted');
    fetchProperties();
  } catch (err) {}
}

/* ══════════════════════════════════════════════════════════════
   ── CLIENTS PAGE ──
   ══════════════════════════════════════════════════════════════ */
let clientsState = { page:1, search:'', type:'', data:[] };

async function initClientsPage() {
  if (!requireAuth()) return;
  buildSidebar();
  await fetchClients();

  document.getElementById('search-clients')?.addEventListener('input', debounce(v => { clientsState.search = v; clientsState.page = 1; fetchClients(); }, 400));
  document.getElementById('filter-client-type')?.addEventListener('change', e => { clientsState.type = e.target.value; clientsState.page = 1; fetchClients(); });
  document.getElementById('btn-add-client')?.addEventListener('click', () => openClientModal());
  document.getElementById('client-form')?.addEventListener('submit', submitClientForm);
}

async function fetchClients() {
  const tbody = document.getElementById('clients-table-body');
  if (!tbody) return;
  tbody.innerHTML = skeletonRows(6, 5);

  const params = new URLSearchParams({ page: clientsState.page, limit: 15 });
  if (clientsState.search) params.append('search', clientsState.search);
  if (clientsState.type)   params.append('type',   clientsState.type);

  try {
    const res = await api(`/clients?${params}`);
    if (!res?.success) return;
    clientsState.data = res.data;
    tbody.innerHTML = res.data.length
      ? res.data.map(c => `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:10px">
              <div class="user-avatar" style="width:34px;height:34px;font-size:0.78rem">${Fmt.initials(c.name)}</div>
              <div><div class="td-bold">${c.name}</div><div class="td-muted">${c.email || '—'}</div></div>
            </div>
          </td>
          <td>${c.phone}</td>
          <td>${badge(c.type)}</td>
          <td>${Fmt.currency(c.budget)}</td>
          <td>${badge(c.status)}</td>
          <td>${c.assignedAgent?.name || '—'}</td>
          <td>
            <div class="action-btns">
              <button class="btn btn-sm btn-secondary btn-icon" onclick="openClientModal('${c._id}')"><i class="fa-solid fa-pen"></i></button>
              ${Auth.isManager() ? `<button class="btn btn-sm btn-danger btn-icon" onclick="deleteClient('${c._id}','${c.name}')"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
          </td>
        </tr>
      `).join('')
      : `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-users"></i><h3>No clients found</h3></div></td></tr>`;
    renderPagination('clients-pagination', res.pagination, (p) => { clientsState.page = p; fetchClients(); });
  } catch (err) {}
}

async function openClientModal(id = null) {
  const form  = document.getElementById('client-form');
  const title = document.getElementById('client-modal-title');
  form.reset();
  document.getElementById('client-id').value = '';

  if (id) {
    title.textContent = 'Edit Client';
    try {
      const res = await api(`/clients/${id}`);
      const c   = res.data;
      document.getElementById('client-id').value     = c._id;
      document.getElementById('client-name').value   = c.name;
      document.getElementById('client-email').value  = c.email || '';
      document.getElementById('client-phone').value  = c.phone;
      document.getElementById('client-type').value   = c.type;
      document.getElementById('client-budget').value = c.budget || '';
      document.getElementById('client-notes').value  = c.notes || '';
      document.getElementById('client-status').value = c.status;
    } catch (err) { return; }
  } else {
    title.textContent = 'Add New Client';
  }

  Modal.open('client-modal');
}

async function submitClientForm(e) {
  e.preventDefault();
  const id  = document.getElementById('client-id').value;
  const btn = document.getElementById('save-client-btn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const payload = {
    name:   document.getElementById('client-name').value,
    email:  document.getElementById('client-email').value,
    phone:  document.getElementById('client-phone').value,
    type:   document.getElementById('client-type').value,
    budget: document.getElementById('client-budget').value,
    notes:  document.getElementById('client-notes').value,
    status: document.getElementById('client-status').value,
  };

  try {
    if (id) {
      await api(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      Toast.success('Client updated!');
    } else {
      await api('/clients', { method: 'POST', body: JSON.stringify(payload) });
      Toast.success('Client added!');
    }
    Modal.close('client-modal');
    fetchClients();
  } catch (err) {}

  btn.disabled = false; btn.textContent = 'Save Client';
}

async function deleteClient(id, name) {
  if (!confirm(`Delete client "${name}"?`)) return;
  try {
    await api(`/clients/${id}`, { method: 'DELETE' });
    Toast.success('Client deleted');
    fetchClients();
  } catch (err) {}
}

/* ══════════════════════════════════════════════════════════════
   ── DEALS PAGE (KANBAN) ──
   ══════════════════════════════════════════════════════════════ */
const DEAL_STAGES = ['Negotiation', 'Agreement', 'Inspection', 'Financing', 'Closed', 'Lost'];
const STAGE_COLORS = { Negotiation:'#f59e0b', Agreement:'#06b6d4', Inspection:'#8b5cf6', Financing:'#6366f1', Closed:'#10b981', Lost:'#ef4444' };

let dealsData = [];
let draggedDeal = null;

async function initDealsPage() {
  if (!requireAuth()) return;
  buildSidebar();
  await fetchDeals();
  document.getElementById('btn-add-deal')?.addEventListener('click', () => openDealModal());
  document.getElementById('deal-form')?.addEventListener('submit', submitDealForm);
}

async function fetchDeals() {
  try {
    const res = await api('/deals');
    if (!res?.success) return;
    dealsData = res.data;
    renderKanban(dealsData);

    // Summary counts
    DEAL_STAGES.forEach(stage => {
      const el = document.getElementById(`count-${stage.toLowerCase()}`);
      if (el) el.textContent = dealsData.filter(d => d.stage === stage).length;
    });
  } catch (err) {}
}

function renderKanban(deals) {
  DEAL_STAGES.forEach(stage => {
    const col = document.getElementById(`col-${stage.toLowerCase()}`);
    if (!col) return;

    const stageDeals = deals.filter(d => d.stage === stage);
    const countEl    = col.querySelector('.col-count');
    if (countEl) countEl.textContent = stageDeals.length;

    const cards = col.querySelector('.kanban-cards');
    cards.innerHTML = stageDeals.length
      ? stageDeals.map(d => `
        <div class="deal-card" draggable="true" data-id="${d._id}" data-stage="${d.stage}">
          <div class="deal-card-title">${d.title}</div>
          <div class="deal-card-meta">
            <span><i class="fa-solid fa-user" style="margin-right:4px;color:var(--accent)"></i>${d.client?.name || '—'}</span>
            ${d.property ? `<span><i class="fa-solid fa-building" style="margin-right:4px;color:var(--cyan)"></i>${d.property.title || 'Property'}</span>` : ''}
            <span><i class="fa-solid fa-calendar" style="margin-right:4px;color:var(--amber)"></i>${Fmt.date(d.expectedCloseDate)}</span>
          </div>
          <div class="deal-card-value">${Fmt.currency(d.value)}</div>
          <div class="deal-card-footer">
            <span class="deal-card-agent">${d.agent?.name || '—'}</span>
            <div class="action-btns">
              <button class="btn btn-sm btn-secondary btn-icon" onclick="openDealModal('${d._id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
              ${Auth.isManager() ? `<button class="btn btn-sm btn-danger btn-icon" onclick="deleteDeal('${d._id}','${d.title}')" title="Delete"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
          </div>
        </div>
      `).join('')
      : `<div style="text-align:center;padding:20px;color:var(--text-muted);font-size:0.8rem">No deals</div>`;

    // Drag events
    cards.querySelectorAll('.deal-card').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        draggedDeal = { id: card.dataset.id, stage: card.dataset.stage };
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    cards.addEventListener('dragover', (e) => { e.preventDefault(); cards.classList.add('drag-over'); });
    cards.addEventListener('dragleave', () => cards.classList.remove('drag-over'));
    cards.addEventListener('drop', async (e) => {
      e.preventDefault();
      cards.classList.remove('drag-over');
      if (!draggedDeal || draggedDeal.stage === stage) return;

      try {
        await api(`/deals/${draggedDeal.id}`, {
          method: 'PUT',
          body: JSON.stringify({ stage })
        });
        Toast.success(`Deal moved to ${stage}`);
        await fetchDeals();
      } catch (err) {}
      draggedDeal = null;
    });
  });
}

async function openDealModal(id = null) {
  const form  = document.getElementById('deal-form');
  const title = document.getElementById('deal-modal-title');
  form.reset();
  document.getElementById('deal-id').value = '';

  // Populate client dropdown
  try {
    const cRes = await api('/clients?limit=100');
    const clientSel = document.getElementById('deal-client');
    if (clientSel && cRes?.data) {
      clientSel.innerHTML = '<option value="">Select Client *</option>' +
        cRes.data.map(c => `<option value="${c._id}">${c.name}</option>`).join('');
    }
    const pRes = await api('/properties?limit=100&status=Available');
    const propSel = document.getElementById('deal-property');
    if (propSel && pRes?.data) {
      propSel.innerHTML = '<option value="">Select Property (optional)</option>' +
        pRes.data.map(p => `<option value="${p._id}">${p.title} – ${Fmt.currency(p.price)}</option>`).join('');
    }
  } catch (err) {}

  if (id) {
    title.textContent = 'Edit Deal';
    try {
      const res = await api(`/deals/${id}`);
      const d   = res.data;
      document.getElementById('deal-id').value            = d._id;
      document.getElementById('deal-title').value         = d.title;
      document.getElementById('deal-value').value         = d.value;
      document.getElementById('deal-stage').value         = d.stage;
      document.getElementById('deal-commission').value    = d.commissionRate;
      document.getElementById('deal-client').value        = d.client?._id || '';
      document.getElementById('deal-property').value      = d.property?._id || '';
      document.getElementById('deal-notes').value         = d.notes || '';
      if (document.getElementById('deal-closedate')) document.getElementById('deal-closedate').value = d.expectedCloseDate ? d.expectedCloseDate.split('T')[0] : '';
    } catch (err) { return; }
  } else {
    title.textContent = 'Add New Deal';
  }

  Modal.open('deal-modal');
}

async function submitDealForm(e) {
  e.preventDefault();
  const id  = document.getElementById('deal-id').value;
  const btn = document.getElementById('save-deal-btn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const payload = {
    title:          document.getElementById('deal-title').value,
    value:          document.getElementById('deal-value').value,
    stage:          document.getElementById('deal-stage').value,
    commissionRate: document.getElementById('deal-commission').value,
    client:         document.getElementById('deal-client').value,
    property:       document.getElementById('deal-property').value || undefined,
    notes:          document.getElementById('deal-notes').value,
    expectedCloseDate: document.getElementById('deal-closedate')?.value || undefined,
  };

  try {
    if (id) {
      await api(`/deals/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      Toast.success('Deal updated!');
    } else {
      await api('/deals', { method: 'POST', body: JSON.stringify(payload) });
      Toast.success('Deal added!');
    }
    Modal.close('deal-modal');
    fetchDeals();
  } catch (err) {}

  btn.disabled = false; btn.textContent = 'Save Deal';
}

async function deleteDeal(id, title) {
  if (!confirm(`Delete deal "${title}"?`)) return;
  try {
    await api(`/deals/${id}`, { method: 'DELETE' });
    Toast.success('Deal deleted');
    fetchDeals();
  } catch (err) {}
}

/* ══════════════════════════════════════════════════════════════
   ── ACTIVITIES PAGE ──
   ══════════════════════════════════════════════════════════════ */
let activitiesState = { page:1, type:'' };

async function initActivitiesPage() {
  if (!requireAuth()) return;
  buildSidebar();
  await fetchActivities();

  document.getElementById('filter-act-type')?.addEventListener('change', e => { activitiesState.type = e.target.value; activitiesState.page = 1; fetchActivities(); });
  document.getElementById('btn-add-activity')?.addEventListener('click', () => openActivityModal());
  document.getElementById('activity-form')?.addEventListener('submit', submitActivityForm);
}

async function fetchActivities() {
  const container = document.getElementById('activities-timeline');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>';

  const params = new URLSearchParams({ page: activitiesState.page, limit: 20 });
  if (activitiesState.type) params.append('type', activitiesState.type);

  const iconMap  = { call:'fa-phone', email:'fa-envelope', meeting:'fa-calendar-days', note:'fa-note-sticky', followup:'fa-bell', status_change:'fa-arrows-rotate' };
  const labelMap = { call:'Call', email:'Email', meeting:'Meeting', note:'Note', followup:'Follow-up', status_change:'Status Change' };

  try {
    const res = await api(`/activities?${params}`);
    if (!res?.success) return;

    if (!res.data.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-timeline"></i><h3>No activities yet</h3><p>Start logging calls, emails, and meetings</p></div>`;
      return;
    }

    container.innerHTML = `<div class="timeline">${res.data.map(a => `
      <div class="timeline-item">
        <div class="timeline-icon ${a.type}">
          <i class="fa-solid ${iconMap[a.type] || 'fa-circle'}"></i>
        </div>
        <div class="timeline-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div>
              <span style="font-size:0.75rem;font-weight:600;color:var(--accent)">${labelMap[a.type] || a.type}</span>
              ${a.lead?.name   ? `<span class="badge badge-new" style="margin-left:6px;font-size:0.65rem">Lead: ${a.lead.name}</span>` : ''}
              ${a.client?.name ? `<span class="badge badge-buyer" style="margin-left:6px;font-size:0.65rem">Client: ${a.client.name}</span>` : ''}
              ${a.deal?.title  ? `<span class="badge badge-agreement" style="margin-left:6px;font-size:0.65rem">Deal: ${a.deal.title}</span>` : ''}
            </div>
            <span style="font-size:0.72rem;color:var(--text-muted);flex-shrink:0">${Fmt.date(a.createdAt)}</span>
          </div>
          <div class="timeline-desc" style="margin-top:4px">${a.description}</div>
          <div class="timeline-meta">by ${a.createdBy?.name || 'System'} · ${Fmt.timeAgo(a.createdAt)}</div>
        </div>
      </div>
    `).join('')}</div>`;

    renderPagination('activities-pagination', res.pagination, (p) => { activitiesState.page = p; fetchActivities(); });
  } catch (err) {}
}

async function openActivityModal() {
  // Populate entity dropdowns
  try {
    const lRes = await api('/leads?limit=100');
    const cRes = await api('/clients?limit=100');
    const dRes = await api('/deals?limit=100');

    const leadSel   = document.getElementById('act-lead');
    const clientSel = document.getElementById('act-client');
    const dealSel   = document.getElementById('act-deal');

    if (leadSel && lRes?.data) {
      leadSel.innerHTML = '<option value="">— Link to Lead (optional) —</option>' + lRes.data.map(l => `<option value="${l._id}">${l.name}</option>`).join('');
    }
    if (clientSel && cRes?.data) {
      clientSel.innerHTML = '<option value="">— Link to Client (optional) —</option>' + cRes.data.map(c => `<option value="${c._id}">${c.name}</option>`).join('');
    }
    if (dealSel && dRes?.data) {
      dealSel.innerHTML = '<option value="">— Link to Deal (optional) —</option>' + dRes.data.map(d => `<option value="${d._id}">${d.title}</option>`).join('');
    }
  } catch (err) {}

  document.getElementById('activity-form')?.reset();
  Modal.open('activity-modal');
}

async function submitActivityForm(e) {
  e.preventDefault();
  const btn = document.getElementById('save-activity-btn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const payload = {
    type:        document.getElementById('act-type').value,
    description: document.getElementById('act-desc').value,
    lead:        document.getElementById('act-lead')?.value   || undefined,
    client:      document.getElementById('act-client')?.value || undefined,
    deal:        document.getElementById('act-deal')?.value   || undefined,
    scheduledAt: document.getElementById('act-scheduled')?.value || undefined,
  };

  try {
    await api('/activities', { method: 'POST', body: JSON.stringify(payload) });
    Toast.success('Activity logged!');
    Modal.close('activity-modal');
    fetchActivities();
  } catch (err) {}

  btn.disabled = false; btn.textContent = 'Save Activity';
}

/* ══════════════════════════════════════════════════════════════
   ── SHARED UTILITIES ──
   ══════════════════════════════════════════════════════════════ */

function renderPagination(containerId, pagination, onPage) {
  const el = document.getElementById(containerId);
  if (!el || !pagination) return;

  const { total, page, limit, pages } = pagination;
  const start = (page - 1) * limit + 1;
  const end   = Math.min(page * limit, total);

  el.innerHTML = `
    <span>${total > 0 ? `Showing ${start}–${end} of ${total}` : 'No results'}</span>
    <div class="pagination-btns">
      <button class="page-btn" onclick="(${onPage.toString()})(${page - 1})" ${page <= 1 ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      ${Array.from({length: Math.min(pages, 5)}, (_, i) => {
        const p = i + 1;
        return `<button class="page-btn ${p === page ? 'active' : ''}" onclick="(${onPage.toString()})(${p})">${p}</button>`;
      }).join('')}
      <button class="page-btn" onclick="(${onPage.toString()})(${page + 1})" ${page >= pages ? 'disabled' : ''}>
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>
  `;
}

function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn(typeof args[0] === 'object' ? args[0].target?.value : args[0], ...args.slice(1)), delay);
  };
}

// Wire debounce to input elements
document.addEventListener('DOMContentLoaded', () => {
  ['search-leads','search-props','search-clients'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', debounce(el.oninput || (() => {}), 400));
  });
});

/* ── Auto-init based on page ──────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop() || '';

  if (page === 'login.html' || page === '')        initLoginPage();
  else if (page === 'dashboard.html')              initDashboardPage();
  else if (page === 'leads.html')                  initLeadsPage();
  else if (page === 'properties.html')             initPropertiesPage();
  else if (page === 'clients.html')                initClientsPage();
  else if (page === 'deals.html')                  initDealsPage();
  else if (page === 'activities.html')             initActivitiesPage();

  Chatbot.init();
});
