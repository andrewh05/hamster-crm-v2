import './style.css'
import { DEFAULT_QUERY_SNIPPETS } from './querySnippets.js';

// API Configuration
const API_URL = 'https://api.learncodinglb.com';

// State Management
let customers = [];
let bugs = [];
let reports = [];
let querySnippets = [];
let linksAccounts = [];
let tutorials = [];
let dataEntries = [];
let instructions = [];
let resourceCodes = [];
let currentUser = JSON.parse(localStorage.getItem('crm_user') || 'null');
window.tutorialSearchQuery = '';
window.tutorialTypeFilter = 'All';
let reportCustomerSearchTimer;
let deCustomerSearchTimer;
let queriesApiAvailable = true;

// Filter State
window.customerSearchQuery = '';
window.reportSearchQuery = '';
window.reportStatusFilter = 'All';
window.querySearchQuery = '';
window.linksAccountSearchQuery = '';
window.linksAccountTypeFilter = 'All';
window.bugSearchQuery = '';
window.instructionSearchQuery = '';
window.resourceCodeSearchQuery = '';
window.resourceCodeTab = 'Default';
window.instructionCategoryFilter = 'All';
window.bugStatusFilter = 'All';
window.bugSeverityFilter = 'All';
window.customerPage = 1;
const CUSTOMERS_PER_PAGE = 10;


// Cache timestamps to prevent redundant fetching
let lastFetch = {
  customers: 0,
  bugs: 0,
  reports: 0,
  linksAccounts: 0,
  tutorials: 0,
  dataEntries: 0,
  instructions: 0,
  resourceCodes: 0
};
const CACHE_TTL = 60000; // 60 seconds

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
}[char]));

// ── Mobile Sidebar ─────────────────────────────────────────────────────────
window.toggleMobileSidebar = () => {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar) return;
  const isOpen = sidebar.classList.contains('mobile-open');
  if (isOpen) {
    sidebar.classList.remove('mobile-open');
    overlay?.classList.remove('active');
    document.body.style.overflow = '';
  } else {
    sidebar.classList.add('mobile-open');
    overlay?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
};

window.closeMobileSidebar = () => {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar) return;
  sidebar.classList.remove('mobile-open');
  overlay?.classList.remove('active');
  document.body.style.overflow = '';
};

// Close sidebar when a nav link is clicked on mobile
document.addEventListener('click', (e) => {
  const link = e.target.closest('.nav-link');
  if (link && window.innerWidth <= 768) {
    window.closeMobileSidebar();
  }
});
// ──────────────────────────────────────────────────────────────────────────

const QUERY_STORAGE_KEY = 'hamster-crm-query-snippets';

const normalizeQuerySnippet = (query) => ({
  id: query.id ?? `local-${globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : Date.now()}`,
  title: query.title || 'Untitled Query',
  description: query.description || '',
  sql: query.sql || '',
});

const getDefaultQuerySnippets = () => DEFAULT_QUERY_SNIPPETS.map(normalizeQuerySnippet);

const loadLocalQueries = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(QUERY_STORAGE_KEY) || '[]');
    return Array.isArray(stored) && stored.length
      ? stored.map(normalizeQuerySnippet)
      : getDefaultQuerySnippets();
  } catch (err) {
    return getDefaultQuerySnippets();
  }
};

const saveLocalQueries = (queries) => {
  localStorage.setItem(QUERY_STORAGE_KEY, JSON.stringify(queries.map(normalizeQuerySnippet)));
};

const queryPayload = (query) => ({
  title: String(query.title || '').trim(),
  description: String(query.description || '').trim(),
  sql: String(query.sql || '').trim(),
});

const seedDefaultQueries = async () => {
  const createdQueries = [];

  for (const query of DEFAULT_QUERY_SNIPPETS) {
    const response = await fetch(`${API_URL}/queries/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(queryPayload(query)),
    });

    if (!response.ok) {
      throw new Error('Query seed failed');
    }

    createdQueries.push(await response.json());
  }

  return createdQueries;
};

const loadQueries = async () => {
  try {
    const queryRes = await fetch(`${API_URL}/queries/`);
    if (!queryRes.ok) throw new Error('Queries endpoint unavailable');

    let loadedQueries = await queryRes.json();
    if (!loadedQueries.length) {
      loadedQueries = await seedDefaultQueries();
    }

    querySnippets = loadedQueries.map(normalizeQuerySnippet);
    saveLocalQueries(querySnippets);
    queriesApiAvailable = true;
  } catch (err) {
    queriesApiAvailable = false;
    querySnippets = loadLocalQueries();
    saveLocalQueries(querySnippets);
    console.warn('Queries API unavailable, using local query snippets:', err);
  }
};

const customerMatchesQuery = (customer, query) => {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return false;

  return Object.values(customer).some((value) => {
    if (Array.isArray(value)) {
      return value.join(' ').toLowerCase().includes(normalizedQuery);
    }
    return value !== null && value !== undefined && String(value).toLowerCase().includes(normalizedQuery);
  });
};

const formatDateTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

// Get the current logged-in user name from the UI
const getCurrentAgent = () => {
  return currentUser ? currentUser.full_name : 'System Agent';
};

// Modular Fetching Logic
const fetchCustomers = async (force = false) => {
  if (!force && Date.now() - lastFetch.customers < CACHE_TTL && customers.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/customers/`);
    if (res.ok) {
      customers = await res.json();
      lastFetch.customers = Date.now();
    }
  } catch (err) { console.error("Customer Fetch Error:", err); }
};

const fetchBugs = async (force = false) => {
  if (!force && Date.now() - lastFetch.bugs < CACHE_TTL && bugs.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/bugs/`);
    if (res.ok) {
      bugs = await res.json();
      lastFetch.bugs = Date.now();
    }
  } catch (err) { console.error("Bug Fetch Error:", err); }
};

const fetchReports = async (force = false) => {
  if (!force && Date.now() - lastFetch.reports < CACHE_TTL && reports.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/reports/`);
    if (res.ok) {
      reports = await res.json();
      lastFetch.reports = Date.now();
    }
  } catch (err) { console.error("Report Fetch Error:", err); }
};

const fetchLinksAccounts = async (force = false) => {
  if (!force && Date.now() - lastFetch.linksAccounts < CACHE_TTL && linksAccounts.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/links-accounts/`);
    if (res.ok) {
      linksAccounts = await res.json();
      lastFetch.linksAccounts = Date.now();
    }
  } catch (err) { console.error("Links & Accounts Fetch Error:", err); }
};

const fetchTutorials = async (force = false) => {
  if (!force && Date.now() - lastFetch.tutorials < CACHE_TTL && tutorials.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/tutorials/`);
    if (res.ok) {
      tutorials = await res.json();
      lastFetch.tutorials = Date.now();
    }
  } catch (err) { console.error("Tutorial Fetch Error:", err); }
};

const fetchDataEntries = async (force = false) => {
  if (!force && Date.now() - lastFetch.dataEntries < CACHE_TTL && dataEntries.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/data-entries/`);
    if (res.ok) {
      dataEntries = await res.json();
      lastFetch.dataEntries = Date.now();
      updateDataEntryBadge();
    }
  } catch (err) { console.error("Data Entry Fetch Error:", err); }
};

const fetchResourceCodes = async (force = false) => {
  if (!force && Date.now() - lastFetch.resourceCodes < CACHE_TTL && resourceCodes.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/resource-codes/`);
    if (res.ok) {
      resourceCodes = await res.json();
      lastFetch.resourceCodes = Date.now();
    }
  } catch (err) { console.error("Resource Codes Fetch Error:", err); }
};

const fetchInstructions = async (force = false) => {
  if (!force && Date.now() - lastFetch.instructions < CACHE_TTL && instructions.length > 0) return;
  try {
    const res = await fetch(`${API_URL}/instructions/`);
    if (res.ok) {
      instructions = await res.json();
      lastFetch.instructions = Date.now();
    }
  } catch (err) { console.error("Instructions Fetch Error:", err); }
};

