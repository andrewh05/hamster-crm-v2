import './style.css'

// API Configuration
const API_URL = 'https://api.learncodinglb.com';

// State Management
let customers = [];
let bugs = [];
let reports = [];
let reportCustomerSearchTimer;
const CURRENT_USER = 'Andrew Doe';

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
}[char]));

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

const fetchData = async () => {
  try {
    const custRes = await fetch(`${API_URL}/customers/`);
    customers = await custRes.json();
    
    const bugRes = await fetch(`${API_URL}/bugs/`);
    bugs = await bugRes.json();

    const reportRes = await fetch(`${API_URL}/reports/`);
    reports = await reportRes.json();
  } catch (err) {
    console.error("API Error:", err);
  }
}

const syncData = async () => {
  await fetchData();
  switchView(currentView);
}

// DOM Elements
const viewContainer = document.getElementById('view-container');
const modal = document.getElementById('customer-modal');
const customerForm = document.getElementById('customer-form');

// Views
const views = {
  dashboard: () => {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = today.substring(0, 7);

    const todayAdded = customers.filter(c => c.date === today).length;
    const monthAdded = customers.filter(c => c.date.startsWith(thisMonth)).length;

    return `
    <div class="animate-fade-in">
      <div style="margin-bottom: 3rem">
        <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Welcome back, Andrew!</h1>
        <p style="color: var(--text-muted)">Here's what's happening with your customers today.</p>
      </div>
      
      <div class="stats-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 2.5rem">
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
                    <div class="customer-avatar">${cust.name[0]}</div>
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
                <td><div style="font-weight: 500">${cust.company || '—'}</div></td>
                <td><div style="font-size: 0.9rem; color: var(--text-muted)">${cust.location || '—'}</div></td>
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
  `;
  },
  customers: () => {
    const query = window.customerSearchQuery || '';
    const filtered = customers.filter(c => !query.trim() || customerMatchesQuery(c, query));

    return `
    <div class="animate-fade-in">
      <div class="section-header">
        <h1>Customers</h1>
        <div style="display: flex; gap: 1rem; align-items: center;">
          <div style="position: relative;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="customer-search" placeholder="Search customers..." value="${query}" style="padding-left: 40px; width: 300px;">
          </div>
          <button class="btn-primary" id="add-customer-btn">
            <i data-lucide="plus"></i> Add Customer
          </button>
        </div>
      </div>
      
      <div class="section-card">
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
          <tbody id="customer-table-body">
            ${filtered.map(cust => `
              <tr>
                <td>
                  <div class="customer-info">
                    <div class="customer-avatar">${cust.name[0]}</div>
                    <div style="font-weight: 600">${cust.name}</div>
                  </div>
                </td>
                <td>
                  <div style="display: flex; align-items: center; gap: 0.5rem">
                    <div style="font-size: 0.9rem; color: var(--text-muted)">${cust.email}</div>
                    <button class="copy-btn" onclick="window.copyToClipboard('${cust.email}', this)">
                      <i data-lucide="copy" style="width: 14px"></i>
                    </button>
                  </div>
                </td>
                <td><div style="font-weight: 500">${cust.company || '—'}</div></td>
                <td><div style="font-size: 0.9rem">${cust.location || '—'}</div></td>
                <td>
                  <div style="display: flex; align-items: center; gap: 0.5rem">
                    <div style="font-size: 0.9rem">${cust.phone || '—'}</div>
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
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  },
  bugs: () => {
    return `
    <div class="animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3rem">
        <div>
          <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Bug Tracking</h1>
          <p style="color: var(--text-muted)">Monitor and resolve system issues and technical glitches.</p>
        </div>
        <button class="btn-primary" onclick="window.openBugModal()">
          <i data-lucide="bug"></i> Report New Bug
        </button>
      </div>

      <div class="section-card">
        <table>
          <thead>
            <tr>
              <th>Bug Details</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Date Logged</th>
              <th style="text-align: right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${bugs.length === 0 ? `<tr><td colspan="5" style="text-align: center; padding: 4rem; color: var(--text-muted)">No bugs reported yet. System is healthy!</td></tr>` : 
              bugs.map(bug => `
              <tr>
                <td>
                  <div style="font-weight: 600; margin-bottom: 0.25rem">${bug.title}</div>
                  <div style="font-size: 0.85rem; color: var(--text-muted); max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${bug.description}</div>
                </td>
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
                  ">${bug.severity}</span>
                </td>
                <td>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem">
                    <div style="width: 8px; height: 8px; border-radius: 50%; background: ${bug.status === 'Solved' ? '#10b981' : '#ef4444'}"></div>
                    <span style="color: ${bug.status === 'Solved' ? '#10b981' : '#ef4444'}; font-weight: 500">${bug.status}</span>
                  </div>
                </td>
                <td><div style="font-size: 0.9rem; color: var(--text-muted)">${bug.date}</div></td>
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
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
    `;
  },
  reports: () => {
    const query = window.reportSearchQuery || '';
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = reports.filter((report) => {
      if (!normalizedQuery) return true;
      const customer = report.customer || customers.find(c => c.id === report.customer_id) || {};
      const searchable = [
        report.id,
        report.title,
        report.description,
        report.troubleshooting,
        report.written_by,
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
    const customerCount = new Set(reports.map(report => report.customer_id)).size;
    const reportsWithImages = reports.filter(report => (report.images || []).length > 0).length;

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

      <div class="stats-grid report-stats">
        <div class="stat-card">
          <div class="stat-label">Total Reports</div>
          <div class="stat-value">${reports.length}</div>
          <div class="stat-trend trend-up"><i data-lucide="files"></i> Logged records</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Customers Covered</div>
          <div class="stat-value">${customerCount}</div>
          <div class="stat-trend trend-up"><i data-lucide="users"></i> Linked customers</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">With Images</div>
          <div class="stat-value">${reportsWithImages}</div>
          <div class="stat-trend trend-up"><i data-lucide="image"></i> Attached evidence</div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header report-table-header">
          <div>
            <h2 style="margin-bottom: 0.25rem">Customer Reports</h2>
            <p style="color: var(--text-muted); font-size: 0.875rem">Search includes report fields and every customer field.</p>
          </div>
          <div style="position: relative;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="report-search" placeholder="Search reports or customers..." value="${escapeHTML(query)}" style="padding-left: 40px; width: 320px;">
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Report</th>
              <th>Customer</th>
              <th>Written By</th>
              <th>Troubleshooting</th>
              <th>Images</th>
              <th style="text-align: right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="6" style="text-align: center; padding: 4rem; color: var(--text-muted)">No reports found.</td></tr>` :
              filtered.map((report) => {
                const customer = report.customer || customers.find(c => c.id === report.customer_id) || {};
                const images = report.images || [];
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
                    ${images.length === 0 ? `<span style="color: var(--text-muted); font-size: 0.85rem">No images</span>` : `
                      <div class="report-image-strip">
                        ${images.slice(0, 4).map(image => `
                          <button class="report-image-btn" onclick="window.openReportImage(${report.id}, ${image.id})" title="${escapeHTML(image.filename || 'Open image')}">
                            <img src="${API_URL}/reports/${report.id}/images/${image.id}" alt="${escapeHTML(image.filename || 'Report image')}">
                          </button>
                        `).join('')}
                        ${images.length > 4 ? `<span class="report-image-count">+${images.length - 4}</span>` : ''}
                      </div>
                    `}
                  </td>
                  <td>
                    <div style="display: flex; gap: 0.5rem; justify-content: flex-end">
                      <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 34px; height: 34px;" title="Delete" onclick="window.deleteReport(${report.id})">
                        <i data-lucide="trash-2" style="width: 14px"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `}).join('')}
          </tbody>
        </table>
      </div>
    </div>
    `;
  },
  settings: () => `<div class="animate-fade-in"><h1>Settings</h1><p style="color: var(--text-muted)">Platform configuration coming soon...</p></div>`,
};

// Navigation
let currentView = 'dashboard';
const switchView = (viewName) => {
  currentView = viewName;
  viewContainer.innerHTML = views[viewName]();
  lucide.createIcons();

  // Update active link
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.view === viewName);
  });

  // Re-attach listeners for dynamically created buttons
  const addBtn = document.getElementById('add-customer-btn');
  if (addBtn) {
    addBtn.onclick = () => modal.style.display = 'flex';
  }

  // Search functionality
  const searchInput = document.getElementById('customer-search');
  if (searchInput) {
    searchInput.oninput = (e) => {
      window.customerSearchQuery = e.target.value;
      const filtered = customers.filter(c => !window.customerSearchQuery.trim() || customerMatchesQuery(c, window.customerSearchQuery));

      const tbody = document.getElementById('customer-table-body');
      tbody.innerHTML = filtered.map(cust => `
        <tr>
          <td>
            <div class="customer-info">
              <div class="customer-avatar">${cust.name[0]}</div>
              <div style="font-weight: 600">${cust.name}</div>
            </div>
          </td>
          <td>
            <div style="display: flex; align-items: center; gap: 0.5rem">
              <div style="font-size: 0.9rem; color: var(--text-muted)">${cust.email}</div>
              <button class="copy-btn" onclick="window.copyToClipboard('${cust.email}', this)">
                <i data-lucide="copy" style="width: 14px"></i>
              </button>
            </div>
          </td>
          <td><div style="font-weight: 500">${cust.company || '—'}</div></td>
          <td><div style="font-size: 0.9rem">${cust.location || '—'}</div></td>
          <td>
            <div style="display: flex; align-items: center; gap: 0.5rem">
              <div style="font-size: 0.9rem">${cust.phone || '—'}</div>
              ${cust.phone ? `
              <button class="copy-btn" onclick="window.copyToClipboard('${cust.phone}', this)">
                <i data-lucide="copy" style="width: 14px"></i>
              </button>` : ''}
            </div>
          </td>
          <td>
            <div class="action-menu-container" style="display: flex; gap: 0.35rem; align-items: center;">
              <button class="action-plus-btn" style="background: var(--glass-hover); color: var(--text-main); box-shadow: none; border: 1px solid var(--glass-border);" title="Copy Full Info" onclick="window.copyFullInfo(${cust.id}, this)">
                <i data-lucide="clipboard-list" style="width: 16px"></i>
              </button>
              <button class="action-plus-btn" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.2); box-shadow: none;" title="Web Credentials" onclick="window.copyWebCredentials(${cust.id}, this)">
                <i data-lucide="globe" style="width: 16px"></i>
              </button>
              <button class="action-plus-btn" onclick="window.toggleActionMenu(event, ${cust.id})">
                <i data-lucide="plus"></i>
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
      lucide.createIcons();
    };
    searchInput.focus();
    // Move cursor to end
    searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
  }

  const reportSearchInput = document.getElementById('report-search');
  if (reportSearchInput) {
    reportSearchInput.oninput = (e) => {
      window.reportSearchQuery = e.target.value;
      switchView('reports');
    };
    reportSearchInput.focus();
    reportSearchInput.setSelectionRange(reportSearchInput.value.length, reportSearchInput.value.length);
  }
};

// Initialization
document.querySelectorAll('.nav-link').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    switchView(link.dataset.view);
  };
});

// Modal Logic
document.getElementById('close-modal').onclick = () => modal.style.display = 'none';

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
    if (editingId) {
      const cust = customers.find(c => c.id == editingId);
      const payload = { 
        ...cust, 
        ...customerData,
        anydesks: cust.anydesks || []
      };
      
      await fetch(`${API_URL}/customers/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      delete customerForm.dataset.editingId;
    } else {
      const payload = { 
        ...customerData, 
        id: Date.now(),
        telegram: "",
        chatid: "",
        webpass: "12345678",
        anydesks: []
      };
      
      const response = await fetch(`${API_URL}/customers/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
      }
    }
    
    await fetchData();
    modal.style.display = 'none';
    customerForm.reset();
    document.querySelector('#customer-modal h2').innerText = 'Add New Customer';
    switchView(currentView);
  } catch (err) {
    console.error("Save Error:", err);
  }
};

// Exposed functions for HTML onclicks
window.deleteCustomer = async (id) => {
  if (confirm('Are you sure you want to delete this customer?')) {
    try {
      await fetch(`${API_URL}/customers/${id}`, { method: 'DELETE' });
      await fetchData();
      switchView(currentView);
    } catch (err) {
      console.error("Delete Error:", err);
    }
  }
};

window.copyToClipboard = (text, element) => {
  navigator.clipboard.writeText(text).then(() => {
    const originalContent = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 14px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => {
      element.innerHTML = originalContent;
      lucide.createIcons();
    }, 2000);
  });
};

window.copyFullInfo = (id, element) => {
  const cust = customers.find(c => c.id === id);
  if (!cust) return;

  let text = `${cust.name}\n${cust.company || '—'}\n${cust.location || '—'}\n${cust.phone || '—'}\n${cust.email}`;

  if (cust.telegram || cust.chatid) {
    text += `\nTelegram: ${cust.telegram || '—'} (${cust.chatid || 'No Chat ID'})`;
  }

  const anydesks = cust.anydesks || (cust.anydesk ? [cust.anydesk] : []);
  if (anydesks.length > 0) {
    text += `\nAnyDesk: ${anydesks.join(' / ')}`;
  }

  navigator.clipboard.writeText(text).then(() => {
    const originalContent = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 18px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => {
      element.innerHTML = originalContent;
      lucide.createIcons();
    }, 2000);
  });
};

window.editCustomer = (id) => {
  const cust = customers.find(c => c.id === id);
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

window.openMaps = (location) => {
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`, '_blank');
};

window.toggleActionMenu = (event, id) => {
  event.stopPropagation();
  const menus = document.querySelectorAll('.action-dropdown');
  menus.forEach(m => {
    if (m.id !== `menu-${id}`) m.classList.remove('active');
  });

  const menu = document.getElementById(`menu-${id}`);
  menu.classList.toggle('active');
};

window.setAdvancedInfo = (id) => {
  const cust = customers.find(c => c.id === id);
  if (!cust) return;

  const advModal = document.getElementById('advanced-modal-overlay');
  const advForm = document.getElementById('advanced-form');
  const advTitle = document.getElementById('adv-modal-title');
  const anydeskList = document.getElementById('anydesk-list');

  advTitle.innerText = `Advanced Info: ${cust.name}`;
  document.getElementById('adv-telegram').value = cust.telegram || '';
  document.getElementById('adv-chatid').value = cust.chatid || '';
  document.getElementById('adv-webpass').value = cust.webpass || '12345678';

  // Clear and render AnyDesk inputs
  anydeskList.innerHTML = '';
  const anydesks = cust.anydesks || (cust.anydesk ? [cust.anydesk] : []);
  if (anydesks.length === 0) {
    window.addAnyDeskInput('');
  } else {
    anydesks.forEach(val => window.addAnyDeskInput(val));
  }

  advForm.dataset.editingId = id;
  advModal.style.display = 'flex';
};

window.addAnyDeskInput = (value = '') => {
  const container = document.getElementById('anydesk-list');
  const div = document.createElement('div');
  div.className = 'anydesk-input-row';
  div.style.display = 'flex';
  div.style.gap = '0.75rem';
  div.style.alignItems = 'center';
  div.innerHTML = `
    <input type="text" class="adv-anydesk-val" value="${value}" placeholder="123 456 789" style="flex: 1">
    <button type="button" onclick="this.parentElement.remove()" style="background: rgba(239, 68, 68, 0.15); color: #ff4d4d; border: 1px solid rgba(239, 68, 68, 0.2); width: 38px; height: 38px; border-radius: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s">
      <i data-lucide="x" style="width: 16px"></i>
    </button>
  `;
  container.appendChild(div);
  lucide.createIcons();
};

document.getElementById('add-anydesk-btn').onclick = () => window.addAnyDeskInput();

// Advanced Form Handler
document.getElementById('advanced-form').onsubmit = async (e) => {
  e.preventDefault();
  const id = parseInt(e.target.dataset.editingId);
  const cust = customers.find(c => c.id === id);

  if (cust) {
    const anydeskInputs = document.querySelectorAll('.adv-anydesk-val');
    const anydesks = Array.from(anydeskInputs).map(input => input.value).filter(val => val.trim() !== '');

    const payload = {
      ...cust,
      telegram: document.getElementById('adv-telegram').value,
      chatid: document.getElementById('adv-chatid').value,
      webpass: document.getElementById('adv-webpass').value,
      anydesks: anydesks,
    };

    try {
      await fetch(`${API_URL}/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      await fetchData();
      switchView(currentView);
      document.getElementById('advanced-modal-overlay').style.display = 'none';
    } catch (err) {
      console.error("Advanced Update Error:", err);
    }
  }
};

window.copyWebCredentials = (id, element) => {
  const cust = customers.find(c => c.id === id);
  if (!cust) return;

  const text = `WEB-APP:

Link: https://hamsterpos.menu/login

Email: ${cust.email}

Password: ${cust.webpass || '12345678'}`;

  navigator.clipboard.writeText(text).then(() => {
    const originalContent = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 16px; color: var(--primary)"></i> Copied!';
    lucide.createIcons();
    setTimeout(() => {
      element.innerHTML = originalContent;
      lucide.createIcons();
    }, 1500);
  });
};

window.copyWebCredentials = (id, element) => {
  const cust = customers.find(c => c.id === id);
  if (!cust) return;

  const text = `WEB-APP Cridential:\n\nLink: https://hamsterpos.menu/login\n\nEmail: ${cust.email}\n\nPassword: ${cust.webpass || '12345678'}`;

  navigator.clipboard.writeText(text).then(() => {
    const originalContent = element.innerHTML;
    element.innerHTML = '<i data-lucide="check" style="width: 16px; color: var(--primary)"></i>';
    lucide.createIcons();
    setTimeout(() => {
      element.innerHTML = originalContent;
      lucide.createIcons();
    }, 1500);
  });
};

// Customer Reports Functions
window.openReportModal = () => {
  const reportModal = document.getElementById('report-modal-overlay');
  const reportForm = document.getElementById('report-form');
  reportForm.reset();
  delete reportForm.dataset.customerId;
  document.getElementById('report-written-by').value = CURRENT_USER;
  document.getElementById('report-selected-customer').innerHTML = '';
  document.getElementById('report-customer-matches').innerHTML = '';
  document.getElementById('report-image-preview').innerHTML = '';
  document.getElementById('report-upload-summary').innerText = 'PNG, JPG, or screenshots';
  reportModal.style.display = 'flex';
  lucide.createIcons();
  document.getElementById('report-customer-search').focus();
};

window.renderReportCustomerMatches = (matches) => {
  const container = document.getElementById('report-customer-matches');
  const form = document.getElementById('report-form');
  if (!container) return;

  if (!matches.length) {
    container.innerHTML = '<div class="report-customer-empty">No matching customers.</div>';
    return;
  }

  container.innerHTML = matches.slice(0, 8).map(customer => `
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

window.selectReportCustomer = (id) => {
  const customer = customers.find(c => c.id === id);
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
      window.renderReportCustomerMatches(matches);
    } catch (err) {
      const matches = customers.filter(customer => customerMatchesQuery(customer, query)).slice(0, 8);
      window.renderReportCustomerMatches(matches);
    }
  }, 180);
};

window.previewReportImages = () => {
  const input = document.getElementById('report-images');
  const preview = document.getElementById('report-image-preview');
  const summary = document.getElementById('report-upload-summary');
  const files = Array.from(input.files || []);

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

window.deleteReport = async (id) => {
  if (confirm('Are you sure you want to delete this customer report?')) {
    try {
      await fetch(`${API_URL}/reports/${id}`, { method: 'DELETE' });
      await fetchData();
      switchView('reports');
    } catch (err) {
      console.error("Delete Report Error:", err);
    }
  }
};

// Bug Tracking Functions
window.openBugModal = () => {
  const bugModal = document.getElementById('bug-modal-overlay');
  const bugForm = document.getElementById('bug-form');
  bugForm.reset();
  bugModal.style.display = 'flex';
};

window.toggleBugStatus = async (id) => {
  const bug = bugs.find(b => b.id === id);
  if (bug) {
    const newStatus = bug.status === 'Solved' ? 'Open' : 'Solved';
    await fetch(`${API_URL}/bugs/${id}/status?status=${newStatus}`, { method: 'PATCH' });
    await fetchData();
    switchView('bugs');
  }
};

window.deleteBug = async (id) => {
  if (confirm('Are you sure you want to delete this bug report?')) {
    try {
      await fetch(`${API_URL}/bugs/${id}`, { method: 'DELETE' });
      await fetchData();
      switchView('bugs');
    } catch (err) {
      console.error("Delete Bug Error:", err);
    }
  }
};

// Event Listeners for Modals
window.addEventListener('click', (e) => {
  const advModal = document.getElementById('advanced-modal-overlay');
  const bugModal = document.getElementById('bug-modal-overlay');
  const custModal = document.getElementById('customer-modal');
  const reportModal = document.getElementById('report-modal-overlay');
  
  if (e.target === advModal) advModal.style.display = 'none';
  if (e.target === bugModal) bugModal.style.display = 'none';
  if (e.target === custModal) custModal.style.display = 'none';
  if (e.target === reportModal) reportModal.style.display = 'none';
});

document.getElementById('close-adv-modal').onclick = () => {
  document.getElementById('advanced-modal-overlay').style.display = 'none';
};

document.getElementById('close-bug-modal').onclick = () => {
  document.getElementById('bug-modal-overlay').style.display = 'none';
};

document.getElementById('close-report-modal').onclick = () => {
  document.getElementById('report-modal-overlay').style.display = 'none';
};

document.getElementById('report-customer-search').oninput = window.handleReportCustomerSearch;
document.getElementById('report-images').onchange = window.previewReportImages;

document.getElementById('report-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const customerId = form.dataset.customerId;

  if (!customerId) {
    document.getElementById('report-customer-matches').innerHTML = '<div class="report-customer-empty">Select a customer from the search results first.</div>';
    return;
  }

  const payload = new FormData();
  payload.append('customer_id', customerId);
  payload.append('written_by', document.getElementById('report-written-by').value);
  payload.append('title', document.getElementById('report-title').value);
  payload.append('description', document.getElementById('report-desc').value);
  payload.append('troubleshooting', document.getElementById('report-troubleshooting').value);

  Array.from(document.getElementById('report-images').files || []).forEach((file) => {
    payload.append('images', file);
  });

  try {
    const response = await fetch(`${API_URL}/reports/`, {
      method: 'POST',
      body: payload,
    });
    if (!response.ok) throw new Error(await response.text());

    await fetchData();
    document.getElementById('report-modal-overlay').style.display = 'none';
    switchView('reports');
  } catch (err) {
    console.error("Save Report Error:", err);
  }
};

document.getElementById('bug-form').onsubmit = async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('bug-title').value,
    description: document.getElementById('bug-desc').value,
    severity: document.getElementById('bug-severity').value,
  };
  
  await fetch(`${API_URL}/bugs/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  await fetchData();
  document.getElementById('bug-modal-overlay').style.display = 'none';
  switchView('bugs');
};

// Start App
fetchData().then(() => switchView('dashboard'));