const updateDataEntryBadge = () => {
  const badge = document.getElementById('data-entry-badge');
  if (!badge) return;
  const pendingCount = dataEntries.filter(de => de.status !== 'Finished').length;
  if (pendingCount > 0) {
    badge.innerText = pendingCount;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
};

// DOM Elements
const viewContainer = document.getElementById('view-container');
const modal = document.getElementById('customer-modal');
const customerForm = document.getElementById('customer-form');

const renderCustomSelect = (id, value, options, label = '') => {
  const selectedOption = options.find(option => option.value === value) || options[0];

  return `
    <label class="custom-select-field">
      ${label ? `<span>${escapeHTML(label)}</span>` : ''}
      <input type="hidden" id="${escapeHTML(id)}" value="${escapeHTML(selectedOption.value)}">
      <div class="custom-select" data-custom-select="${escapeHTML(id)}">
        <button type="button" class="custom-select-trigger" onclick="window.toggleCustomSelect(event, '${escapeHTML(id)}')">
          <span class="custom-select-value">${escapeHTML(selectedOption.label)}</span>
          <i data-lucide="chevron-down"></i>
        </button>
        <div class="custom-select-menu">
          ${options.map(option => `
            <button type="button" class="custom-select-option ${option.value === selectedOption.value ? 'selected' : ''}" onclick="window.setCustomSelectValue('${escapeHTML(id)}', '${escapeHTML(option.value)}', '${escapeHTML(option.label)}')">
              ${escapeHTML(option.label)}
            </button>
          `).join('')}
        </div>
      </div>
    </label>
  `;
};

const getFilteredCustomers = (query = '') => {
  const trimmedQuery = query.trim();
  return trimmedQuery
    ? customers.filter(customer => customerMatchesQuery(customer, trimmedQuery))
    : customers;
};

const renderCustomerRows = (query = '') => {
  const filtered = getFilteredCustomers(query);
  const totalPages = Math.ceil(filtered.length / CUSTOMERS_PER_PAGE);
  
  // Ensure current page is valid after filtering
  if (window.customerPage > totalPages && totalPages > 0) {
    window.customerPage = totalPages;
  }

  const start = (window.customerPage - 1) * CUSTOMERS_PER_PAGE;
  const paginated = filtered.slice(start, start + CUSTOMERS_PER_PAGE);

  return paginated.length === 0 ? `
    <tr><td colspan="6" style="text-align: center; padding: 4rem; color: var(--text-muted)">No customers found.</td></tr>
  ` : paginated.map(cust => `
    <tr>
      <td>
        <div class="customer-info">
          <div class="customer-avatar">${escapeHTML(cust.name ? cust.name[0] : '?')}</div>
          <div style="font-weight: 600">${escapeHTML(cust.name)}</div>
        </div>
      </td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.5rem">
          <div style="font-size: 0.9rem; color: var(--text-muted)">${escapeHTML(cust.email)}</div>
          <button class="copy-btn" onclick="window.copyToClipboard('${cust.email}', this)">
            <i data-lucide="copy" style="width: 14px"></i>
          </button>
        </div>
      </td>
      <td><div style="font-weight: 500">${escapeHTML(cust.company || '-')}</div></td>
      <td><div style="font-size: 0.9rem">${escapeHTML(cust.location || '-')}</div></td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.5rem">
          <div style="font-size: 0.9rem">${escapeHTML(cust.phone || '-')}</div>
        </div>
      </td>
      <td>
        <div class="action-menu-container" style="display: flex; gap: 0.65rem; align-items: center; justify-content: flex-end; padding-right: 1rem">
          <button class="action-plus-btn" style="background: rgba(255, 255, 255, 0.05); color: var(--text-main); box-shadow: none; border: 1px solid var(--glass-border); width: 34px; height: 34px;" title="Copy Full Info" onclick="window.copyFullInfo(${cust.id}, this)">
            <i data-lucide="clipboard-list" style="width: 14px"></i>
          </button>
          <button class="action-plus-btn" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.2); box-shadow: none; width: 34px; height: 34px;" title="Web Credentials" onclick="window.copyWebCredentials(${cust.id}, this)">
            <i data-lucide="globe" style="width: 14px"></i>
          </button>
          <button class="action-plus-btn" style="width: 34px; height: 34px;" onclick="window.toggleActionMenu(event, ${cust.id})">
            <i data-lucide="plus" style="width: 14px"></i>
          </button>
          <div class="action-dropdown" id="menu-${cust.id}">
            <button onclick="window.editCustomer(${cust.id})"><i data-lucide="edit-3"></i> Edit Details</button>
            <button onclick="window.setAdvancedInfo(${cust.id})"><i data-lucide="settings-2"></i> Advanced Info</button>
            <button class="delete-opt" onclick="window.deleteCustomer(${cust.id})"><i data-lucide="trash-2"></i> Delete</button>
          </div>
        </div>
      </td>
    </tr>
  `).join('');
};

const renderCustomerPagination = () => {
  const filtered = getFilteredCustomers(window.customerSearchQuery || '');
  const totalPages = Math.ceil(filtered.length / CUSTOMERS_PER_PAGE);
  
  if (totalPages <= 1) return '';

  return `
    <div class="pagination-container" style="display: flex; justify-content: space-between; align-items: center; padding: 1.5rem 2rem; border-top: 1px solid var(--glass-border)">
      <div style="font-size: 0.85rem; color: var(--text-muted)">
        Showing <span style="color: #fff; font-weight: 600">${Math.min(filtered.length, (window.customerPage - 1) * CUSTOMERS_PER_PAGE + 1)}</span> to 
        <span style="color: #fff; font-weight: 600">${Math.min(filtered.length, window.customerPage * CUSTOMERS_PER_PAGE)}</span> of 
        <span style="color: #fff; font-weight: 600">${filtered.length}</span> customers
      </div>
      <div style="display: flex; gap: 0.5rem">
        <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.5rem 1rem; font-size: 0.85rem" 
          onclick="window.setCustomerPage(${window.customerPage - 1})" ${window.customerPage === 1 ? 'disabled' : ''}>
          <i data-lucide="chevron-left"></i> Previous
        </button>
        <div style="display: flex; align-items: center; gap: 0.25rem">
          ${(() => {
            let pages = [];
            for (let i = 1; i <= totalPages; i++) {
              if (i === 1 || i === totalPages || (i >= window.customerPage - 1 && i <= window.customerPage + 1)) {
                pages.push(i);
              } else if (pages[pages.length - 1] !== '...') {
                pages.push('...');
              }
            }
            return pages.map(p => p === '...' ? `<span style="color: var(--text-muted); padding: 0 0.5rem">...</span>` : `
              <button class="btn-primary" style="width: 36px; height: 36px; justify-content: center; padding: 0; font-size: 0.85rem; background: ${p === window.customerPage ? 'var(--primary)' : 'var(--glass-hover)'}; border: 1px solid ${p === window.customerPage ? 'var(--primary)' : 'var(--glass-border)'}; box-shadow: none" 
                onclick="window.setCustomerPage(${p})">${p}</button>
            `).join('');
          })()}
        </div>
        <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.5rem 1rem; font-size: 0.85rem" 
          onclick="window.setCustomerPage(${window.customerPage + 1})" ${window.customerPage === totalPages ? 'disabled' : ''}>
          Next <i data-lucide="chevron-right"></i>
        </button>
      </div>
    </div>
  `;
};

window.setCustomerPage = (page) => {
  window.customerPage = page;
  updateCustomerTable();
};

const updateCustomerTable = () => {
  const tableBody = document.getElementById('customer-table-body');
  const pagination = document.getElementById('customer-pagination');
  if (!tableBody) return;

  tableBody.innerHTML = renderCustomerRows(window.customerSearchQuery || '');
  if (pagination) pagination.innerHTML = renderCustomerPagination();
  lucide.createIcons();
};

const getFilteredBugs = () => {
  const query = (window.bugSearchQuery || '').trim().toLowerCase();
  const statusFilter = window.bugStatusFilter || 'All';
  const severityFilter = window.bugSeverityFilter || 'All';

  return bugs.filter((bug) => {
    const matchesQuery = !query ||
      String(bug.title || '').toLowerCase().includes(query) ||
      String(bug.description || '').toLowerCase().includes(query) ||
      String(bug.agent_name || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'All' || bug.status === statusFilter;
    const matchesSeverity = severityFilter === 'All' || bug.severity === severityFilter;

    return matchesQuery && matchesStatus && matchesSeverity;
  });
};
const updateDashboardStats = () => {
  const statsGrid = document.querySelector('.stats-grid');
  const recentTable = document.querySelector('.section-card table tbody');
  if (!statsGrid || currentView !== 'dashboard') return;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const thisMonth = today.substring(0, 7);
  const todayAdded = customers.filter(c => c.date === today).length;
  const monthAdded = customers.filter(c => c.date && c.date.startsWith(thisMonth)).length;

  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Customers</div>
      <div class="stat-value">${customers.length}</div>
      <div class="stat-trend trend-up"><i data-lucide="users"></i> Lifetime growth</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Added Today</div>
      <div class="stat-value">${todayAdded}</div>
      <div class="stat-trend ${todayAdded > 0 ? 'trend-up' : ''}"><i data-lucide="calendar"></i> Since midnight</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Added This Month</div>
      <div class="stat-value">${monthAdded}</div>
      <div class="stat-trend trend-up"><i data-lucide="trending-up"></i> ${thisMonth}</div>
    </div>
  `;

  if (recentTable) {
    recentTable.innerHTML = customers.slice(0, 10).map(cust => `
      <tr>
        <td>
          <div class="customer-info">
            <div class="customer-avatar">${cust.name ? cust.name[0] : '?'}</div>
            <div style="font-weight: 600">${cust.name}</div>
          </div>
        </td>
        <td>
          <div style="display: flex; align-items: center; gap: 0.5rem">
            <div style="font-size: 0.85rem">${cust.email}</div>
            <button class="copy-btn" onclick="window.copyToClipboard('${cust.email}', this)"><i data-lucide="copy" style="width: 14px"></i></button>
          </div>
        </td>
        <td><div style="font-weight: 500">${cust.company || '-'}</div></td>
        <td><div style="font-size: 0.9rem; color: var(--text-muted)">${cust.location || '-'}</div></td>
        <td>
          <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.4rem 0.8rem; font-size: 0.75rem" onclick="window.switchView('customers')">Manage</button>
        </td>
      </tr>
    `).join('');
  }
  lucide.createIcons();
};

const updateResourceCodeGrid = () => {
  const grid = document.querySelector('.rc-grid');
  if (!grid || currentView !== 'resource-codes') return;

  const query = (window.resourceCodeSearchQuery || '').toLowerCase();
  const tab = window.resourceCodeTab || 'Default';
  const filtered = resourceCodes.filter(rc => {
    const matchesTab = rc.tab_category === tab;
    const matchesSearch = !query ||
      rc.title.toLowerCase().includes(query) ||
      (rc.description || '').toLowerCase().includes(query) ||
      rc.code_content.toLowerCase().includes(query);
    return matchesTab && matchesSearch;
  });

  grid.innerHTML = filtered.length === 0 ? `
    <div style="grid-column: 1 / -1; text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
      <i data-lucide="code" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
      <p style="color: var(--text-muted)">No codes found in this tab. Add one!</p>
    </div>
  ` : filtered.map(rc => `
    <div class="rc-card" style="background: var(--card-bg); border: 1px solid var(--glass-border); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;">
      <div style="padding: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <h3 style="font-size: 1.1rem; font-weight: 600; color: #fff; margin-bottom: 0.25rem;">${escapeHTML(rc.title)}</h3>
          ${rc.description ? `<p style="color: var(--text-muted); font-size: 0.85rem;">${escapeHTML(rc.description)}</p>` : ''}
        </div>
        <div style="display: flex; gap: 0.25rem; align-items: center">
          <button class="query-icon-btn" title="Edit" onclick="window.openResourceCodeModal(${rc.id})"><i data-lucide="edit-3" style="width:16px;"></i></button>
          <button class="query-icon-btn danger" title="Delete" onclick="window.deleteResourceCode(${rc.id})"><i data-lucide="trash-2" style="width:16px;"></i></button>
        </div>
      </div>
      <div style="background: rgba(0,0,0,0.3); padding: 1.25rem; flex: 1; position: relative;">
        <pre style="font-family: monospace; font-size: 0.8rem; color: #a5b4fc; white-space: pre-wrap; overflow-wrap: break-word; max-height: 200px; overflow-y: auto;">${escapeHTML(rc.code_content)}</pre>
        <button class="btn-primary" style="position: absolute; top: 0.75rem; right: 0.75rem; padding: 0.4rem 0.75rem; font-size: 0.75rem; background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.3); box-shadow: none;" onclick="window.copyResourceCode(${rc.id}, this)">
          <i data-lucide="copy" style="width:14px;"></i> Copy
        </button>
      </div>
      <div style="padding: 0.75rem 1.25rem; border-top: 1px solid rgba(255,255,255,0.05); font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
        <span>${formatDateTime(rc.created_at)}</span>
        <span style="color: #818cf8;">${rc.tab_category}</span>
      </div>
    </div>
  `).join('');
  lucide.createIcons();
};

const updateInstructionList = () => {
  const list = document.getElementById('instruction-list');
  if (!list || currentView !== 'instructions') return;

  const query = (window.instructionSearchQuery || '').toLowerCase();
  const categoryFilter = window.instructionCategoryFilter || 'All';
  const filtered = instructions.filter(inst => {
    const matchesCategory = categoryFilter === 'All' || inst.category === categoryFilter;
    const matchesSearch = !query || inst.title.toLowerCase().includes(query) || inst.content.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  list.innerHTML = filtered.length === 0 ? `
    <div style="text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
      <i data-lucide="book-open" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
      <p style="color: var(--text-muted)">No instructions found.</p>
    </div>
  ` : filtered.map(inst => `
    <details class="instruction-card" id="inst-${inst.id}">
      <summary class="instruction-summary">
        <div class="instruction-summary-left">
          <div class="instruction-icon"><i data-lucide="file-text"></i></div>
          <div>
            <h3>${escapeHTML(inst.title)}</h3>
            <div class="instruction-meta">
              ${inst.category ? `<span class="instruction-category">${escapeHTML(inst.category)}</span>` : ''}
              <span>${formatDateTime(inst.created_at)}</span>
            </div>
          </div>
        </div>
        <div class="instruction-summary-actions">
          <button class="query-icon-btn" onclick="event.stopPropagation(); window.openInstructionModal(${inst.id})"><i data-lucide="edit-3"></i></button>
          <button class="query-icon-btn danger" onclick="event.stopPropagation(); window.deleteInstruction(${inst.id})"><i data-lucide="trash-2"></i></button>
          <i data-lucide="chevron-down" class="instruction-chevron"></i>
        </div>
      </summary>
      <div class="instruction-content">
        <pre class="instruction-body">${escapeHTML(inst.content)}</pre>
        <button class="btn-primary" onclick="window.copyInstructionContent(${inst.id}, this)">Copy</button>
      </div>
    </details>
  `).join('');
  lucide.createIcons();
};

const updateDataEntryGrid = () => {
  const stats = document.getElementById('de-stats-grid');
  const list = document.getElementById('de-list-container');
  if (!stats || !list || currentView !== 'data-entry') return;

  // Update Stats
  stats.innerHTML = `
    <div class="de-stat-card">
      <div class="de-stat-icon" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6"><i data-lucide="layers"></i></div>
      <div><div class="de-stat-label">Total Tasks</div><div class="de-stat-value">${dataEntries.length}</div></div>
    </div>
    <div class="de-stat-card">
      <div class="de-stat-icon" style="background: rgba(16, 185, 129, 0.1); color: #10b981"><i data-lucide="check-circle-2"></i></div>
      <div><div class="de-stat-label">Completed</div><div class="de-stat-value">${dataEntries.filter(de => de.status === 'Finished').length}</div></div>
    </div>
    <div class="de-stat-card">
      <div class="de-stat-icon" style="background: rgba(6, 182, 212, 0.1); color: var(--secondary)"><i data-lucide="clock-3"></i></div>
      <div><div class="de-stat-label">Pending</div><div class="de-stat-value">${dataEntries.filter(de => de.status === 'Pending').length}</div></div>
    </div>
    <div class="de-stat-card">
      <div class="de-stat-icon" style="background: rgba(239, 68, 68, 0.1); color: #ef4444"><i data-lucide="alert-circle"></i></div>
      <div><div class="de-stat-label">Overdue</div><div class="de-stat-value">${dataEntries.filter(de => de.status !== 'Finished' && new Date(de.due_date) < new Date()).length}</div></div>
    </div>
  `;

  // Update List
  const query = (window.dataEntrySearchQuery || '').toLowerCase();
  const filtered = dataEntries.filter(de => {
    const matchesSearch = de.customer_name.toLowerCase().includes(query);
    const isOverdue = de.status !== 'Finished' && new Date(de.due_date) < new Date();
    if (window.dataEntryFilter === 'returned') return matchesSearch && de.status === 'Returned';
    if (window.dataEntryFilter === 'overdue') return matchesSearch && isOverdue;
    if (window.dataEntryFilter === 'finished') return matchesSearch && de.status === 'Finished';
    return matchesSearch;
  }).sort((a, b) => {
    const getPriority = (de) => {
      if (de.status === 'Returned') return 0;
      if (de.status !== 'Finished' && new Date(de.due_date) < new Date()) return 1;
      if (de.status === 'Pending') return 2;
      return 3;
    };
    return getPriority(a) - getPriority(b);
  });

  if (filtered.length === 0) {
    list.innerHTML = `
      <div style="text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 30px; border: 1px dashed var(--glass-border)">
        <i data-lucide="search" style="width: 50px; height: 50px; color: var(--text-muted); margin-bottom: 1.5rem"></i>
        <p style="color: var(--text-muted); font-size: 1.1rem">No tasks found matching your criteria.</p>
      </div>
    `;
  } else {
    list.innerHTML = filtered.map(de => {
      const isOverdue = de.status !== 'Finished' && new Date(de.due_date) < new Date();
      const statusColor = de.status === 'Finished' ? '#10b981' : de.status === 'Returned' ? '#ef4444' : '#3b82f6';
      const cust = customers.find(c => c.name === de.customer_name);
      
      return `
        <article class="section-card" onclick="window.openDataEntryDetailsModal(${de.id})" style="padding: 1.25rem 1.75rem; display: grid; grid-template-columns: 2fr 1.5fr 1fr 1fr auto; align-items: center; gap: 2rem; position: relative; cursor: pointer; transition: all 0.2s ease">
          <div style="display: flex; align-items: center; gap: 1.25rem; min-width: 0">
            <div style="width: 48px; height: 48px; background: ${statusColor}15; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; position: relative">
              <i data-lucide="user" style="width: 24px; color: ${statusColor}"></i>
              <span style="position: absolute; bottom: -2px; right: -2px; width: 12px; height: 12px; border-radius: 50%; background: ${statusColor}; border: 3px solid #0d1424;"></span>
            </div>
            <div style="min-width: 0">
              <div style="font-weight: 700; color: #fff; font-size: 1.1rem; margin-bottom: 0.15rem">${escapeHTML(de.customer_name)}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 0.5rem">
                <span style="color: var(--secondary); font-weight: 600">${escapeHTML(cust?.company || 'No Company')}</span>
                ${de.contact_number ? `<span style="color: var(--text-muted); opacity: 0.5">|</span> <span style="color: var(--text-main)">${escapeHTML(de.contact_number)}</span>` : ''}
              </div>
            </div>
          </div>
          <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; flex-direction: column; gap: 0.2rem">
            <div style="display: flex; align-items: center; gap: 0.4rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis"><i data-lucide="mail" style="width: 12px"></i> ${escapeHTML(cust?.email || '-')}</div>
            <div style="display: flex; align-items: center; gap: 0.4rem"><i data-lucide="phone" style="width: 12px"></i> ${escapeHTML(cust?.phone || '-')}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 0.75rem">
            <div style="display: flex">
              <div title="Assigned: ${de.agent_assigned}" style="width: 28px; height: 28px; background: var(--secondary); border-radius: 7px; font-size: 0.75rem; display: flex; align-items: center; justify-content: center; color: white; border: 2px solid #0d1424">${de.agent_assigned ? de.agent_assigned[0] : '?'}</div>
              ${de.agent_finished ? `<div title="Finished: ${de.agent_finished}" style="width: 28px; height: 28px; background: #10b981; border-radius: 7px; font-size: 0.75rem; display: flex; align-items: center; justify-content: center; color: white; border: 2px solid #0d1424; margin-left: -10px">${de.agent_finished[0]}</div>` : ''}
            </div>
          </div>
          <div>
            <div style="font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.2rem; font-weight: 700">Deadline</div>
            <div style="font-size: 0.9rem; font-weight: 700; color: ${isOverdue ? '#ef4444' : '#fff'}">${formatDateTime(de.due_date).split(',')[0]}</div>
          </div>
          <div style="display: flex; gap: 0.6rem; justify-content: flex-end" onclick="event.stopPropagation()">
            ${de.status !== 'Finished' ? `<button class="btn-primary" style="padding: 0 1.25rem; height: 42px; font-size: 0.85rem; font-weight: 700" onclick="window.openDataEntryFinishModal(${de.id})">Finish</button>` : ''}
            ${de.status === 'Finished' ? `<button class="btn-primary" style="padding: 0 1.25rem; height: 42px; font-size: 0.85rem; font-weight: 700; background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); box-shadow: none;" onclick="window.returnDataEntry(${de.id})"><i data-lucide="rotate-ccw" style="width: 15px"></i> Return</button>` : ''}
            <button class="action-plus-btn" style="background: rgba(255, 255, 255, 0.03); color: var(--text-muted); border: 1px solid var(--glass-border); width: 42px; height: 42px; border-radius: 12px" onclick="window.deleteDataEntry(${de.id})"><i data-lucide="trash-2" style="width: 18px"></i></button>
          </div>
        </article>
      `;
    }).join('');
  }
  lucide.createIcons();
};

const renderBugRows = () => {
  const filtered = getFilteredBugs();

  return filtered.length === 0 ? `<tr><td colspan="6" style="text-align: center; padding: 4rem; color: var(--text-muted)">No matching bugs found.</td></tr>` :
    filtered.map(bug => `
      <tr>
        <td>
          <div style="font-weight: 600; margin-bottom: 0.25rem">${escapeHTML(bug.title)}</div>
          <div style="font-size: 0.85rem; color: var(--text-muted); max-width: 400px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHTML(bug.description)}</div>
        </td>
        <td><div style="font-size: 0.9rem">${escapeHTML(bug.agent_name || 'System')}</div></td>
        <td>
          <span class="severity-badge" style="
            padding: 4px 10px;
            border-radius: 50px;
            font-size: 0.75rem;
            font-weight: 600;
            background: ${
              bug.severity === 'Critical' ? 'rgba(239, 68, 68, 0.1)' :
              bug.severity === 'High' ? 'rgba(245, 158, 11, 0.1)' :
              bug.severity === 'Medium' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)'
            };
            color: ${
              bug.severity === 'Critical' ? '#ef4444' :
              bug.severity === 'High' ? '#f59e11' :
              bug.severity === 'Medium' ? '#3b82f6' : '#10b981'
            };
            border: 1px solid ${
              bug.severity === 'Critical' ? 'rgba(239, 68, 68, 0.2)' :
              bug.severity === 'High' ? 'rgba(245, 158, 11, 0.2)' :
              bug.severity === 'Medium' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)'
            };
          ">${escapeHTML(bug.severity)}</span>
        </td>
        <td>
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem">
            <div style="width: 8px; height: 8px; border-radius: 50%; background: ${bug.status === 'Solved' ? '#10b981' : '#ef4444'}"></div>
            <span style="color: ${bug.status === 'Solved' ? '#10b981' : '#ef4444'}; font-weight: 500">${escapeHTML(bug.status)}</span>
          </div>
        </td>
        <td><div style="font-size: 0.9rem; color: var(--text-muted)">${escapeHTML(bug.date)}</div></td>
        <td>
          <div style="display: flex; gap: 0.5rem; justify-content: flex-end">
            <button class="action-plus-btn" style="background: ${bug.status === 'Solved' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)'}; color: ${bug.status === 'Solved' ? '#10b981' : 'var(--text-main)'}; border: 1px solid var(--glass-border); width: 34px; height: 34px;" title="${bug.status === 'Solved' ? 'Reopen' : 'Mark as Solved'}" onclick="window.toggleBugStatus(${bug.id})">
              <i data-lucide="${bug.status === 'Solved' ? 'rotate-ccw' : 'check-circle'}" style="width: 14px"></i>
            </button>
            <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 34px; height: 34px;" title="Delete" onclick="window.deleteBug(${bug.id})">
              <i data-lucide="trash-2" style="width: 14px"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
};

const updateBugTable = () => {
  const tableBody = document.getElementById('bug-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = renderBugRows();
  lucide.createIcons();
};

const getFilteredReports = (query = '') => {
  const normalizedQuery = query.trim().toLowerCase();
  const statusFilter = window.reportStatusFilter || 'All';

  return reports.filter((report) => {
    const matchesStatus = statusFilter === 'All' || report.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;

    const customer = report.customer || customers.find(c => String(c.id) === String(report.customer_id)) || {};
    const searchable = [
      report.id,
      report.title,
      report.description,
      report.troubleshooting,
      report.written_by,
      report.status,
      report.created_at,
      customer.id,
      customer.name,
      customer.email,
      customer.company,
      customer.phone,
      customer.location,
      customer.telegram,
      customer.chatid,
      customer.webpass,
      ...(customer.anydesks || []),
    ].filter(Boolean).join(' ').toLowerCase();
    return searchable.includes(normalizedQuery);
  });
};

const renderReportRows = (query = '') => {
  const filtered = getFilteredReports(query);

  return filtered.length === 0 ? `<tr><td colspan="7" style="text-align: center; padding: 4rem; color: var(--text-muted)">No reports found.</td></tr>` :
    filtered.map((report) => {
      const customer = report.customer || customers.find(c => String(c.id) === String(report.customer_id)) || {};
      const images = report.images || [];
      const status = report.status || 'Open';

      return `
        <tr>
          <td>
            <div style="font-weight: 600; margin-bottom: 0.35rem">${escapeHTML(report.title)}</div>
            <div class="report-description">${escapeHTML(report.description || '')}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.5rem">${formatDateTime(report.created_at)}</div>
          </td>
          <td>
            <div class="customer-info">
              <div class="customer-avatar">${escapeHTML((customer.name || '?')[0])}</div>
              <div>
                <div style="font-weight: 600">${escapeHTML(customer.name || 'Unknown customer')}</div>
                <div style="font-size: 0.85rem; color: var(--text-muted)">${escapeHTML(customer.company || customer.email || `ID ${report.customer_id}`)}</div>
              </div>
            </div>
          </td>
          <td><div style="font-size: 0.9rem">${escapeHTML(report.written_by)}</div></td>
          <td><div class="report-description">${escapeHTML(report.troubleshooting || '')}</div></td>
          <td>
            <span class="status-pill ${status === 'Solved' ? 'status-pill-solved' : 'status-pill-open'}">
              <span></span>${escapeHTML(status)}
            </span>
          </td>
          <td>
            ${images.length === 0 ? `<span style="color: var(--text-muted); font-size: 0.85rem">No images</span>` : `
              <div class="report-image-strip">
                ${images.slice(0, 4).map(img => `
                  <button class="report-image-btn" onclick="window.openReportImage(${report.id}, ${img.id})" title="${escapeHTML(img.filename || 'Open image')}">
                    <img src="${API_URL}/reports/${report.id}/images/${img.id}" alt="${escapeHTML(img.filename || 'Report image')}">
                  </button>
                `).join('')}
                ${images.length > 4 ? `<span class="report-image-count">+${images.length - 4}</span>` : ''}
              </div>
            `}
          </td>
          <td style="text-align: right">
            <div style="display: flex; justify-content: flex-end; gap: 0.5rem">
              <button class="action-plus-btn" style="background: ${status === 'Solved' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)'}; color: ${status === 'Solved' ? '#10b981' : 'var(--text-main)'}; border: 1px solid var(--glass-border); width: 34px; height: 34px;" title="${status === 'Solved' ? 'Reopen' : 'Mark as Solved'}" onclick="window.toggleReportStatus(${report.id})">
                <i data-lucide="${status === 'Solved' ? 'rotate-ccw' : 'check-circle'}" style="width: 14px"></i>
              </button>
              <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 34px; height: 34px;" title="Delete" onclick="window.deleteReport(${report.id})">
                <i data-lucide="trash-2" style="width: 14px"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
};

const updateReportTable = () => {
  const tableBody = document.getElementById('report-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = renderReportRows(window.reportSearchQuery || '');
  lucide.createIcons();
};

const normalizeUrl = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const linksAccountMatchesQuery = (item, normalizedQuery) => {
  if (!normalizedQuery) return true;

  return [
    item.item_type,
    item.title,
    item.category,
    item.url,
    item.username,
    item.password,
    item.notes,
  ].filter(Boolean).join(' ').toLowerCase().includes(normalizedQuery);
};

const getFilteredLinksAccounts = (query = '', type = window.linksAccountTypeFilter || 'All') => {
  const normalizedQuery = query.trim().toLowerCase();

  return linksAccounts.filter((item) => {
    const matchesType = type === 'All' || item.item_type === type;
    return matchesType && linksAccountMatchesQuery(item, normalizedQuery);
  });
};

const renderLinksAccountCard = (item) => {
  const isAccount = item.item_type === 'Account';
  const url = item.url || '';
  const href = normalizeUrl(url);
  const username = item.username || '';
  const password = item.password || '';
  const notes = item.notes || '';
  const itemId = Number(item.id);

  return `
    <div class="resource-list-item">
      <div class="resource-list-icon ${isAccount ? 'resource-icon-account' : 'resource-icon-link'}">
          <i data-lucide="${isAccount ? 'key-round' : 'link'}"></i>
        </div>
        <div class="resource-list-info">
          <div class="resource-type">${escapeHTML(item.item_type || 'Link')}${item.category ? ` / ${escapeHTML(item.category)}` : ''}</div>
          <h3>${escapeHTML(item.title)}</h3>
          ${notes ? `<p class="resource-list-notes">${escapeHTML(notes)}</p>` : ''}
        </div>
        <div class="resource-list-fields">
        ${url ? `
          <div class="resource-list-field">
            <span>URL</span>
            <div>
              <a href="${escapeHTML(href)}" target="_blank" rel="noreferrer">${escapeHTML(url)}</a>
              <button class="copy-btn" title="Copy URL" onclick="window.copyLinksAccountField(${itemId}, 'url', this)">
                <i data-lucide="copy"></i>
              </button>
            </div>
          </div>
        ` : ''}
        ${username ? `
          <div class="resource-list-field">
            <span>Username</span>
            <div>
              <strong>${escapeHTML(username)}</strong>
              <button class="copy-btn" title="Copy username" onclick="window.copyLinksAccountField(${itemId}, 'username', this)">
                <i data-lucide="copy"></i>
              </button>
            </div>
          </div>
        ` : ''}
        ${password ? `
          <div class="resource-list-field">
            <span>Password</span>
            <div>
              <strong>********</strong>
              <button class="copy-btn" title="Copy password" onclick="window.copyLinksAccountField(${itemId}, 'password', this)">
                <i data-lucide="copy"></i>
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="resource-list-actions">
        ${href ? `
          <button class="query-icon-btn" title="Open link" onclick="window.openResourceLink(${itemId})">
            <i data-lucide="external-link"></i>
          </button>
        ` : ''}
        <button class="query-icon-btn" title="Copy all" onclick="window.copyLinksAccountInfo(${itemId}, this)">
          <i data-lucide="clipboard-list"></i>
        </button>
        <button class="query-icon-btn" title="Edit" onclick="window.openLinksAccountModal(${itemId})">
          <i data-lucide="edit-3"></i>
        </button>
        <button class="query-icon-btn danger" title="Delete" onclick="window.deleteLinksAccount(${itemId})">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>
  `;
};

const renderLinksAccountSection = ({ title, subtitle, icon, items, emptyText, itemType }) => `
  <section class="resource-section">
    <div class="resource-section-header">
      <div>
        <h2><i data-lucide="${icon}"></i>${title}</h2>
        <p>${subtitle}</p>
      </div>
      <div class="resource-section-actions">
        <span class="resource-section-count">${items.length}</span>
        <button class="resource-section-add-btn" onclick="window.openLinksAccountModal('', '${itemType}')">
          <i data-lucide="plus"></i> Add ${itemType}
        </button>
      </div>
    </div>
    ${items.length === 0 ? `
      <div class="resource-section-empty">${emptyText}</div>
    ` : `
      <div class="resource-list">
        ${items.map(renderLinksAccountCard).join('')}
      </div>
    `}
  </section>
`;

const renderLinksAccountGrid = (query = '') => {
  const typeFilter = window.linksAccountTypeFilter || 'All';

  if (typeFilter === 'All') {
    const links = getFilteredLinksAccounts(query, 'Link');
    const accounts = getFilteredLinksAccounts(query, 'Account');

    return `
      ${renderLinksAccountSection({
        title: 'Links',
        subtitle: 'Installers, downloads, dashboards, portals, and useful URLs.',
        icon: 'link',
        items: links,
        emptyText: 'No matching links.',
        itemType: 'Link',
      })}
      ${renderLinksAccountSection({
        title: 'Accounts',
        subtitle: 'Gmail, server, dashboard, and support logins.',
        icon: 'key-round',
        items: accounts,
        emptyText: 'No matching accounts.',
        itemType: 'Account',
      })}
    `;
  }

  const filtered = getFilteredLinksAccounts(query, typeFilter);
  return renderLinksAccountSection({
    title: typeFilter === 'Link' ? 'Links' : 'Accounts',
    subtitle: typeFilter === 'Link'
      ? 'Installers, downloads, dashboards, portals, and useful URLs.'
      : 'Gmail, server, dashboard, and support logins.',
    icon: typeFilter === 'Link' ? 'link' : 'key-round',
    items: filtered,
    emptyText: typeFilter === 'Link' ? 'No links found.' : 'No accounts found.',
    itemType: typeFilter === 'Link' ? 'Link' : 'Account',
  });
};

const updateLinksAccountGrid = () => {
  const grid = document.getElementById('links-account-grid');
  if (!grid) return;

  grid.innerHTML = renderLinksAccountGrid(window.linksAccountSearchQuery || '');
  lucide.createIcons();
};

const renderLinksAccountTabs = () => {
  const activeTab = window.linksAccountTypeFilter || 'All';
  const tabs = [
    { value: 'All', label: 'All', icon: 'layout-grid', count: linksAccounts.length },
    { value: 'Link', label: 'Links', icon: 'link', count: linksAccounts.filter(item => item.item_type === 'Link').length },
    { value: 'Account', label: 'Accounts', icon: 'key-round', count: linksAccounts.filter(item => item.item_type === 'Account').length },
  ];

  return `
    <div class="resource-tabs" role="tablist" aria-label="Links and accounts sections">
      ${tabs.map(tab => `
        <button
          type="button"
          class="resource-tab ${activeTab === tab.value ? 'active' : ''}"
          role="tab"
          data-tab-value="${tab.value}"
          aria-selected="${activeTab === tab.value}"
          onclick="window.setLinksAccountTab('${tab.value}')"
        >
          <i data-lucide="${tab.icon}"></i>
          <span>${tab.label}</span>
          <strong>${tab.count}</strong>
        </button>
      `).join('')}
    </div>
  `;
};

const renderQueryCard = (query) => {
  const id = escapeHTML(String(query.id));
  const sql = query.sql || '';
  const lineCount = sql.split('\n').length;

  return `
    <article class="query-card">
      <div class="query-card-top">
        <div>
          <h2>${escapeHTML(query.title)}</h2>
          <p>${escapeHTML(query.description || 'No description')}</p>
        </div>
        <span class="query-lines">${lineCount} line${lineCount === 1 ? '' : 's'}</span>
      </div>
      <pre class="query-code"><code>${escapeHTML(sql)}</code></pre>
      <div class="query-actions">
        <button class="query-icon-btn" title="Copy" onclick="window.copyQuerySnippet('${id}', this)">
          <i data-lucide="copy"></i>
        </button>
        <button class="query-icon-btn" title="Edit" onclick="window.openQueryModal('${id}')">
          <i data-lucide="edit-3"></i>
        </button>
      </div>
    </article>
  `;
};

const getFilteredQuerySnippets = (query = '') => {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return querySnippets;

  return querySnippets.filter((snippet) => (
    [snippet.title, snippet.description, snippet.sql]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery)
  ));
};

const renderQueryGrid = (query = '') => {
  const filtered = getFilteredQuerySnippets(query);

  return filtered.length === 0 ? `
    <div class="query-empty">
      <i data-lucide="database"></i>
      <span>No queries found.</span>
    </div>
  ` : filtered.map(renderQueryCard).join('');
};

const updateQueryGrid = () => {
  const queryGrid = document.getElementById('query-grid');
  if (!queryGrid) return;

  queryGrid.innerHTML = renderQueryGrid(window.querySearchQuery || '');
  lucide.createIcons();
};

const renderTutorialGrid = () => {
  const query = (window.tutorialSearchQuery || '').toLowerCase();
  const typeFilter = window.tutorialTypeFilter || 'All';
  const filtered = tutorials.filter(tut => {
    const matchesSearch = !query || 
      tut.title.toLowerCase().includes(query) || 
      (tut.description || '').toLowerCase().includes(query);
    
    const matchesType = typeFilter === 'All' || tut.tutorial_type === typeFilter;
    
    return matchesSearch && matchesType;
  });

  return filtered.length === 0 ? `
    <div style="grid-column: 1/-1; text-align: center; padding: 4rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
      <i data-lucide="book-open" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
      <p style="color: var(--text-muted)">No tutorials found. Add one to get started!</p>
    </div>
  ` : filtered.map(tut => `
    <article class="query-card">
      <div class="query-card-top" style="min-height: auto; margin-bottom: 1.5rem">
        <div style="display: flex; gap: 1rem; align-items: flex-start">
          <div style="width: 42px; height: 42px; background: ${tut.tutorial_type === 'pdf' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)'}; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; border: 1px solid ${tut.tutorial_type === 'pdf' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.2)'}">
            <i data-lucide="${tut.tutorial_type === 'pdf' ? 'file-text' : 'play-circle'}" style="width: 20px; color: ${tut.tutorial_type === 'pdf' ? '#ef4444' : '#3b82f6'}"></i>
          </div>
          <div>
            <h2 style="margin-bottom: 0.25rem">${escapeHTML(tut.title)}</h2>
            <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.4">${escapeHTML(tut.description || 'No description')}</p>
          </div>
        </div>
      </div>
      
      <div style="display: flex; gap: 0.75rem; margin-top: auto">
        ${tut.tutorial_type === 'pdf' ? `
          <div style="display: flex; gap: 0.5rem; flex: 1">
            <button class="btn-primary" style="flex: 1; font-size: 0.85rem; padding: 0.6rem" onclick="window.openPdf(${tut.id})">
              <i data-lucide="eye"></i> View
            </button>
            <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.6rem; width: 42px; justify-content: center" title="Download PDF" onclick="window.openPdf(${tut.id}, true)">
              <i data-lucide="download" style="width: 16px"></i>
            </button>
          </div>
        ` : `
          <div style="display: flex; gap: 0.5rem; flex: 1">
            <a href="${tut.video_url}" target="_blank" class="btn-primary" style="flex: 1; font-size: 0.85rem; padding: 0.6rem; text-decoration: none; justify-content: center">
              <i data-lucide="external-link"></i> Watch
            </a>
            <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.6rem; width: 42px; justify-content: center" title="Copy Link" onclick="window.copyToClipboard('${escapeHTML(tut.video_url)}', this)">
              <i data-lucide="copy" style="width: 16px"></i>
            </button>
          </div>
        `}
        <div style="display: flex; gap: 0.5rem">
          <button class="action-plus-btn" style="background: rgba(255, 255, 255, 0.05); color: var(--text-main); border: 1px solid var(--glass-border); width: 38px; height: 38px; flex-shrink: 0; box-shadow: none" title="Edit" onclick="window.openTutorialModal(${tut.id})">
            <i data-lucide="edit-3" style="width: 14px"></i>
          </button>
          <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 38px; height: 38px; flex-shrink: 0; box-shadow: none" title="Delete" onclick="window.deleteTutorial(${tut.id})">
            <i data-lucide="trash-2" style="width: 14px"></i>
          </button>
        </div>
      </div>
    </article>
  `).join('');
};

const updateTutorialGrid = () => {
  const grid = document.getElementById('tutorial-grid');
  if (!grid) return;
  grid.innerHTML = renderTutorialGrid();
  lucide.createIcons();
};

// Views
const views = {
  chat: () => `
    <header>
      <div style="display: flex; align-items: center; gap: 1.5rem">
        <h1 style="font-size: 2rem; font-weight: 800; background: linear-gradient(135deg, #fff 0%, var(--primary) 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent">Communication Hub</h1>
        <div style="background: rgba(16, 185, 129, 0.1); color: var(--primary); padding: 0.35rem 0.75rem; border-radius: 99px; font-size: 0.8rem; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.2)">
          Real-time Connection
        </div>
      </div>
    </header>
    <div style="display: grid; grid-template-columns: 280px 1fr; gap: 1.5rem; height: calc(100vh - 250px)">
      <!-- Sidebar with User List -->
      <div class="section-card" style="display: flex; flex-direction: column; padding: 1.5rem">
        <h3 style="margin-bottom: 1.5rem; font-size: 1.1rem; display: flex; align-items: center; gap: 0.75rem">
          <i data-lucide="users" style="width: 20px"></i> Agents
        </h3>
        <div id="chat-user-list" style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 0.5rem">
          <div class="chat-user-item active" data-user-id="null">
            <div class="user-avatar" style="background: var(--primary)">T</div>
            <div style="flex: 1">
              <div style="font-weight: 700; font-size: 0.9rem">Team Global Chat</div>
              <div style="font-size: 0.75rem; color: #10b981">Everyone</div>
            </div>
          </div>
          <!-- Users will be injected here -->
        </div>
      </div>

      <!-- Chat Area -->
      <div class="section-card" style="display: flex; flex-direction: column; padding: 0; overflow: hidden">
        <div class="chat-header" style="background: rgba(255, 255, 255, 0.02)">
          <div style="display: flex; align-items: center; gap: 0.75rem">
            <div class="chat-header-icon" id="active-chat-icon"><i data-lucide="message-square"></i></div>
            <div>
              <div style="font-weight: 700; font-size: 0.9rem" id="active-chat-name">Team Global Chat</div>
              <div style="font-size: 0.7rem; color: #10b981; display: flex; align-items: center; gap: 0.25rem">
                <span style="width: 6px; height: 6px; background: #10b981; border-radius: 50%"></span> Active Session
              </div>
            </div>
          </div>
        </div>
        <div id="full-chat-messages" class="chat-messages" style="flex: 1; padding: 2rem">
          <!-- Full messages list -->
        </div>
        <div style="padding: 1.5rem 2rem; background: rgba(255, 255, 255, 0.02); border-top: 1px solid var(--glass-border)">
          <form id="full-chat-form" style="display: flex; gap: 1rem">
            <input type="text" id="full-chat-input" placeholder="Type your message..." style="flex: 1; height: 52px; background: rgba(255, 255, 255, 0.03); border: 1px solid var(--glass-border); border-radius: 14px; padding: 0 1.5rem; color: #fff; font-size: 1rem" autocomplete="off">
            <button type="submit" class="btn-primary" style="height: 52px; padding: 0 2rem; border-radius: 14px">
              <i data-lucide="send"></i>
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  dashboard: () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const thisMonth = today.substring(0, 7);

    const todayAdded = customers.filter(c => c.date === today).length;
    const monthAdded = customers.filter(c => c.date && c.date.startsWith(thisMonth)).length;

    return `
    <div class="animate-fade-in">
      <div style="margin-bottom: 3rem">
        <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Welcome back, ${currentUser ? currentUser.full_name.split(' ')[0] : 'Agent'}!</h1>
        <p style="color: var(--text-muted)">Here's what's happening with your customers today.</p>
      </div>
      
      <div class="stats-grid" style="margin-bottom: 2.5rem">
        <div class="stat-card">
          <div class="stat-label">Total Customers</div>
          <div class="stat-value">${customers.length}</div>
          <div class="stat-trend trend-up">
            <i data-lucide="users"></i> Lifetime growth
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Added Today</div>
          <div class="stat-value">${todayAdded}</div>
          <div class="stat-trend ${todayAdded > 0 ? 'trend-up' : ''}">
            <i data-lucide="calendar"></i> Since midnight
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Added This Month</div>
          <div class="stat-value">${monthAdded}</div>
          <div class="stat-trend trend-up">
            <i data-lucide="trending-up"></i> ${thisMonth}
          </div>
        </div>
      </div>

      <div class="section-card animate-fade-in">
        <div class="section-header">
          <div>
            <h2 style="margin-bottom: 0.25rem">Recent Customer Additions</h2>
            <p style="color: var(--text-muted); font-size: 0.875rem">Displaying the last 10 entries in your database</p>
          </div>
          <div style="display: flex; gap: 0.75rem">
            <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border);" onclick="window.switchView('customers')">View All</button>
            <button class="btn-primary" id="add-customer-btn">
              <i data-lucide="plus"></i> New Customer
            </button>
          </div>
        </div>
        <div class="table-scroll-wrapper">
          <table>
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Email Address</th>
                <th>Company / Business</th>
                <th>Primary Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${customers.slice(0, 10).map(cust => `
                <tr>
                  <td>
                    <div class="customer-info">
                      <div class="customer-avatar">${cust.name ? cust.name[0] : '?'}</div>
                      <div style="font-weight: 600">${cust.name}</div>
                    </div>
                  </td>
                  <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem">
                      <div style="font-size: 0.85rem">${cust.email}</div>
                      <button class="copy-btn" onclick="window.copyToClipboard('${cust.email}', this)">
                        <i data-lucide="copy" style="width: 14px"></i>
                      </button>
                    </div>
                  </td>
                  <td><div style="font-weight: 500">${cust.company || '-'}</div></td>
                  <td><div style="font-size: 0.9rem; color: var(--text-muted)">${cust.location || '-'}</div></td>
                  <td>
                    <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.4rem 0.8rem; font-size: 0.75rem" onclick="window.switchView('customers')">
                      Manage
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  },
  customers: () => {
    const query = window.customerSearchQuery || '';

    return `
    <div class="animate-fade-in">
      <div class="section-header">
        <h1>Customers</h1>
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
          <div style="position: relative; flex: 1; min-width: 180px;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="customer-search" placeholder="Search customers..." value="${query}" style="padding-left: 40px; width: 100%;">
          </div>
          <button class="btn-primary" id="add-customer-btn">
            <i data-lucide="plus"></i> Add Customer
          </button>
        </div>
      </div>
      
      <div class="section-card">
        <div class="table-scroll-wrapper">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Company</th>
                <th>Location</th>
                <th>Phone</th>
                <th style="text-align: right; padding-right: 2rem">Actions</th>
              </tr>
            </thead>
            <tbody id="customer-table-body">${renderCustomerRows(query)}</tbody>
          </table>
        </div>
        <div id="customer-pagination">${renderCustomerPagination()}</div>
      </div>
    </div>
  `;
  },
  bugs: () => {
    const statusFilter = window.bugStatusFilter || 'All';
    const severityFilter = window.bugSeverityFilter || 'All';

    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Bug Tracking</h1>
          <p style="color: var(--text-muted)">Monitor and resolve system issues and technical glitches.</p>
        </div>
        <button class="btn-primary" onclick="window.openBugModal()">
          <i data-lucide="bug"></i> Report New Bug
        </button>
      </div>

      <div class="section-card" style="margin-bottom: 2rem; padding: 1.5rem">
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap">
          <div style="position: relative; flex: 1; min-width: 250px;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="bug-search" placeholder="Search bugs by title or description..." value="${escapeHTML(window.bugSearchQuery)}" style="padding-left: 40px; width: 100%;">
          </div>
          
          ${renderCustomSelect('bug-status-filter', statusFilter, [
            { value: 'All', label: 'All Statuses' },
            { value: 'Open', label: 'Open' },
            { value: 'Solved', label: 'Solved' },
          ], 'Status')}

          ${renderCustomSelect('bug-severity-filter', severityFilter, [
            { value: 'All', label: 'All Severities' },
            { value: 'Critical', label: 'Critical' },
            { value: 'High', label: 'High' },
            { value: 'Medium', label: 'Medium' },
            { value: 'Low', label: 'Low' },
          ], 'Severity')}
        </div>
      </div>

      <div class="section-card">
        <div class="table-scroll-wrapper">
          <table>
            <thead>
              <tr>
                <th>Bug Details</th>
                <th>Agent</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Date Logged</th>
                <th style="text-align: right">Actions</th>
              </tr>
            </thead>
            <tbody id="bug-table-body">${renderBugRows()}</tbody>
          </table>
        </div>
      </div>
    </div>
    `;
  },
  reports: () => {
    const query = window.reportSearchQuery || '';
    const statusFilter = window.reportStatusFilter || 'All';
    const customerCount = new Set(reports.map(report => report.customer_id)).size;
    const openReports = reports.filter(report => (report.status || 'Open') === 'Open').length;
    const solvedReports = reports.filter(report => report.status === 'Solved').length;

    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; gap: 1rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Reports</h1>
          <p style="color: var(--text-muted)">Customer support notes, troubleshooting history, and attached evidence.</p>
        </div>
        <button class="btn-primary" onclick="window.openReportModal()">
          <i data-lucide="file-plus-2"></i> New Report
        </button>
      </div>

      <div class="stats-grid report-stats" style="margin-bottom: 2.5rem; grid-template-columns: repeat(4, 1fr)">
        <div class="stat-card">
          <div class="stat-label">Total Reports</div>
          <div class="stat-value">${reports.length}</div>
          <div class="stat-trend trend-up"><i data-lucide="files"></i> Logged records</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Open Reports</div>
          <div class="stat-value">${openReports}</div>
          <div class="stat-trend trend-down"><i data-lucide="circle-alert"></i> Needs follow-up</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Solved Reports</div>
          <div class="stat-value">${solvedReports}</div>
          <div class="stat-trend trend-up"><i data-lucide="check-circle"></i> Completed</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Customers Covered</div>
          <div class="stat-value">${customerCount}</div>
          <div class="stat-trend trend-up"><i data-lucide="users"></i> Linked customers</div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header report-table-header">
          <div>
            <h2 style="margin-bottom: 0.25rem">Customer Reports</h2>
            <p style="color: var(--text-muted); font-size: 0.875rem">Search reports by title, notes, troubleshooting, writer, or customer details.</p>
          </div>
          <div class="table-tools">
            <div style="position: relative; flex: 1; min-width: 0;">
              <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted); pointer-events: none;"></i>
              <input type="text" id="report-search" placeholder="Search reports or customers..." value="${escapeHTML(query)}" style="padding-left: 40px; width: 100%;">
            </div>
            ${renderCustomSelect('report-status-filter', statusFilter, [
              { value: 'All', label: 'All Statuses' },
              { value: 'Open', label: 'Open' },
              { value: 'Solved', label: 'Solved' },
            ], 'Status')}
          </div>
        </div>

        <div class="table-scroll-wrapper">
          <table>
            <thead>
              <tr>
                <th>Report</th>
                <th>Customer</th>
                <th>Written By</th>
                <th>Troubleshooting</th>
                <th>Status</th>
                <th>Images</th>
                <th style="text-align: right">Actions</th>
              </tr>
            </thead>
            <tbody id="report-table-body">${renderReportRows(query)}</tbody>
          </table>
        </div>
      </div>
    </div>
    `;
  },
  queries: () => {
    const query = window.querySearchQuery || '';

    return `
    <div class="animate-fade-in">
      <div class="queries-hero">
        <div>
          <h1>Queries</h1>
          <p>${querySnippets.length} saved SQL snippet${querySnippets.length === 1 ? '' : 's'}${queriesApiAvailable ? '' : ' - local fallback active'}</p>
        </div>
        <div class="queries-toolbar">
          <div class="query-search">
            <i data-lucide="search"></i>
            <input type="text" id="query-search" placeholder="Search queries..." value="${escapeHTML(query)}">
          </div>
          <button class="btn-primary" onclick="window.openQueryModal()">
            <i data-lucide="plus"></i> Add Query
          </button>
        </div>
      </div>

      <div class="query-grid" id="query-grid">${renderQueryGrid(query)}</div>
    </div>
    `;
  },
  "links-accounts": () => {
    const query = window.linksAccountSearchQuery || '';

    return `
    <div class="animate-fade-in">
      <div class="queries-hero resource-hero">
        <div class="resource-title-block">
          <h1>Links & Accounts</h1>
          <p>${linksAccounts.length} saved item${linksAccounts.length === 1 ? '' : 's'} for installers, portals, and credentials</p>
        </div>
        ${renderLinksAccountTabs()}
        <div class="query-search resource-header-search">
          <i data-lucide="search"></i>
          <input type="text" id="links-account-search" placeholder="Search links, accounts..." value="${escapeHTML(query)}">
        </div>
      </div>

      <div class="resource-results" id="links-account-grid">${renderLinksAccountGrid(query)}</div>
    </div>
    `;
  },
  tutorials: () => {
    const query = (window.tutorialSearchQuery || '').toLowerCase();
    const typeFilter = window.tutorialTypeFilter || 'All';

    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Tutorials</h1>
          <p style="color: var(--text-muted)">Master the platform with these PDF guides and video walkthroughs.</p>
        </div>
        <button class="btn-primary" onclick="window.openTutorialModal()">
          <i data-lucide="plus"></i> Add Tutorial
        </button>
      </div>

      <div class="section-card" style="margin-bottom: 2rem; padding: 1.5rem">
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap">
          <div style="position: relative; flex: 1; min-width: 250px;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="tutorial-search" placeholder="Search tutorials..." value="${escapeHTML(window.tutorialSearchQuery || '')}" style="padding-left: 40px; width: 100%;">
          </div>

          ${renderCustomSelect('tutorial-type-filter', typeFilter, [
            { value: 'All', label: 'All Types' },
            { value: 'pdf', label: 'PDF Guides' },
            { value: 'video', label: 'Video Tutorials' },
          ], 'Type')}
        </div>
      </div>

      <div class="query-grid" id="tutorial-grid">
        ${renderTutorialGrid()}
      </div>
    </div>
    `;
  },
  "data-entry": () => {
    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2.5rem; flex-wrap: wrap; gap: 1rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem; letter-spacing: -0.02em">Data Entry Queue</h1>
          <p style="color: var(--text-muted); font-size: 0.95rem">Efficiently manage and track customer data processing tasks.</p>
        </div>
        <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap">
          <div style="position: relative">
            <i data-lucide="search" style="position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="de-main-search" placeholder="Search tasks..." value="${escapeHTML(window.dataEntrySearchQuery)}" oninput="window.handleDataEntryMainSearch(event)" style="padding-left: 2.75rem; width: min(300px, 100%); height: 42px; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px; color: #fff; font-size: 0.9rem">
          </div>
          <button class="btn-primary" onclick="window.openDataEntryAddModal()" style="padding: 0 1.5rem; height: 42px">
            <i data-lucide="plus-circle"></i> New Assignment
          </button>
        </div>
      </div>

      <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap">
        <button class="de-category-btn ${window.dataEntryFilter === 'all' ? 'active' : ''}" data-category="all" onclick="window.setDataEntryFilter('all')">All Tasks</button>
        <button class="de-category-btn ${window.dataEntryFilter === 'returned' ? 'active' : ''}" data-category="returned" onclick="window.setDataEntryFilter('returned')">Returned</button>
        <button class="de-category-btn ${window.dataEntryFilter === 'overdue' ? 'active' : ''}" data-category="overdue" onclick="window.setDataEntryFilter('overdue')">Overdue</button>
        <button class="de-category-btn ${window.dataEntryFilter === 'finished' ? 'active' : ''}" data-category="finished" onclick="window.setDataEntryFilter('finished')">Finished</button>
      </div>

      <div id="de-stats-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; margin-bottom: 2.5rem">
        <div class="de-stat-card">
          <div class="de-stat-icon" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6">
            <i data-lucide="layers"></i>
          </div>
          <div>
            <div class="de-stat-label">Total Tasks</div>
            <div class="de-stat-value">${dataEntries.length}</div>
          </div>
        </div>
        <div class="de-stat-card">
          <div class="de-stat-icon" style="background: rgba(16, 185, 129, 0.1); color: #10b981">
            <i data-lucide="check-circle-2"></i>
          </div>
          <div>
            <div class="de-stat-label">Completed</div>
            <div class="de-stat-value">${dataEntries.filter(de => de.status === 'Finished').length}</div>
          </div>
        </div>
        <div class="de-stat-card">
          <div class="de-stat-icon" style="background: rgba(6, 182, 212, 0.1); color: var(--secondary)">
            <i data-lucide="clock-3"></i>
          </div>
          <div>
            <div class="de-stat-label">Pending</div>
            <div class="de-stat-value">${dataEntries.filter(de => de.status === 'Pending').length}</div>
          </div>
        </div>
        <div class="de-stat-card">
          <div class="de-stat-icon" style="background: rgba(239, 68, 68, 0.1); color: #ef4444">
            <i data-lucide="alert-circle"></i>
          </div>
          <div>
            <div class="de-stat-label">Overdue</div>
            <div class="de-stat-value">${dataEntries.filter(de => de.status !== 'Finished' && new Date(de.due_date) < new Date()).length}</div>
          </div>
        </div>
      </div>

      <div id="de-list-container" style="display: flex; flex-direction: column; gap: 0.75rem">
        ${(() => {
          const filtered = dataEntries.filter(de => {
            const matchesSearch = de.customer_name.toLowerCase().includes(window.dataEntrySearchQuery.toLowerCase());
            const isOverdue = de.status !== 'Finished' && new Date(de.due_date) < new Date();
            
            if (window.dataEntryFilter === 'returned') return matchesSearch && de.status === 'Returned';
            if (window.dataEntryFilter === 'overdue') return matchesSearch && isOverdue;
            if (window.dataEntryFilter === 'finished') return matchesSearch && de.status === 'Finished';
            return matchesSearch;
          }).sort((a, b) => {
            const getPriority = (de) => {
              if (de.status === 'Returned') return 0;
              if (de.status !== 'Finished' && new Date(de.due_date) < new Date()) return 1;
              if (de.status === 'Pending') return 2;
              return 3;
            };
            return getPriority(a) - getPriority(b);
          });

          if (filtered.length === 0) {
            return `
              <div style="text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 30px; border: 1px dashed var(--glass-border)">
                <i data-lucide="search" style="width: 50px; height: 50px; color: var(--text-muted); margin-bottom: 1.5rem"></i>
                <p style="color: var(--text-muted); font-size: 1.1rem">No tasks found matching your criteria.</p>
              </div>
            `;
          }

          return filtered.map(de => {
            const isOverdue = de.status !== 'Finished' && new Date(de.due_date) < new Date();
            const statusColor = de.status === 'Finished' ? '#10b981' : de.status === 'Returned' ? '#ef4444' : '#3b82f6';
            const cust = customers.find(c => c.name === de.customer_name);
            
            return `
              <article class="section-card" onclick="window.openDataEntryDetailsModal(${de.id})" style="padding: 1.25rem 1.75rem; display: grid; grid-template-columns: 2fr 1.5fr 1fr 1fr auto; align-items: center; gap: 2rem; position: relative; cursor: pointer; transition: all 0.2s ease">
              <!-- Left: Customer Info -->
              <div style="display: flex; align-items: center; gap: 1.25rem; min-width: 0">
                <div style="width: 48px; height: 48px; background: ${statusColor}15; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; position: relative">
                  <i data-lucide="user" style="width: 24px; color: ${statusColor}"></i>
                  <span style="position: absolute; bottom: -2px; right: -2px; width: 12px; height: 12px; border-radius: 50%; background: ${statusColor}; border: 3px solid #0d1424; box-shadow: 0 0 10px ${statusColor}50"></span>
                </div>
                <div style="min-width: 0">
                  <div style="font-weight: 700; color: #fff; font-size: 1.1rem; margin-bottom: 0.15rem">${escapeHTML(de.customer_name)}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 0.5rem">
                    <span style="color: var(--secondary); font-weight: 600">${escapeHTML(cust?.company || 'No Company')}</span>
                    ${de.contact_number ? `<span style="color: var(--text-muted); opacity: 0.5">|</span> <span style="color: var(--text-main)">${escapeHTML(de.contact_number)}</span>` : ''}
                  </div>
                </div>
              </div>

              <!-- Mid Left: Contact Details (Secondary) -->
              <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; flex-direction: column; gap: 0.2rem">
                <div style="display: flex; align-items: center; gap: 0.4rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">
                  <i data-lucide="mail" style="width: 12px"></i> ${escapeHTML(cust?.email || '-')}
                </div>
                <div style="display: flex; align-items: center; gap: 0.4rem">
                  <i data-lucide="phone" style="width: 12px"></i> ${escapeHTML(cust?.phone || '-')}
                </div>
              </div>

              <!-- Agents -->
              <div style="display: flex; align-items: center; gap: 0.75rem">
                <div style="display: flex">
                  <div title="Assigned: ${de.agent_assigned}" style="width: 28px; height: 28px; background: var(--secondary); border-radius: 7px; font-size: 0.75rem; display: flex; align-items: center; justify-content: center; color: white; border: 2px solid #0d1424">${de.agent_assigned ? de.agent_assigned[0] : '?'}</div>
                  ${de.agent_finished ? `
                    <div title="Finished: ${de.agent_finished}" style="width: 28px; height: 28px; background: #10b981; border-radius: 7px; font-size: 0.75rem; display: flex; align-items: center; justify-content: center; color: white; border: 2px solid #0d1424; margin-left: -10px">${de.agent_finished[0]}</div>
                  ` : ''}
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600; letter-spacing: 0.05em">Agents</div>
              </div>

              <!-- Deadline -->
              <div>
                <div style="font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.2rem; font-weight: 700">Deadline</div>
                <div style="font-size: 0.9rem; font-weight: 700; color: ${isOverdue ? '#ef4444' : '#fff'}">
                  ${formatDateTime(de.due_date).split(',')[0]}
                </div>
              </div>

              <!-- Actions -->
              <div style="display: flex; gap: 0.6rem; justify-content: flex-end" onclick="event.stopPropagation()">
                ${de.status !== 'Finished' ? `
                  <button class="btn-primary" style="padding: 0 1.25rem; height: 42px; font-size: 0.85rem; font-weight: 700" onclick="window.openDataEntryFinishModal(${de.id})">Finish Task</button>
                ` : ''}
                ${de.status === 'Finished' ? `
                  <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 42px; height: 42px; border-radius: 12px" title="Return to Team" onclick="window.returnDataEntry(${de.id})">
                    <i data-lucide="rotate-ccw" style="width: 20px"></i>
                  </button>
                ` : ''}
                <button class="action-plus-btn" style="background: rgba(255, 255, 255, 0.03); color: var(--text-muted); border: 1px solid var(--glass-border); width: 42px; height: 42px; border-radius: 12px" title="Delete" onclick="window.deleteDataEntry(${de.id})">
                  <i data-lucide="trash-2" style="width: 18px"></i>
                </button>
              </div>
            </article>
          `;
        }).join('');
      })()}
      </div>
    </div>
    `;
  },
  'resource-codes': () => {
    const query = (window.resourceCodeSearchQuery || '').toLowerCase();
    const tab = window.resourceCodeTab || 'Default';

    const filtered = resourceCodes.filter(rc => {
      const matchesTab = rc.tab_category === tab;
      const matchesSearch = !query ||
        rc.title.toLowerCase().includes(query) ||
        (rc.description || '').toLowerCase().includes(query) ||
        rc.code_content.toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });

    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Resource Codes</h1>
          <p style="color: var(--text-muted)">Manage and share code snippets, configurations, and scripts.</p>
        </div>
        <button class="btn-primary" onclick="window.openResourceCodeModal()">
          <i data-lucide="plus"></i> Add Resource Code
        </button>
      </div>

      <div class="rc-tabs" style="display: flex; gap: 0.5rem; margin-bottom: 1.5rem; background: var(--card-bg); padding: 0.5rem; border-radius: 16px; border: 1px solid var(--glass-border);">
        <button class="rc-tab-btn ${tab === 'Default' ? 'active' : ''}" onclick="window.setResourceCodeTab('Default')">Default</button>
        <button class="rc-tab-btn ${tab === 'Custom' ? 'active' : ''}" onclick="window.setResourceCodeTab('Custom')">Custom</button>
        <button class="rc-tab-btn ${tab === 'Customer Custom' ? 'active' : ''}" onclick="window.setResourceCodeTab('Customer Custom')">Customer Custom</button>
      </div>

      <div class="section-card" style="margin-bottom: 2rem; padding: 1.5rem">
        <div style="position: relative; width: 100%;">
          <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
          <input type="text" id="rc-search" placeholder="Search codes in ${tab}..." value="${escapeHTML(window.resourceCodeSearchQuery || '')}" style="padding-left: 40px; width: 100%;">
        </div>
      </div>

      <div class="rc-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1rem;">
        ${filtered.length === 0 ? `
          <div style="grid-column: 1 / -1; text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
            <i data-lucide="code" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
            <p style="color: var(--text-muted)">No codes found in this tab. Add one!</p>
          </div>
        ` : filtered.map(rc => `
          <div class="rc-card" style="background: var(--card-bg); border: 1px solid var(--glass-border); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;">
            <div style="padding: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <h3 style="font-size: 1.1rem; font-weight: 600; color: #fff; margin-bottom: 0.25rem;">${escapeHTML(rc.title)}</h3>
                ${rc.description ? `<p style="color: var(--text-muted); font-size: 0.85rem;">${escapeHTML(rc.description)}</p>` : ''}
              </div>
              <div style="display: flex; gap: 0.25rem; align-items: center">
                <button class="query-icon-btn" title="Edit" onclick="window.openResourceCodeModal(${rc.id})"><i data-lucide="edit-3" style="width:16px;"></i></button>
                <button class="query-icon-btn danger" title="Delete" onclick="window.deleteResourceCode(${rc.id})"><i data-lucide="trash-2" style="width:16px;"></i></button>
              </div>
            </div>
            <div style="background: rgba(0,0,0,0.3); padding: 1.25rem; flex: 1; position: relative;">
              <pre style="font-family: monospace; font-size: 0.8rem; color: #a5b4fc; white-space: pre-wrap; overflow-wrap: break-word; max-height: 200px; overflow-y: auto;">${escapeHTML(rc.code_content)}</pre>
              <button class="btn-primary" style="position: absolute; top: 0.75rem; right: 0.75rem; padding: 0.4rem 0.75rem; font-size: 0.75rem; background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.3); box-shadow: none;" onclick="window.copyResourceCode(${rc.id}, this)">
                <i data-lucide="copy" style="width:14px;"></i> Copy
              </button>
            </div>
            <div style="padding: 0.75rem 1.25rem; border-top: 1px solid rgba(255,255,255,0.05); font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
              <span>${formatDateTime(rc.created_at)}</span>
              <span style="color: #818cf8;">${rc.tab_category}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    `;
  },
  instructions: () => {
    const query = (window.instructionSearchQuery || '').toLowerCase();
    const categoryFilter = window.instructionCategoryFilter || 'All';

    const categories = [...new Set(instructions.map(i => i.category).filter(Boolean))];

    const filtered = instructions.filter(inst => {
      const matchesCategory = categoryFilter === 'All' || inst.category === categoryFilter;
      const matchesSearch = !query ||
        inst.title.toLowerCase().includes(query) ||
        inst.content.toLowerCase().includes(query) ||
        (inst.category || '').toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Instructions</h1>
          <p style="color: var(--text-muted)">Step-by-step guides for common tasks and procedures.</p>
        </div>
        <button class="btn-primary" onclick="window.openInstructionModal()">
          <i data-lucide="plus"></i> Add Instruction
        </button>
      </div>

      <div class="section-card" style="margin-bottom: 2rem; padding: 1.5rem">
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap">
          <div style="position: relative; flex: 1; min-width: 250px;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="instruction-search" placeholder="Search instructions..." value="${escapeHTML(window.instructionSearchQuery || '')}" style="padding-left: 40px; width: 100%;">
          </div>

          ${renderCustomSelect('instruction-category-filter', categoryFilter, [
            { value: 'All', label: 'All Categories' },
            ...categories.map(c => ({ value: c, label: c }))
          ])}
        </div>
      </div>

      <div class="instruction-list" id="instruction-list">
        ${filtered.length === 0 ? `
          <div style="text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
            <i data-lucide="book-open" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
            <p style="color: var(--text-muted)">No instructions found. Add one to get started!</p>
          </div>
        ` : filtered.map(inst => `
          <details class="instruction-card" id="inst-${inst.id}">
            <summary class="instruction-summary">
              <div class="instruction-summary-left">
                <div class="instruction-icon">
                  <i data-lucide="file-text"></i>
                </div>
                <div>
                  <h3>${escapeHTML(inst.title)}</h3>
                  <div class="instruction-meta">
                    ${inst.category ? `<span class="instruction-category">${escapeHTML(inst.category)}</span>` : ''}
                    <span>${formatDateTime(inst.created_at)}</span>
                  </div>
                </div>
              </div>
              <div class="instruction-summary-actions">
                <button class="query-icon-btn" title="Edit" onclick="event.stopPropagation(); window.openInstructionModal(${inst.id})">
                  <i data-lucide="edit-3"></i>
                </button>
                <button class="query-icon-btn danger" title="Delete" onclick="event.stopPropagation(); window.deleteInstruction(${inst.id})">
                  <i data-lucide="trash-2"></i>
                </button>
                <i data-lucide="chevron-down" class="instruction-chevron" style="width: 20px; color: var(--text-muted); transition: var(--transition)"></i>
              </div>
            </summary>
            <div class="instruction-content">
              <pre class="instruction-body">${escapeHTML(inst.content)}</pre>
              <div class="instruction-content-actions">
                <button class="btn-primary" style="background: var(--glass-hover); box-shadow: none; border: 1px solid var(--glass-border); padding: 0.5rem 1rem; font-size: 0.85rem" onclick="window.copyInstructionContent(${inst.id}, this)">
                  <i data-lucide="copy"></i> Copy Instructions
                </button>
              </div>
            </div>
          </details>
        `).join('')}
      </div>
    </div>
    `;
  },
  settings: () => `
    <div class="animate-fade-in" style="max-width: 800px; margin: 0 auto">
      <div style="margin-bottom: 2.5rem">
        <h1 style="font-size: 2.5rem; font-weight: 800; background: linear-gradient(135deg, #fff 0%, var(--text-muted) 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent">Settings</h1>
        <p style="color: var(--text-muted); font-size: 1.1rem">Manage your platform configuration and data maintenance.</p>
      </div>

      <div style="display: flex; flex-direction: column; gap: 2rem">
        <!-- Import Card -->
        <div class="section-card" style="padding: 2.5rem">
          <div style="display: flex; align-items: center; gap: 1.5rem; margin-bottom: 2rem">
            <div style="width: 60px; height: 60px; background: rgba(16, 185, 129, 0.1); border-radius: 18px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(16, 185, 129, 0.2)">
              <i data-lucide="file-spreadsheet" style="width: 30px; color: var(--primary)"></i>
            </div>
            <div>
              <h3 style="font-size: 1.25rem; font-weight: 700; color: #fff; margin-bottom: 0.25rem">Bulk Customer Import</h3>
              <p style="color: var(--text-muted); font-size: 0.9rem">Upload an Excel file (.xlsx) to import multiple customers at once.</p>
            </div>
          </div>

          <div style="background: rgba(255,255,255,0.02); border: 2px dashed var(--glass-border); border-radius: 20px; padding: 3rem; text-align: center; transition: all 0.3s ease" id="import-drop-zone">
            <input type="file" id="customer-import-file" accept=".xlsx, .xls" style="display: none" onchange="window.handleCustomerFileSelect(event)">
            <label for="customer-import-file" style="cursor: pointer">
              <i data-lucide="upload-cloud" style="width: 48px; height: 48px; color: var(--primary); margin-bottom: 1.5rem"></i>
              <div style="font-size: 1.1rem; font-weight: 600; color: #fff; margin-bottom: 0.5rem" id="import-file-name">Click to browse or drag and drop</div>
              <div style="font-size: 0.85rem; color: var(--text-muted)">Support .xlsx and .xls files</div>
            </label>
          </div>

          <div style="margin-top: 2rem; display: flex; justify-content: flex-end">
            <button class="btn-primary" id="import-submit-btn" onclick="window.handleCustomerImport()" disabled style="padding: 0 2rem; height: 48px">
              <i data-lucide="download"></i> Start Import
            </button>
          </div>

          <div style="margin-top: 2rem; padding: 1.25rem; background: rgba(59, 130, 246, 0.05); border-radius: 15px; border: 1px solid rgba(59, 130, 246, 0.1)">
            <h4 style="font-size: 0.85rem; color: #3b82f6; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem; font-weight: 800">Expected Excel Format</h4>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap">
              <span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 8px; font-size: 0.75rem; color: #fff; border: 1px solid var(--glass-border)">Name</span>
              <span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 8px; font-size: 0.75rem; color: #fff; border: 1px solid var(--glass-border)">Email</span>
              <span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 8px; font-size: 0.75rem; color: #fff; border: 1px solid var(--glass-border)">Company</span>
              <span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 8px; font-size: 0.75rem; color: #fff; border: 1px solid var(--glass-border)">Phone</span>
              <span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 8px; font-size: 0.75rem; color: #fff; border: 1px solid var(--glass-border)">Location</span>
            </div>
          </div>
        </div>

        <div class="section-card" style="padding: 2rem; opacity: 0.5">
          <div style="display: flex; align-items: center; justify-content: space-between">
            <div style="display: flex; align-items: center; gap: 1rem">
              <i data-lucide="shield" style="color: var(--primary)"></i>
              <div>
                <h4 style="font-weight: 700; color: #fff">Advanced Security</h4>
                <p style="font-size: 0.8rem; color: var(--text-muted)">Configure role-based access control (coming soon)</p>
              </div>
            </div>
            <div style="width: 40px; height: 20px; background: rgba(255,255,255,0.1); border-radius: 20px; position: relative">
              <div style="width: 16px; height: 16px; background: #fff; border-radius: 50%; position: absolute; left: 2px; top: 2px"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
};

// Navigation
let currentView = 'dashboard';
const switchView = async (viewName) => {
  currentView = viewName;
  
  // Update Nav active state
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.view === viewName);
  });
  
  // Background Refresh: Trigger fetches without blocking the UI transition
  const triggerBackgroundFetch = async () => {
    try {
      if (viewName === 'dashboard' || viewName === 'customers' || viewName === 'reports') await fetchCustomers();
      if (viewName === 'bugs') await fetchBugs();
      if (viewName === 'reports') await fetchReports();
      if (viewName === 'links-accounts') await fetchLinksAccounts();
      if (viewName === 'tutorials') await fetchTutorials();
      if (viewName === 'data-entry') await fetchDataEntries();
      if (viewName === 'resource-codes') await fetchResourceCodes();
      if (viewName === 'instructions') await fetchInstructions();
      if (viewName === 'queries') await loadQueries();

      // Partial Update: Only refresh the dynamic parts to avoid resetting scroll/focus
      if (currentView === viewName) {
        const partialUpdates = {
          'dashboard': updateDashboardStats,
          'customers': updateCustomerTable,
          'bugs': updateBugTable,
          'reports': updateReportTable,
          'queries': updateQueryGrid,
          'links-accounts': updateLinksAccountGrid,
          'tutorials': updateTutorialGrid,
          'resource-codes': updateResourceCodeGrid,
          'instructions': updateInstructionList,
          'data-entry': updateDataEntryGrid
        };

        if (partialUpdates[viewName]) {
          partialUpdates[viewName]();
        } else {
          // Fallback for views without specific update helpers
          viewContainer.innerHTML = views[viewName]();
          lucide.createIcons();
          attachViewEventListeners(viewName);
        }
      }
    } catch (err) {
      console.error("Background fetch error:", err);
    }
  };

  // Render immediately with cached/placeholder data
  try {
    const content = views[viewName]();
    if (typeof content !== 'string') throw new Error(`View "${viewName}" did not return a string`);
    viewContainer.innerHTML = content;
    lucide.createIcons();
    attachViewEventListeners(viewName);
  } catch (err) {
    console.error(`Render error in view "${viewName}":`, err);
    viewContainer.innerHTML = `
      <div style="padding: 3rem; text-align: center; background: rgba(239, 68, 68, 0.05); border-radius: 20px; border: 1px solid rgba(239, 68, 68, 0.2)">
        <i data-lucide="alert-triangle" style="width: 48px; height: 48px; color: #ef4444; margin-bottom: 1rem"></i>
        <h2 style="color: #fff; margin-bottom: 0.5rem">Unable to load view</h2>
        <p style="color: var(--text-muted)">An error occurred while rendering the ${viewName} view.</p>
        <button class="btn-primary" onclick="window.location.reload()" style="margin-top: 1.5rem">Reload Application</button>
      </div>
    `;
    lucide.createIcons();
  }

  // Execute background refresh
  triggerBackgroundFetch();
};

// Helper to re-attach listeners that might be lost during re-render
const attachViewEventListeners = (viewName) => {
  const addBtn = document.getElementById('add-customer-btn');
  if (addBtn) addBtn.onclick = () => modal.style.display = 'flex';

  const searchInputs = {
    'customer-search': (e) => { window.customerSearchQuery = e.target.value; window.customerPage = 1; updateCustomerTable(); },
    'bug-search': (e) => { window.bugSearchQuery = e.target.value; updateBugTable(); },
    'report-search': (e) => { window.reportSearchQuery = e.target.value; updateReportTable(); },
    'query-search': (e) => { window.querySearchQuery = e.target.value; updateQueryGrid(); },
    'links-account-search': (e) => { window.linksAccountSearchQuery = e.target.value; updateLinksAccountGrid(); },
    'tutorial-search': (e) => { window.tutorialSearchQuery = e.target.value; updateTutorialGrid(); },
    'instruction-search': (e) => { window.instructionSearchQuery = e.target.value; viewContainer.innerHTML = views.instructions(); lucide.createIcons(); document.getElementById('instruction-search').focus(); },
    'rc-search': (e) => { window.resourceCodeSearchQuery = e.target.value; switchView('resource-codes'); const el = document.getElementById('rc-search'); if (el) { el.focus(); el.setSelectionRange(e.target.value.length, e.target.value.length); } }
  };

  if (viewName === 'chat') {
    const fullForm = document.getElementById('full-chat-form');
    const fullInput = document.getElementById('full-chat-input');
    if (fullForm && fullInput) {
      fullForm.onsubmit = async (e) => {
        e.preventDefault();
        const message = fullInput.value.trim();
        if (!message) return;
        try {
          const payload = {
            sender_id: currentUser ? currentUser.id : null,
            sender_name: getCurrentAgent(),
            message: message,
            receiver_id: window.activeReceiverId
          };
          const response = await fetch(`${API_URL}/chat/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (response.ok) {
            fullInput.value = '';
            const data = await response.json();
            if (!chatMessagesList.find(m => m.id === data.id)) {
              appendChatMessage(data);
            }
          }
        } catch (err) { console.error("Full Chat Send Error:", err); }
      };
      
      // Initialize User List in Sidebar
      fetchAgents().then(() => renderChatUserList());
      fetchChatHistory();
    }
  }

  Object.entries(searchInputs).forEach(([id, handler]) => {
    const el = document.getElementById(id);
    if (el) el.oninput = handler;
  });
};

const prefetchAll = () => {
  return Promise.allSettled([
    fetchCustomers(),
    fetchBugs(),
    fetchReports(),
    fetchLinksAccounts(),
    fetchTutorials(),
    fetchDataEntries(),
    fetchResourceCodes(),
    fetchInstructions(),
    loadQueries()
  ]);
};

// Global Listeners for Navigation
document.querySelectorAll('.nav-link').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    switchView(link.dataset.view);
  };
});

// Initialization
const initApp = () => {
  // Any global setup
};
initApp();

const closeCustomSelects = (exceptId = '') => {
  document.querySelectorAll('.custom-select.open').forEach((select) => {
    if (!exceptId || select.dataset.customSelect !== exceptId) {
      select.classList.remove('open');
    }
  });
};

window.toggleCustomSelect = (event, id) => {
  event.stopPropagation();
  const select = document.querySelector(`[data-custom-select="${id}"]`);
  if (!select) return;

  const willOpen = !select.classList.contains('open');
  closeCustomSelects(id);
  select.classList.toggle('open', willOpen);
};

window.setCustomSelectValue = (id, value, label = value) => {
  const input = document.getElementById(id);
  const select = document.querySelector(`[data-custom-select="${id}"]`);
  if (!input || !select) return;

  input.value = value;
  const valueEl = select.querySelector('.custom-select-value');
  if (valueEl) valueEl.innerText = label;

  select.querySelectorAll('.custom-select-option').forEach((option) => {
    option.classList.toggle('selected', option.innerText.trim() === label);
  });
  select.classList.remove('open');
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

document.addEventListener('click', () => closeCustomSelects());

const showNotification = (message, type = 'info') => {
  const container = document.getElementById('notification-container') || createNotificationContainer();
  const notif = document.createElement('div');
  notif.className = `notification ${type}`;
  notif.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info'}"></i>
    <span>${message}</span>
  `;
  container.appendChild(notif);
  lucide.createIcons();
  
  // Trigger entry animation
  setTimeout(() => notif.classList.add('show'), 10);

  setTimeout(() => {
    notif.classList.remove('show');
    setTimeout(() => notif.remove(), 500);
  }, 3000);
};

const showConfirm = (message) => {
  return new Promise((resolve) => {
    const overlay = document.getElementById('confirm-modal-overlay');
    const messageEl = document.getElementById('confirm-modal-message');
    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');

    if (!overlay || !messageEl || !okBtn || !cancelBtn) {
      resolve(confirm(message));
      return;
    }

    messageEl.innerText = message;
    overlay.style.display = 'flex';
    lucide.createIcons();

    const handleOk = () => {
      overlay.style.display = 'none';
      cleanup();
      resolve(true);
    };

    const handleCancel = () => {
      overlay.style.display = 'none';
      cleanup();
      resolve(false);
    };

    const cleanup = () => {
      okBtn.removeEventListener('click', handleOk);
      cancelBtn.removeEventListener('click', handleCancel);
    };

    okBtn.onclick = handleOk;
    cancelBtn.onclick = handleCancel;
  });
};

window.openBugModal = () => {
  const bugModal = document.getElementById('bug-modal-overlay');
  const bugForm = document.getElementById('bug-form');
  if (bugModal && bugForm) {
    bugForm.reset();
    window.setCustomSelectValue('bug-severity', 'Medium', 'Medium');
    bugModal.setAttribute('style', 'display: flex !important; visibility: visible !important; opacity: 1 !important;');
  }
};

window.toggleBugStatus = async (id) => {
  const bug = bugs.find(b => b.id === id);
  if (bug) {
    const newStatus = bug.status === 'Solved' ? 'Open' : 'Solved';
    await fetch(`${API_URL}/bugs/${id}/status?status=${newStatus}`, { method: 'PATCH' });
    
    // Optimistic update
    bugs = bugs.map(b => b.id === id ? { ...b, status: newStatus } : b);
    fetchBugs(true); // Background
    
    switchView('bugs');
  }
};

window.deleteBug = async (id) => {
  if (await showConfirm('Are you sure?')) {
    await fetch(`${API_URL}/bugs/${id}`, { method: 'DELETE' });
    
    // Optimistic update
    bugs = bugs.filter(b => b.id !== id);
    fetchBugs(true); // Background
    
    switchView('bugs');
    showNotification('Bug deleted', 'success');
  }
};

window.copyToClipboard = (text, element) => {
  navigator.clipboard.writeText(text).then(() => {
    const original = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 14px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => { element.innerHTML = original; lucide.createIcons(); }, 2000);
  });
};

window.toggleActionMenu = (event, id) => {
  event.stopPropagation();
  document.querySelectorAll('.action-dropdown').forEach(m => {
    if (m.id !== `menu-${id}`) m.classList.remove('active');
  });
  document.getElementById(`menu-${id}`).classList.toggle('active');
};

window.deleteCustomer = async (id) => {
  if (await showConfirm('Delete customer?')) {
    try {
      const res = await fetch(`${API_URL}/customers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        // Optimistic update
        customers = customers.filter(c => String(c.id) !== String(id));
        fetchCustomers(true); // Background
        
        switchView(currentView);
        showNotification('Customer deleted', 'success');
      } else {
        showNotification('Failed to delete customer', 'error');
      }
    } catch (err) {
      console.error("Delete Error:", err);
      showNotification('Failed to delete customer', 'error');
    }
  }
};

document.getElementById('close-modal').onclick = () => modal.style.display = 'none';
document.getElementById('close-bug-modal').onclick = () => document.getElementById('bug-modal-overlay').style.display = 'none';
document.getElementById('close-report-modal').onclick = () => document.getElementById('report-modal-overlay').style.display = 'none';
document.getElementById('close-query-modal').onclick = () => document.getElementById('query-modal-overlay').style.display = 'none';
// --- Instruction Handlers ---

window.openInstructionModal = (id = '') => {
  const modal = document.getElementById('instruction-modal-overlay');
  const form = document.getElementById('instruction-form');
  const inst = id ? instructions.find(i => String(i.id) === String(id)) : null;

  form.reset();
  form.dataset.instId = id || '';
  document.getElementById('instruction-modal-title').innerText = id ? 'Edit Instruction' : 'Add Instruction';

  if (inst) {
    document.getElementById('inst-title').value = inst.title;
    document.getElementById('inst-category').value = inst.category || '';
    document.getElementById('inst-content').value = inst.content;
  }

  modal.style.display = 'flex';
  document.getElementById('inst-title').focus();
};

window.copyInstructionContent = (id, element) => {
  const inst = instructions.find(i => String(i.id) === String(id));
  if (inst) window.copyToClipboard(inst.content, element);
};

window.deleteInstruction = async (id) => {
  if (!await showConfirm('Delete this instruction?')) return;
  try {
    const res = await fetch(`${API_URL}/instructions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchInstructions(true);
      switchView('instructions');
      showNotification('Instruction deleted', 'success');
    }
  } catch (err) { 
    console.error("Delete Instruction Error:", err);
    showNotification('Failed to delete instruction', 'error');
  }
};

document.getElementById('close-instruction-modal').onclick = () => {
  document.getElementById('instruction-modal-overlay').style.display = 'none';
};

document.getElementById('instruction-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitButton = form.querySelector('button[type="submit"]');
  const editingId = form.dataset.instId;
  const payload = {
    title: document.getElementById('inst-title').value.trim(),
    content: document.getElementById('inst-content').value.trim(),
    category: document.getElementById('inst-category').value.trim() || null,
  };

  if (!payload.title || !payload.content) return;

  try {
    submitButton.disabled = true;
    submitButton.innerText = 'Saving...';
    const response = await fetch(`${API_URL}/instructions/${editingId ? editingId : ''}`, {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(await response.text());

    await fetchInstructions(true);
    document.getElementById('instruction-modal-overlay').style.display = 'none';
    switchView('instructions');
    showNotification('Instruction saved!', 'success');
  } catch (err) {
    console.error('Save Instruction Error:', err);
    showNotification('Could not save instruction.', 'error');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = 'Save Instruction';
  }
};

document.getElementById('close-links-account-modal').onclick = () => document.getElementById('links-account-modal-overlay').style.display = 'none';

const resetReportForm = () => {
  const form = document.getElementById('report-form');
  form.reset();
  delete form.dataset.customerId;
  document.getElementById('report-written-by').value = getCurrentAgent();
  document.getElementById('report-selected-customer').innerHTML = '';
  document.getElementById('report-customer-matches').innerHTML = '';
  document.getElementById('report-image-preview').innerHTML = '';
  document.getElementById('report-upload-summary').innerText = 'PNG, JPG, or screenshots';
  window.setCustomSelectValue('report-status', 'Open', 'Open');
};

window.openReportModal = () => {
  resetReportForm();
  document.getElementById('report-modal-overlay').style.display = 'flex';
  lucide.createIcons();
  document.getElementById('report-customer-search').focus();
};

window.renderReportCustomerMatches = (matches) => {
  const container = document.getElementById('report-customer-matches');
  const form = document.getElementById('report-form');

  if (!matches.length) {
    container.innerHTML = '<div class="report-customer-empty">No matching customers.</div>';
    return;
  }

  container.innerHTML = matches.slice(0, 5).map(customer => `
    <button type="button" class="report-customer-option" onclick="window.selectReportCustomer(${customer.id})">
      <div class="customer-avatar">${escapeHTML((customer.name || '?')[0])}</div>
      <div>
        <div style="font-weight: 600">${escapeHTML(customer.name || 'Unknown customer')}</div>
        <div style="font-size: 0.82rem; color: var(--text-muted)">
          ${escapeHTML([customer.company, customer.email, customer.phone, customer.location].filter(Boolean).join(' / '))}
        </div>
      </div>
    </button>
  `).join('');

  if (form.dataset.customerId) {
    container.querySelectorAll('.report-customer-option').forEach((button) => {
      button.classList.toggle('selected', button.getAttribute('onclick')?.includes(`(${form.dataset.customerId})`));
    });
  }
};

window.handleReportCustomerSearch = () => {
  const input = document.getElementById('report-customer-search');
  const form = document.getElementById('report-form');
  const query = input.value.trim();
  delete form.dataset.customerId;
  document.getElementById('report-selected-customer').innerHTML = '';
  clearTimeout(reportCustomerSearchTimer);

  if (!query) {
    document.getElementById('report-customer-matches').innerHTML = '';
    return;
  }

  reportCustomerSearchTimer = setTimeout(async () => {
    try {
      const response = await fetch(`${API_URL}/customers/search/?q=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Customer search failed');
      const matches = await response.json();
      matches.forEach((match) => {
        const existingIndex = customers.findIndex(customer => String(customer.id) === String(match.id));
        if (existingIndex >= 0) {
          customers[existingIndex] = { ...customers[existingIndex], ...match };
        } else {
          customers.push(match);
        }
      });
      window.renderReportCustomerMatches(matches);
    } catch (err) {
      window.renderReportCustomerMatches(customers.filter(customer => customerMatchesQuery(customer, query)));
    }
  }, 180);
};

window.selectReportCustomer = (id) => {
  const customer = customers.find(c => String(c.id) === String(id));
  if (!customer) return;

  const form = document.getElementById('report-form');
  form.dataset.customerId = id;
  document.getElementById('report-customer-search').value = `${customer.name} ${customer.company ? `- ${customer.company}` : ''}`.trim();
  document.getElementById('report-selected-customer').innerHTML = `
    <div class="report-selected-customer">
      <div class="customer-avatar">${escapeHTML((customer.name || '?')[0])}</div>
      <div>
        <div style="font-weight: 600">${escapeHTML(customer.name)}</div>
        <div style="font-size: 0.82rem; color: var(--text-muted)">${escapeHTML([customer.email, customer.phone, customer.location].filter(Boolean).join(' / '))}</div>
      </div>
    </div>
  `;
  document.getElementById('report-customer-matches').innerHTML = '';
};

window.previewReportImages = () => {
  const input = document.getElementById('report-images');
  const files = Array.from(input.files || []);
  const summary = document.getElementById('report-upload-summary');
  const preview = document.getElementById('report-image-preview');

  summary.innerText = files.length === 0
    ? 'PNG, JPG, or screenshots'
    : `${files.length} image${files.length === 1 ? '' : 's'} selected`;

  preview.innerHTML = files.map(file => `
    <div class="report-file-pill">
      <i data-lucide="image"></i>
      <span>${escapeHTML(file.name)}</span>
    </div>
  `).join('');
  lucide.createIcons();
};

window.openReportImage = (reportId, imageId) => {
  window.open(`${API_URL}/reports/${reportId}/images/${imageId}`, '_blank');
};

window.toggleReportStatus = async (id) => {
  const report = reports.find(item => String(item.id) === String(id));
  if (!report) return;

  const newStatus = (report.status || 'Open') === 'Solved' ? 'Open' : 'Solved';
  try {
    const response = await fetch(`${API_URL}/reports/${id}/status?status=${newStatus}`, { method: 'PATCH' });
    if (!response.ok) throw new Error(await response.text());
    await fetchReports(true);
    switchView('reports');
  } catch (err) {
    console.error('Update Report Status Error:', err);
    alert('Could not update the report status.');
  }
};

window.deleteReport = async (id) => {
  if (!confirm('Delete this report?')) return;

  try {
    const response = await fetch(`${API_URL}/reports/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error(await response.text());
    await fetchReports(true);
    switchView('reports');
  } catch (err) {
    console.error('Delete Report Error:', err);
    alert('Could not delete the report.');
  }
};

window.copyQuerySnippet = (id, element) => {
  const snippet = querySnippets.find(query => String(query.id) === String(id));
  if (!snippet) return;
  window.copyToClipboard(snippet.sql, element);
};

window.openQueryModal = (id = '') => {
  const queryModal = document.getElementById('query-modal-overlay');
  const form = document.getElementById('query-form');
  const snippet = querySnippets.find(query => String(query.id) === String(id));

  form.reset();
  form.dataset.queryId = snippet ? String(snippet.id) : '';
  document.getElementById('query-modal-title').innerText = snippet ? 'Edit Query' : 'Add Query';
  document.getElementById('query-title').value = snippet?.title || '';
  document.getElementById('query-description').value = snippet?.description || '';
  document.getElementById('query-sql').value = snippet?.sql || '';

  queryModal.style.display = 'flex';
  lucide.createIcons();
  document.getElementById('query-title').focus();
};

const saveQuerySnippet = async (payload, id = '') => {
  if (queriesApiAvailable) {
    const hasRemoteId = id && /^\d+$/.test(String(id));
    const response = await fetch(`${API_URL}/queries/${hasRemoteId ? `${id}` : ''}`, {
      method: hasRemoteId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const savedQuery = normalizeQuerySnippet(await response.json());
    if (hasRemoteId) {
      querySnippets = querySnippets.map(query => String(query.id) === String(id) ? savedQuery : query);
    } else {
      querySnippets = [...querySnippets, savedQuery];
    }
    saveLocalQueries(querySnippets);
    return;
  }

  if (id) {
    querySnippets = querySnippets.map(query => (
      String(query.id) === String(id) ? normalizeQuerySnippet({ ...query, ...payload }) : query
    ));
  } else {
    querySnippets = [
      ...querySnippets,
      normalizeQuerySnippet({
        id: `local-${Date.now()}`,
        ...payload,
      }),
    ];
  }
  saveLocalQueries(querySnippets);
};

const getLinksAccountById = (id) => linksAccounts.find(item => String(item.id) === String(id));

const buildLinksAccountInfo = (item) => [
  `${item.item_type || 'Link'}: ${item.title || ''}`,
  item.category ? `Category: ${item.category}` : '',
  item.url ? `URL: ${item.url}` : '',
  item.username ? `Username: ${item.username}` : '',
  item.password ? `Password: ${item.password}` : '',
  item.notes ? `Notes: ${item.notes}` : '',
].filter(Boolean).join('\n');

window.copyLinksAccountField = (id, field, element) => {
  const item = getLinksAccountById(id);
  const value = item?.[field];
  if (!value) return;
  window.copyToClipboard(value, element);
};

window.copyLinksAccountInfo = (id, element) => {
  const item = getLinksAccountById(id);
  if (!item) return;
  window.copyToClipboard(buildLinksAccountInfo(item), element);
};

window.openResourceLink = (id) => {
  const item = getLinksAccountById(id);
  const href = normalizeUrl(item?.url);
  if (!href) return;
  window.open(href, '_blank', 'noopener');
};

window.setLinksAccountFormType = (type = 'Link') => {
  const normalizedType = type === 'Account' ? 'Account' : 'Link';
  const isAccount = normalizedType === 'Account';
  const typeInput = document.getElementById('la-item-type');
  const credentialsGrid = document.getElementById('la-credentials-grid');
  const titleLabel = document.getElementById('la-title-label');
  const titleInput = document.getElementById('la-title');
  const categoryInput = document.getElementById('la-category');
  const urlLabel = document.getElementById('la-url-label');
  const urlInput = document.getElementById('la-url');
  const usernameInput = document.getElementById('la-username');
  const passwordInput = document.getElementById('la-password');
  const notesInput = document.getElementById('la-notes');
  const submitButton = document.getElementById('links-account-submit');
  const form = document.getElementById('links-account-form');
  const modalTitle = document.getElementById('links-account-modal-title');

  if (typeInput) typeInput.value = normalizedType;
  if (modalTitle) modalTitle.innerText = form?.dataset.itemId ? `Edit ${normalizedType}` : `Add ${normalizedType}`;

  document.querySelectorAll('.links-account-type-option').forEach((button) => {
    button.classList.toggle('active', button.dataset.laType === normalizedType);
  });

  if (credentialsGrid) credentialsGrid.style.display = isAccount ? 'grid' : 'none';
  if (titleLabel) titleLabel.innerText = isAccount ? 'Account Name' : 'Link Name';
  if (titleInput) titleInput.placeholder = isAccount ? 'Gmail, cPanel, dashboard login...' : 'Hamster installer, printer driver...';
  if (categoryInput) categoryInput.placeholder = isAccount ? 'Gmail, Server, Dashboard...' : 'Installer, Driver, Portal...';
  if (urlLabel) urlLabel.innerText = isAccount ? 'Login URL' : 'Download / Website URL';
  if (urlInput) {
    urlInput.placeholder = isAccount ? 'https://accounts.google.com' : 'https://example.com/download';
    urlInput.required = !isAccount;
  }
  if (usernameInput) usernameInput.required = isAccount;
  if (passwordInput) passwordInput.required = false;
  if (notesInput) notesInput.placeholder = isAccount ? 'Recovery email, 2FA notes, renewal notes...' : 'Install steps, version notes, support context...';
  if (submitButton) submitButton.innerText = `Save ${normalizedType}`;
};

window.setLinksAccountTab = (value) => {
  window.linksAccountTypeFilter = value;

  document.querySelectorAll('.resource-tab').forEach((tab) => {
    const isActive = tab.dataset.tabValue === value;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  updateLinksAccountGrid();
};

window.openLinksAccountModal = (id = '', preferredType = '') => {
  const linksAccountModal = document.getElementById('links-account-modal-overlay');
  const form = document.getElementById('links-account-form');
  const item = getLinksAccountById(id);
  const selectedType = item?.item_type ||
    (preferredType === 'Account' ? 'Account' : preferredType === 'Link' ? 'Link' : window.linksAccountTypeFilter === 'Account' ? 'Account' : 'Link');

  form.reset();
  form.dataset.itemId = item ? String(item.id) : '';
  document.getElementById('links-account-modal-title').innerText = item ? `Edit ${selectedType}` : `Add ${selectedType}`;
  window.setLinksAccountFormType(selectedType);
  document.getElementById('la-title').value = item?.title || '';
  document.getElementById('la-category').value = item?.category || '';
  document.getElementById('la-url').value = item?.url || '';
  document.getElementById('la-username').value = item?.username || '';
  document.getElementById('la-password').value = item?.password || '';
  document.getElementById('la-notes').value = item?.notes || '';

  linksAccountModal.style.display = 'flex';
  lucide.createIcons();
  document.getElementById('la-title').focus();
};

window.deleteLinksAccount = async (id) => {
  if (!confirm('Delete this saved link/account?')) return;

  try {
    const response = await fetch(`${API_URL}/links-accounts/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error(await response.text());
    await fetchLinksAccounts(true);
    switchView('links-accounts');
  } catch (err) {
    console.error('Delete Link/Account Error:', err);
    alert('Could not delete this saved item.');
  }
};

document.getElementById('report-customer-search').oninput = window.handleReportCustomerSearch;
document.getElementById('report-images').onchange = window.previewReportImages;

document.getElementById('report-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const customerId = form.dataset.customerId;
  const submitButton = form.querySelector('button[type="submit"]');

  if (!customerId) {
    document.getElementById('report-customer-matches').innerHTML = '<div class="report-customer-empty">Select a customer first.</div>';
    return;
  }

  const payload = new FormData();
  payload.append('customer_id', customerId);
  payload.append('written_by', document.getElementById('report-written-by').value.trim());
  payload.append('title', document.getElementById('report-title').value.trim());
  payload.append('description', document.getElementById('report-desc').value.trim());
  payload.append('troubleshooting', document.getElementById('report-troubleshooting').value.trim());
  payload.append('status', document.getElementById('report-status').value);
  Array.from(document.getElementById('report-images').files || []).forEach(file => payload.append('images', file));

  try {
    submitButton.disabled = true;
    submitButton.innerText = 'Saving...';
    const response = await fetch(`${API_URL}/reports/`, { method: 'POST', body: payload });
    if (!response.ok) throw new Error(await response.text());

    const newReport = await response.json();
    reports = [newReport, ...reports];
    
    // Background refresh
    fetchReports(true);
    
    document.getElementById('report-modal-overlay').style.display = 'none';
    switchView('reports');
  } catch (err) {
    console.error('Save Report Error:', err);
    alert('Could not save report.');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = 'Save Report';
  }
};

document.getElementById('query-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitButton = form.querySelector('button[type="submit"]');
  const payload = queryPayload({
    title: document.getElementById('query-title').value,
    description: document.getElementById('query-description').value,
    sql: document.getElementById('query-sql').value,
  });

  if (!payload.title || !payload.sql) return;

  try {
    submitButton.disabled = true;
    submitButton.innerText = 'Saving...';
    await saveQuerySnippet(payload, form.dataset.queryId);
    document.getElementById('query-modal-overlay').style.display = 'none';
    switchView('queries');
  } catch (err) {
    console.error('Save Query Error:', err);
    alert('Could not save the query. Check the backend route and try again.');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = 'Save Query';
  }
};

document.getElementById('links-account-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitButton = form.querySelector('button[type="submit"]');
  const editingId = form.dataset.itemId;
  const itemType = document.getElementById('la-item-type').value || 'Link';
  const payload = {
    item_type: itemType,
    title: document.getElementById('la-title').value.trim(),
    category: document.getElementById('la-category').value.trim() || null,
    url: document.getElementById('la-url').value.trim() || null,
    username: itemType === 'Account' ? document.getElementById('la-username').value.trim() || null : null,
    password: itemType === 'Account' ? document.getElementById('la-password').value.trim() || null : null,
    notes: document.getElementById('la-notes').value.trim() || null,
  };

  if (!payload.title) return;

  try {
    submitButton.disabled = true;
    submitButton.innerText = 'Saving...';
    const response = await fetch(`${API_URL}/links-accounts/${editingId ? `${editingId}` : ''}`, {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(await response.text());

    await fetchLinksAccounts(true);
    document.getElementById('links-account-modal-overlay').style.display = 'none';
    switchView('links-accounts');
  } catch (err) {
    console.error('Save Link/Account Error:', err);
    alert('Could not save this link/account.');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = 'Save';
  }
};

document.getElementById('bug-form').onsubmit = async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('bug-title').value,
    agent_name: getCurrentAgent(),
    description: document.getElementById('bug-desc').value,
    severity: document.getElementById('bug-severity').value,
  };
  try {
    const res = await fetch(`${API_URL}/bugs/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const newBug = await res.json();
      bugs = [newBug, ...bugs];
      
      // Background refresh
      fetchBugs(true);
      
      document.getElementById('bug-modal-overlay').style.display = 'none';
      switchView('bugs');
    }
  } catch (err) {
    console.error("Bug Error:", err);
  }
};

customerForm.onsubmit = async (e) => {
  e.preventDefault();
  const editingId = customerForm.dataset.editingId;

  const customerData = {
    name: document.getElementById('cust-name').value,
    email: document.getElementById('cust-email').value,
    company: document.getElementById('cust-company').value,
    phone: document.getElementById('cust-phone').value,
    location: document.getElementById('cust-location').value,
  };

  try {
    let response;
    if (editingId) {
      const cust = customers.find(c => String(c.id) === String(editingId));
      const payload = { 
        ...cust, 
        ...customerData,
        anydesks: cust.anydesks || []
      };
      
      response = await fetch(`${API_URL}/customers/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      const payload = { 
        ...customerData, 
        id: Date.now(),
        telegram: "",
        chatid: "",
        webpass: "12345678",
        anydesks: []
      };
      
      response = await fetch(`${API_URL}/customers/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (!response.ok) throw new Error('Save failed');
    
    const savedCustomer = await response.json();
    if (editingId) {
      customers = customers.map(c => String(c.id) === String(editingId) ? savedCustomer : c);
      delete customerForm.dataset.editingId;
    } else {
      customers = [savedCustomer, ...customers];
    }
    
    // Background refresh without blocking the UI
    fetchCustomers(true);
    
    modal.style.display = 'none';
    customerForm.reset();
    document.querySelector('#customer-modal h2').innerText = 'Add New Customer';
    switchView(currentView);
  } catch (err) {
    console.error("Save Error:", err);
    alert('Failed to save customer.');
  }
};

window.editCustomer = (id) => {
  const cust = customers.find(c => String(c.id) === String(id));
  if (!cust) return;

  document.getElementById('cust-name').value = cust.name;
  document.getElementById('cust-email').value = cust.email;
  document.getElementById('cust-company').value = cust.company || '';
  document.getElementById('cust-phone').value = cust.phone || '';
  document.getElementById('cust-location').value = cust.location || '';

  customerForm.dataset.editingId = id;
  document.querySelector('#customer-modal h2').innerText = 'Edit Customer Details';
  modal.style.display = 'flex';
};

window.copyFullInfo = (id, element) => {
  const cust = customers.find(c => String(c.id) === String(id));
  if (!cust) return;

  let text = `${cust.name}\n${cust.company || '-'}\n${cust.location || '-'}\n${cust.phone || '-'}\n${cust.email}`;
  if (cust.telegram || cust.chatid) {
    text += `\nTelegram: ${cust.telegram || '-'}\nChat ID: ${cust.chatid || '-'}`;
  }
  if (cust.anydesks && cust.anydesks.length > 0) {
    text += `\nAnyDesk: ${cust.anydesks.join(' / ')}`;
  }

  navigator.clipboard.writeText(text).then(() => {
    const original = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 14px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => { element.innerHTML = original; lucide.createIcons(); }, 2000);
  });
};

window.copyWebCredentials = (id, element) => {
  const cust = customers.find(c => String(c.id) === String(id));
  if (!cust) return;

  const text = `Link: https://hamsterpos.menu/login\nUser: ${cust.email}\nPass: ${cust.webpass || '12345678'}`;
  navigator.clipboard.writeText(text).then(() => {
    const original = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 14px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => { element.innerHTML = original; lucide.createIcons(); }, 2000);
  });
};

window.setAdvancedInfo = (id) => {
  const cust = customers.find(c => String(c.id) === String(id));
  if (!cust) return;

  document.getElementById('adv-modal-title').innerText = `Advanced: ${cust.name}`;
  document.getElementById('adv-telegram').value = cust.telegram || '';
  document.getElementById('adv-chatid').value = cust.chatid || '';
  document.getElementById('adv-webpass').value = cust.webpass || '12345678';
  
  const list = document.getElementById('anydesk-list');
  list.innerHTML = '';
  (cust.anydesks || []).forEach(val => window.addAnyDeskInput(val));
  if (!(cust.anydesks || []).length) window.addAnyDeskInput('');

  document.getElementById('advanced-form').dataset.editingId = id;
  document.getElementById('advanced-modal-overlay').style.display = 'flex';
};

window.addAnyDeskInput = (value = '') => {
  const container = document.getElementById('anydesk-list');
  const div = document.createElement('div');
  div.className = 'anydesk-input-row';
  div.style.display = 'flex';
  div.style.gap = '0.5rem';
  div.style.alignItems = 'center';
  div.innerHTML = `
    <div style="position: relative; flex: 1">
      <i data-lucide="hash" style="position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); width: 16px; color: var(--text-muted)"></i>
      <input type="text" class="adv-anydesk-val" value="${value}" placeholder="AnyDesk ID" style="padding-left: 2.75rem; width: 100%">
    </div>
    <button type="button" class="btn-primary" style="background: rgba(239,68,68,0.08); color: #ef4444; border: 1px solid rgba(239,68,68,0.15); width: 42px; height: 42px; padding: 0; justify-content: center; box-shadow: none" onclick="this.parentElement.remove()">
      <i data-lucide="trash-2" style="width: 16px"></i>
    </button>
  `;
  container.appendChild(div);
  lucide.createIcons();
};

document.getElementById('add-anydesk-btn').onclick = () => window.addAnyDeskInput();

document.getElementById('advanced-form').onsubmit = async (e) => {
  e.preventDefault();
  const id = e.target.dataset.editingId;
  const cust = customers.find(c => String(c.id) === String(id));
  if (!cust) return;

  const anydesks = Array.from(document.querySelectorAll('.adv-anydesk-val')).map(i => i.value.trim()).filter(Boolean);
  const payload = {
    ...cust,
    telegram: document.getElementById('adv-telegram').value,
    chatid: document.getElementById('adv-chatid').value,
    webpass: document.getElementById('adv-webpass').value,
    anydesks
  };

  try {
    const res = await fetch(`${API_URL}/customers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const updatedCustomer = await res.json();
      customers = customers.map(c => String(c.id) === String(id) ? updatedCustomer : c);
      
      // Background refresh
      fetchCustomers(true);
      
      document.getElementById('advanced-modal-overlay').style.display = 'none';
      switchView(currentView);
    }
  } catch (err) {
    console.error("Advanced Error:", err);
  }
};

document.getElementById('close-adv-modal').onclick = () => {
  document.getElementById('advanced-modal-overlay').style.display = 'none';
};

// Authentication Handlers
document.getElementById('login-form').onsubmit = async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;
  const errorEl = document.getElementById('login-error');
  const btn = e.target.querySelector('button');
  
  try {
    btn.disabled = true;
    btn.innerText = 'Signing in...';
    
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    if (response.ok) {
      currentUser = data.user;
      localStorage.setItem('crm_user', JSON.stringify(currentUser));
      
      // Show loading transition
      const loadingScreen = document.getElementById('loading-screen');
      loadingScreen.style.display = 'flex';
      loadingScreen.querySelector('.loader-text').innerText = `Welcome back, ${currentUser.full_name}!`;
      
      setTimeout(async () => {
        document.getElementById('login-screen').style.display = 'none';
        updateUserProfile();
        switchView('dashboard');
        await prefetchAll();
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
          loadingScreen.style.display = 'none';
          loadingScreen.style.opacity = '1';
        }, 500);
      }, 1500);
    } else {
      errorEl.innerText = data.detail || 'Invalid username or password';
      errorEl.style.display = 'block';
    }
  } catch (err) {
    errorEl.innerText = 'Network error. Please check your connection.';
    errorEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.innerText = 'Sign In to Dashboard';
  }
};

window.logout = () => {
  localStorage.removeItem('crm_user');
  location.reload();
};

const updateUserProfile = () => {
  if (currentUser) {
    const nameEl = document.getElementById('user-display-name');
    if (nameEl) nameEl.innerText = currentUser.full_name;
    const avatar = document.querySelector('.user-profile .avatar');
    if (avatar) avatar.innerText = currentUser.full_name[0];
    lucide.createIcons();
  }
};

// Tutorial Handlers
window.openTutorialModal = (id = '') => {
  const modal = document.getElementById('tutorial-modal-overlay');
  const form = document.getElementById('tutorial-form');
  const tut = id ? tutorials.find(t => String(t.id) === String(id)) : null;

  form.reset();
  form.dataset.tutId = id || '';
  document.getElementById('tut-modal-title').innerText = id ? 'Edit Tutorial' : 'Add New Tutorial';
  
  if (tut) {
    document.getElementById('tut-title').value = tut.title;
    document.getElementById('tut-desc').value = tut.description || '';
    const radio = form.querySelector(`input[name="tut-type"][value="${tut.tutorial_type}"]`);
    if (radio) radio.checked = true;
    
    const isPdf = tut.tutorial_type === 'pdf';
    document.getElementById('tut-pdf-section').style.display = isPdf ? 'block' : 'none';
    document.getElementById('tut-video-section').style.display = isPdf ? 'none' : 'block';
    
    if (!isPdf) {
      document.getElementById('tut-video-url').value = tut.video_url || '';
    }
  } else {
    document.getElementById('tut-pdf-section').style.display = 'block';
    document.getElementById('tut-video-section').style.display = 'none';
  }
  
  modal.style.display = 'flex';
  lucide.createIcons();
};

window.openPdf = (id, download = false) => {
  window.open(`${API_URL}/tutorials/${id}/pdf${download ? '?download=true' : ''}`, '_blank');
};

window.deleteTutorial = async (id) => {
  if (!confirm('Delete this tutorial?')) return;
  try {
    const res = await fetch(`${API_URL}/tutorials/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchTutorials(true);
      switchView('tutorials');
    }
  } catch (err) { console.error("Delete Tutorial Error:", err); }
};

document.getElementById('close-tutorial-modal').onclick = () => {
  document.getElementById('tutorial-modal-overlay').style.display = 'none';
};

document.querySelectorAll('input[name="tut-type"]').forEach(input => {
  input.onchange = (e) => {
    const isPdf = e.target.value === 'pdf';
    document.getElementById('tut-pdf-section').style.display = isPdf ? 'block' : 'none';
    document.getElementById('tut-video-section').style.display = isPdf ? 'none' : 'block';
  };
});

document.getElementById('tutorial-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitButton = form.querySelector('button[type="submit"]');
  const type = form.querySelector('input[name="tut-type"]:checked').value;
  
  const payload = new FormData();
  payload.append('title', document.getElementById('tut-title').value.trim());
  payload.append('description', document.getElementById('tut-desc').value.trim());
  payload.append('tutorial_type', type);
  
  if (type === 'pdf') {
    const fileInput = document.getElementById('tut-file');
    if (fileInput.files.length > 0) {
      payload.append('file', fileInput.files[0]);
    }
  } else {
    payload.append('video_url', document.getElementById('tut-video-url').value.trim());
  }

  const tutId = form.dataset.tutId;
  try {
    submitButton.disabled = true;
    submitButton.innerText = 'Saving...';
    const res = await fetch(`${API_URL}/tutorials/${tutId ? tutId : ''}`, {
      method: tutId ? 'PUT' : 'POST',
      body: payload
    });
    if (res.ok) {
      await fetchTutorials(true);
      document.getElementById('tutorial-modal-overlay').style.display = 'none';
      switchView('tutorials');
    }
  } catch (err) {
    console.error("Save Tutorial Error:", err);
    alert('Failed to save tutorial.');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = 'Save Tutorial';
  }
};

// Data Entry Handlers
window.dataEntryFilter = 'all';
window.dataEntrySearchQuery = '';

window.setDataEntryFilter = (category) => {
  window.dataEntryFilter = category;
  switchView('data-entry');
};

window.handleDataEntryMainSearch = (e) => {
  window.dataEntrySearchQuery = e.target.value;
  switchView('data-entry');
};

window.openDataEntryAddModal = async () => {
  const form = document.getElementById('data-entry-add-form');
  form.reset();
  document.getElementById('de-customer-search').value = '';
  document.getElementById('de-customer-matches').innerHTML = '';
  document.getElementById('de-selected-customer').innerHTML = '';
  document.getElementById('de-customer-name').value = '';
  
  document.getElementById('data-entry-add-modal').style.display = 'flex';
  lucide.createIcons();
};

window.handleDataEntryCustomerSearch = () => {
  const input = document.getElementById('de-customer-search');
  const query = input.value.trim();
  document.getElementById('de-selected-customer').innerHTML = '';
  document.getElementById('de-customer-name').value = '';
  clearTimeout(deCustomerSearchTimer);

  if (!query) {
    document.getElementById('de-customer-matches').innerHTML = '';
    return;
  }

  deCustomerSearchTimer = setTimeout(async () => {
    try {
      const response = await fetch(`${API_URL}/customers/search/?q=${encodeURIComponent(query)}`);
      const matches = response.ok ? await response.json() : customers.filter(c => customerMatchesQuery(c, query));
      
      const container = document.getElementById('de-customer-matches');
      container.innerHTML = matches.slice(0, 5).map(customer => `
        <button type="button" class="report-customer-option" onclick="window.selectDataEntryCustomer(${customer.id})">
          <div class="customer-avatar">${escapeHTML((customer.name || '?')[0])}</div>
          <div>
            <div style="font-weight: 600">${escapeHTML(customer.name)}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted)">${escapeHTML(customer.company || 'No Company')}</div>
          </div>
        </button>
      `).join('');
      lucide.createIcons();
    } catch (err) { console.error("DE Search Error:", err); }
  }, 180);
};

window.selectDataEntryCustomer = (id) => {
  const customer = customers.find(c => String(c.id) === String(id));
  if (!customer) return;

  document.getElementById('de-customer-name').value = customer.name;
  document.getElementById('de-customer-search').value = customer.name;
  document.getElementById('de-selected-customer').innerHTML = `
    <div class="report-selected-customer" style="margin-top: 0.5rem">
      <div class="customer-avatar">${escapeHTML((customer.name || '?')[0])}</div>
      <div>
        <div style="font-weight: 600">${escapeHTML(customer.name)}</div>
        <div style="font-size: 0.82rem; color: var(--text-muted)">${escapeHTML([customer.email, customer.phone].filter(Boolean).join(' / '))}</div>
      </div>
    </div>
  `;
  document.getElementById('de-customer-matches').innerHTML = '';
  lucide.createIcons();
};

window.openDataEntryDetailsModal = (id) => {
  const de = dataEntries.find(item => String(item.id) === String(id));
  if (!de) return;

  const cust = customers.find(c => c.name === de.customer_name);
  const statusColor = de.status === 'Finished' ? '#10b981' : de.status === 'Returned' ? '#ef4444' : '#3b82f6';
  
  const content = document.getElementById('de-details-content');
  content.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem">
      <div>
        <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; margin-bottom: 1rem">Customer Information</h4>
        <div style="display: flex; flex-direction: column; gap: 0.75rem">
          <div>
            <div style="font-size: 1.1rem; font-weight: 700; color: #fff">${escapeHTML(de.customer_name)}</div>
            <div style="color: var(--secondary); font-weight: 600">${escapeHTML(cust?.company || 'No Company')}</div>
          </div>
          ${cust ? `
            <div style="font-size: 0.9rem; color: var(--text-muted)">
              <div><i data-lucide="mail" style="width: 14px"></i> ${escapeHTML(cust.email || '-')}</div>
              <div><i data-lucide="phone" style="width: 14px"></i> ${escapeHTML(cust.phone || '-')}</div>
              <div><i data-lucide="map-pin" style="width: 14px"></i> ${escapeHTML(cust.location || '-')}</div>
            </div>
          ` : '<p style="font-size: 0.85rem; color: var(--text-muted)">Extended customer data not available.</p>'}
          ${de.contact_number ? `
            <div style="margin-top: 0.5rem; padding: 0.75rem; background: rgba(6, 182, 212, 0.1); border: 1px solid rgba(6, 182, 212, 0.2); border-radius: 12px">
              <div style="font-size: 0.7rem; color: var(--secondary); text-transform: uppercase; margin-bottom: 0.2rem">Contactor Number</div>
              <div style="font-weight: 700; color: #fff">${escapeHTML(de.contact_number)}</div>
            </div>
          ` : ''}
        </div>
      </div>

      <div>
        <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; margin-bottom: 1rem">Task Status</h4>
        <div style="display: flex; flex-direction: column; gap: 1rem">
          <div style="display: flex; align-items: center; gap: 0.75rem; background: ${statusColor}10; padding: 0.75rem 1rem; border-radius: 12px; border: 1px solid ${statusColor}20">
            <span style="width: 8px; height: 8px; border-radius: 50%; background: ${statusColor}; box-shadow: 0 0 10px ${statusColor}"></span>
            <span style="font-size: 0.9rem; font-weight: 800; color: ${statusColor}; text-transform: uppercase; letter-spacing: 0.05em">${de.status}</span>
          </div>
          
          <div style="background: var(--card-bg); padding: 1rem; border-radius: 12px; border: 1px solid var(--glass-border)">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem">
              <span style="color: var(--text-muted); font-size: 0.8rem">Created:</span>
              <span style="font-size: 0.8rem">${formatDateTime(de.created_at)}</span>
            </div>
            <div style="display: flex; justify-content: space-between">
              <span style="color: var(--text-muted); font-size: 0.8rem">Deadline:</span>
              <span style="font-size: 0.8rem; font-weight: 700; color: ${new Date(de.due_date) < new Date() ? '#ef4444' : '#fff'}">${formatDateTime(de.due_date)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div>
      <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; margin-bottom: 1rem">Files & Attachments</h4>
      <div style="display: flex; flex-direction: column; gap: 0.75rem">
        ${(de.files && de.files.length > 0) ? de.files.map(file => {
          const isFinal = file.file_type === 'final';
          const isDamaged = file.is_damaged === 1;
          const statusColor = isDamaged ? '#ef4444' : (isFinal ? '#10b981' : '#3b82f6');
          const statusLabel = isDamaged ? 'DAMAGED FILE' : (isFinal ? 'Final Result' : 'Initial Upload');
          
          return `
            <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1.25rem; border-radius: 14px; border: 1px solid ${isDamaged ? 'rgba(239, 68, 68, 0.2)' : 'var(--glass-border)'}; display: flex; align-items: center; justify-content: space-between">
              <div style="display: flex; align-items: center; gap: 1rem; min-width: 0">
                <div style="width: 36px; height: 36px; background: ${statusColor}15; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0">
                  <i data-lucide="${isDamaged ? 'alert-circle' : (isFinal ? 'file-check' : 'file-text')}" style="width: 18px; color: ${statusColor}"></i>
                </div>
                <div style="min-width: 0">
                  <div style="font-size: 0.7rem; color: ${isDamaged ? '#ef4444' : 'var(--text-muted)'}; font-weight: ${isDamaged ? '800' : 'normal'}; text-transform: uppercase">${statusLabel}</div>
                  <div style="font-size: 0.85rem; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 250px">${escapeHTML(file.filename)}</div>
                </div>
              </div>
              <button class="action-plus-btn" onclick="window.downloadDataEntryFile(${file.id}, null, true)" style="width: 36px; height: 36px; background: var(--glass-hover); color: white; border: 1px solid var(--glass-border)">
                <i data-lucide="download" style="width: 16px"></i>
              </button>
            </div>
          `;
        }).join('') : `
          <div style="background: rgba(255,255,255,0.03); padding: 1rem; border-radius: 14px; border: 1px solid var(--glass-border); text-align: center; color: var(--text-muted); font-size: 0.85rem">
            No files attached to this task.
          </div>
        `}
      </div>
    </div>

    <div>
      <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; margin-bottom: 1rem">Agent Audit Trail</h4>
      <div style="display: flex; gap: 2rem">
        <div style="display: flex; align-items: center; gap: 1rem">
          <div style="width: 36px; height: 36px; background: var(--secondary); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700">${de.agent_assigned ? de.agent_assigned[0] : '?'}</div>
          <div>
            <div style="font-size: 0.85rem; color: #fff; font-weight: 600">${escapeHTML(de.agent_assigned || '-')}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted)">Task Assigned</div>
          </div>
        </div>
        ${de.agent_finished ? `
          <div style="display: flex; align-items: center; gap: 1rem">
            <div style="width: 36px; height: 36px; background: #10b981; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700">${de.agent_finished[0]}</div>
            <div>
              <div style="font-size: 0.85rem; color: #fff; font-weight: 600">${escapeHTML(de.agent_finished)}</div>
              <div style="font-size: 0.7rem; color: var(--text-muted)">Task Completed</div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
  
  document.getElementById('data-entry-details-modal').style.display = 'flex';
  lucide.createIcons();
};

document.getElementById('close-de-details-modal').onclick = () => {
  document.getElementById('data-entry-details-modal').style.display = 'none';
};
document.getElementById('de-details-close-btn').onclick = () => {
  document.getElementById('data-entry-details-modal').style.display = 'none';
};

window.openDataEntryFinishModal = (id) => {
  const form = document.getElementById('data-entry-finish-form');
  form.reset();
  form.dataset.entryId = id;
  document.getElementById('data-entry-finish-modal').style.display = 'flex';
};

window.downloadDataEntryFile = (id, type, byId = false) => {
  if (byId) {
    window.open(`${API_URL}/data-entries/files/${id}`, '_blank');
  } else {
    window.open(`${API_URL}/data-entries/${id}/file/${type}`, '_blank');
  }
};

window.returnDataEntry = async (id) => {
  if (!await showConfirm('Return this task to the team due to errors?')) return;
  try {
    const res = await fetch(`${API_URL}/data-entries/${id}/return`, { method: 'PATCH' });
    if (res.ok) {
      await fetchDataEntries(true);
      switchView('data-entry');
      showNotification('Task returned to team', 'info');
    }
  } catch (err) { 
    console.error("Return Data Entry Error:", err);
    showNotification('Failed to return task', 'error');
  }
};

window.toggleDataEntryTested = async (id) => {
  try {
    const res = await fetch(`${API_URL}/data-entries/${id}/toggle-tested`, { method: 'PATCH' });
    if (res.ok) {
      await fetchDataEntries(true);
      switchView('data-entry');
    }
  } catch (err) { console.error("Toggle Tested Error:", err); }
};

window.deleteDataEntry = async (id) => {
  if (!await showConfirm('Delete this task?')) return;
  try {
    const res = await fetch(`${API_URL}/data-entries/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchDataEntries(true);
      switchView('data-entry');
      showNotification('Task deleted', 'success');
    }
  } catch (err) { 
    console.error("Delete Data Entry Error:", err);
    showNotification('Failed to delete task', 'error');
  }
};

document.getElementById('close-de-add-modal').onclick = () => {
  document.getElementById('data-entry-add-modal').style.display = 'none';
};

document.getElementById('close-de-finish-modal').onclick = () => {
  document.getElementById('data-entry-finish-modal').style.display = 'none';
};

document.getElementById('de-customer-search').oninput = window.handleDataEntryCustomerSearch;

document.getElementById('data-entry-add-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  
  const payload = new FormData();
  payload.append('customer_name', document.getElementById('de-customer-name').value.trim());
  payload.append('agent_assigned', getCurrentAgent());
  payload.append('contact_number', document.getElementById('de-contact-number').value.trim());
  
  const fileInput = document.getElementById('de-initial-file');
  for (let i = 0; i < fileInput.files.length; i++) {
    payload.append('files', fileInput.files[i]);
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerText = 'Creating...';
    const res = await fetch(`${API_URL}/data-entries/`, { method: 'POST', body: payload });
    if (res.ok) {
      await fetchDataEntries(true);
      document.getElementById('data-entry-add-modal').style.display = 'none';
      switchView('data-entry');
    }
  } catch (err) { console.error("Create Data Entry Error:", err); }
  finally {
    submitBtn.disabled = false;
    submitBtn.innerText = 'Create Task';
  }
};

document.getElementById('data-entry-finish-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const id = form.dataset.entryId;
  
  const payload = new FormData();
  payload.append('agent_finished', getCurrentAgent());
  payload.append('system_tested', document.getElementById('de-finish-tested').checked ? 1 : 0);
  
  const fileInput = document.getElementById('de-final-file');
  for (let i = 0; i < fileInput.files.length; i++) {
    payload.append('files', fileInput.files[i]);
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerText = 'Completing...';
    const res = await fetch(`${API_URL}/data-entries/${id}/finish`, { method: 'POST', body: payload });
    if (res.ok) {
      await fetchDataEntries(true);
      document.getElementById('data-entry-finish-modal').style.display = 'none';
      switchView('data-entry');
    }
  } catch (err) { console.error("Finish Data Entry Error:", err); }
  finally {
    submitBtn.disabled = false;
    submitBtn.innerText = 'Complete Task';
  }
};

// --- Resource Code Window Functions ---
window.setResourceCodeTab = (tab) => {
  window.resourceCodeTab = tab;
  window.resourceCodeSearchQuery = '';
  switchView('resource-codes');
};

window.copyResourceCode = (id, btn) => {
  const rc = resourceCodes.find(r => r.id === id);
  if (!rc) return;
  navigator.clipboard.writeText(rc.code_content);
  const orig = btn.innerHTML;
  btn.innerHTML = '<i data-lucide="check" style="width:14px; color:#10b981;"></i> Copied';
  lucide.createIcons();
  setTimeout(() => { btn.innerHTML = orig; lucide.createIcons(); }, 2000);
};

window.openResourceCodeModal = (id = null) => {
  const form = document.getElementById('resource-code-form');
  const title = document.getElementById('resource-code-modal-title');
  form.reset();
  
  if (id) {
    const rc = resourceCodes.find(r => r.id === id);
    if (rc) {
      document.getElementById('rc-title').value = rc.title;
      document.getElementById('rc-tab').value = rc.tab_category;
      document.getElementById('rc-desc').value = rc.description || '';
      document.getElementById('rc-content').value = rc.code_content;
      form.dataset.editId = id;
      title.innerText = 'Edit Resource Code';
    }
  } else {
    document.getElementById('rc-tab').value = window.resourceCodeTab || 'Default';
    delete form.dataset.editId;
    title.innerText = 'Add Resource Code';
  }
  
  document.getElementById('resource-code-modal-overlay').style.display = 'flex';
};

document.getElementById('resource-code-form').onsubmit = async (e) => {
  e.preventDefault();
  const id = e.target.dataset.editId;
  const btn = e.target.querySelector('button[type="submit"]');
  
  const payload = {
    title: document.getElementById('rc-title').value.trim(),
    tab_category: document.getElementById('rc-tab').value,
    description: document.getElementById('rc-desc').value.trim(),
    code_content: document.getElementById('rc-content').value
  };

  try {
    btn.disabled = true;
    btn.innerText = 'Saving...';
    
    const url = id ? `${API_URL}/resource-codes/${id}` : `${API_URL}/resource-codes/`;
    const method = id ? 'PUT' : 'POST';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (res.ok) {
      await fetchResourceCodes(true);
      document.getElementById('resource-code-modal-overlay').style.display = 'none';
      switchView('resource-codes');
    }
  } catch (err) { console.error("Save Resource Code Error:", err); }
  finally {
    btn.disabled = false;
    btn.innerText = 'Save Resource Code';
  }
};

window.deleteResourceCode = async (id) => {
  if (!await showConfirm('Delete this resource code snippet?')) return;
  try {
    const res = await fetch(`${API_URL}/resource-codes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchResourceCodes(true);
      switchView('resource-codes');
      showNotification('Snippet deleted', 'success');
    }
  } catch (err) { 
    console.error("Delete Resource Code Error:", err);
    showNotification('Failed to delete snippet', 'error');
  }
};

window.handleCustomerFileSelect = (event) => {
  const file = event.target.files[0];
  if (file) {
    document.getElementById('import-file-name').innerText = file.name;
    document.getElementById('import-submit-btn').disabled = false;
  }
};

window.handleCustomerImport = async () => {
  const fileInput = document.getElementById('customer-import-file');
  const file = fileInput.files[0];
  if (!file) return;

  const btn = document.getElementById('import-submit-btn');
  const originalHtml = btn.innerHTML;
  
  const payload = new FormData();
  payload.append('file', file);

  try {
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin"></i> Processing...';
    lucide.createIcons();

    const res = await fetch(`${API_URL}/customers/import/`, {
      method: 'POST',
      body: payload
    });

    const data = await res.json();
    if (res.ok) {
      showNotification(data.message, 'success');
      fileInput.value = '';
      document.getElementById('import-file-name').innerText = 'Click to browse or drag and drop';
      btn.disabled = true;
      await fetchCustomers(true); // Refresh customer list
    } else {
      showNotification(data.detail || 'Import failed', 'error');
    }
  } catch (err) {
    console.error("Import Error:", err);
    showNotification('A network error occurred', 'error');
  } finally {
    btn.innerHTML = originalHtml;
    lucide.createIcons();
  }
};

// Periodic notification update (every minute)
setInterval(async () => {
  if (currentView !== 'data-entry') {
    await fetchDataEntries(true);
  }
}, 60000);

// --- Chat System ---
let chatSocket = null;
let chatMessagesList = [];
let isChatOpen = false;
window.activeReceiverId = null; // null means team chat
window.agents = [];
window.unreadMessages = {}; // { userId or 'global': count }

window.initChat = async () => {
  const chatToggle = document.getElementById('chat-toggle');
  const chatClose = document.getElementById('chat-close');
  const chatWindow = document.getElementById('chat-window');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  
  if (!chatToggle || !chatWindow) return;

  chatToggle.onclick = () => {
    isChatOpen = !isChatOpen;
    chatWindow.style.display = isChatOpen ? 'flex' : 'none';
    if (isChatOpen) {
      document.getElementById('chat-badge').style.display = 'none';
      chatInput.focus();
      scrollToBottom('chat-messages');
    }
  };

  chatClose.onclick = () => {
    isChatOpen = false;
    chatWindow.style.display = 'none';
  };

  chatForm.onsubmit = async (e) => {
    e.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;

    try {
      const response = await fetch(`${API_URL}/chat/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_id: currentUser ? currentUser.id : null,
          sender_name: getCurrentAgent(),
          message: message,
          receiver_id: window.activeReceiverId
        })
      });
      if (response.ok) {
        chatInput.value = '';
        const data = await response.json();
        if (!chatMessagesList.find(m => m.id === data.id)) {
          appendChatMessage(data);
        }
      }
    } catch (err) {
      console.error("Send Chat Error:", err);
    }
  };

  await fetchAgents();
  connectWebSocket();
  fetchChatHistory();
  requestNotificationPermission();
};

const requestNotificationPermission = () => {
  if ("Notification" in window) {
    Notification.requestPermission();
  }
};

const triggerSystemNotification = (data) => {
  if ("Notification" in window && Notification.permission === "granted") {
    const title = data.receiver_id === null ? `Team Chat: ${data.sender_name}` : `Message from ${data.sender_name}`;
    const options = {
      body: data.message,
      icon: '/favicon.ico', // Update if you have a specific icon
      tag: 'chat-notification',
      renotify: true
    };
    new Notification(title, options);
  }
};

const fetchAgents = async () => {
  try {
    const res = await fetch(`${API_URL}/users/`);
    if (res.ok) {
      window.agents = await res.json();
    }
  } catch (err) {
    console.error("Fetch Agents Error:", err);
  }
};

window.renderChatUserList = () => {
  const list = document.getElementById('chat-user-list');
  if (!list) return;

  let html = `
    <div class="chat-user-item ${window.activeReceiverId === null ? 'active' : ''}" onclick="window.selectChatUser(null, 'Team Global Chat')">
      <div class="user-avatar" style="background: var(--primary)">T</div>
      <div style="flex: 1">
        <div style="font-weight: 700; font-size: 0.9rem">Team Global Chat</div>
        <div style="font-size: 0.75rem; color: #10b981">Everyone</div>
      </div>
    </div>
  `;

  window.agents.forEach(agent => {
    if (currentUser && agent.id === currentUser.id) return;
    const unread = window.unreadMessages[agent.id] || 0;
    html += `
      <div class="chat-user-item ${window.activeReceiverId === agent.id ? 'active' : ''}" onclick="window.selectChatUser(${agent.id}, '${agent.full_name}')">
        <div class="user-avatar">${agent.full_name[0]}</div>
        <div style="flex: 1">
          <div style="font-weight: 700; font-size: 0.9rem">${agent.full_name}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted)">Agent</div>
        </div>
        ${unread > 0 ? `<div class="chat-unread-badge">${unread}</div>` : ''}
      </div>
    `;
  });

  list.innerHTML = html;
  lucide.createIcons();
};

window.selectChatUser = (userId, name) => {
  window.activeReceiverId = userId;
  // Clear unread for this user
  const key = userId === null ? 'global' : userId;
  window.unreadMessages[key] = 0;

  const nameEl = document.getElementById('active-chat-name');
  const iconEl = document.getElementById('active-chat-icon');
  if (nameEl) nameEl.innerText = name;
  if (iconEl) iconEl.innerHTML = userId === null ? '<i data-lucide="message-square"></i>' : '<i data-lucide="user"></i>';
  lucide.createIcons();
  
  window.renderChatUserList();
  fetchChatHistory();
};

const connectWebSocket = () => {
  const wsUrl = `${API_URL.replace('http', 'ws')}/ws/chat`;
  console.log("Attempting WebSocket connection to:", wsUrl);
  
  if (chatSocket) {
    chatSocket.close();
  }

  chatSocket = new WebSocket(wsUrl);
  let heartbeatInterval = null;

  chatSocket.onopen = () => {
    console.log("%c WebSocket Connected ", "background: #10b981; color: white; font-weight: bold");
    // Keep-alive heartbeat for Cloudflare/NAS
    heartbeatInterval = setInterval(() => {
      if (chatSocket.readyState === WebSocket.OPEN) {
        chatSocket.send("ping");
      }
    }, 30000);
  };

  chatSocket.onclose = (event) => {
    console.warn("WebSocket Disconnected:", event.reason, "Reconnecting in 3s...");
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    setTimeout(connectWebSocket, 3000);
  };

  chatSocket.onerror = (err) => {
    console.error("WebSocket Error:", err);
  };

  chatSocket.onmessage = (event) => {
    if (event.data === "pong") return; // Ignore heartbeat response
    
    const data = JSON.parse(event.data);
    console.log("Received Chat Message:", data);
    if (!currentUser) return;
    
    // Check if we already added this via optimistic update (compare by ID)
    if (chatMessagesList.find(m => String(m.id) === String(data.id))) {
      console.log("Ignoring duplicate message (already in list)");
      return;
    }
    
    // Check if this message belongs to the current open chat
    const isRelevant = (window.activeReceiverId === null && data.receiver_id === null) || 
                      (window.activeReceiverId !== null && 
                        ((String(data.sender_id) === String(currentUser.id) && String(data.receiver_id) === String(window.activeReceiverId)) || 
                         (String(data.sender_id) === String(window.activeReceiverId) && String(data.receiver_id) === String(currentUser.id))));
    
    if (isRelevant) {
      console.log("Message is relevant to current view, appending...");
      appendChatMessage(data);
    } else {
      console.log("Message is for a different chat, adding to history and updating badges");
      chatMessagesList.push(data);
      // Increment unread count for sidebar
      const key = data.receiver_id === null ? 'global' : data.sender_id;
      if (String(data.sender_id) !== String(currentUser.id)) {
        window.unreadMessages[key] = (window.unreadMessages[key] || 0) + 1;
        if (currentView === 'chat') renderChatUserList();
      }
    }

    // Notifications logic
    const isFromMe = String(data.sender_id) === String(currentUser.id);
    const isDirectMessage = String(data.receiver_id) === String(currentUser.id);
    const isGlobalMessage = data.receiver_id === null;

    if (!isFromMe && (isDirectMessage || isGlobalMessage)) {
      // 1. In-app Badge
      if (!isChatOpen || !isRelevant) {
        const badge = document.getElementById('chat-badge');
        if (badge) {
          badge.style.display = 'flex';
          const count = parseInt(badge.innerText || '0') + 1;
          badge.innerText = count;
        }
      }

      // 2. System Browser Notification
      if (document.hidden || !isChatOpen || !isRelevant) {
        triggerSystemNotification(data);
      }
    }
  };
};

const fetchChatHistory = async () => {
  try {
    let url = `${API_URL}/chat/`;
    const params = new URLSearchParams();
    if (window.activeReceiverId !== null) {
      params.append('sender_id', currentUser.id);
      params.append('receiver_id', window.activeReceiverId);
    }
    if (params.toString()) url += `?${params.toString()}`;

    const response = await fetch(url);
    if (response.ok) {
      chatMessagesList = await response.json();
      renderChatMessages();
    }
  } catch (err) {
    console.error("Fetch Chat History Error:", err);
  }
};

const renderChatMessages = () => {
  const container = document.getElementById('chat-messages');
  const fullContainer = document.getElementById('full-chat-messages');
  const html = chatMessagesList.map(msg => formatMessageHtml(msg)).join('');
  
  if (container) {
    container.innerHTML = html;
    scrollToBottom('chat-messages');
  }
  if (fullContainer) {
    fullContainer.innerHTML = html;
    scrollToBottom('full-chat-messages');
  }
};

const appendChatMessage = (msg) => {
  chatMessagesList.push(msg);
  const container = document.getElementById('chat-messages');
  const fullContainer = document.getElementById('full-chat-messages');
  const html = formatMessageHtml(msg);
  
  if (container) {
    container.insertAdjacentHTML('beforeend', html);
    scrollToBottom('chat-messages');
  }
  if (fullContainer) {
    fullContainer.insertAdjacentHTML('beforeend', html);
    scrollToBottom('full-chat-messages');
  }
};

const formatMessageHtml = (msg) => {
  const isMe = msg.sender_name === getCurrentAgent();
  return `
    <div class="message-bubble ${isMe ? 'message-sent' : 'message-received'}">
      <div class="message-info">
        <span style="font-weight: 700">${escapeHTML(msg.sender_name)}</span>
        <span>${new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div class="message-text">${escapeHTML(msg.message)}</div>
    </div>
  `;
};

const scrollToBottom = (id) => {
  const container = document.getElementById(id);
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
};

// Start App
(async () => {
  const loadingScreen = document.getElementById('loading-screen');
  loadingScreen.style.display = 'flex';
  
  if (!currentUser) {
    setTimeout(() => {
      loadingScreen.style.display = 'none';
      document.getElementById('login-screen').style.display = 'flex';
    }, 1200);
  } else {
    updateUserProfile();
    switchView('dashboard');
    window.initChat(); // Initialize Chat
    
    try {
      await loadQueries();
      await prefetchAll(); 
      setTimeout(() => {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
          loadingScreen.style.display = 'none';
          loadingScreen.style.opacity = '1';
        }, 500);
      }, 800);
    } catch (err) {
      console.error("Startup background load error:", err);
      loadingScreen.style.display = 'none';
    }
  }
})();

// Attach Data Entry listeners after view switch if needed, 
// but better to do it in switchView or here if they exist globally
if (document.getElementById('de-main-search')) {
  document.getElementById('de-main-search').oninput = window.handleDataEntryMainSearch;
  document.getElementById('de-main-search').value = window.dataEntrySearchQuery;
}

document.querySelectorAll('.de-category-btn').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.category === window.dataEntryFilter);
});
