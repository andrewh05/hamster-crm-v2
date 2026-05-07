import './style.css'

// API Configuration
const API_URL = 'https://api.learncodinglb.com';

// State Management
let customers = [];
let bugs = [];
let reports = [];
let currentUser = null;
let reportCustomerSearchTimer;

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

// Get the current logged-in user name from the UI
const getCurrentAgent = () => {
  return currentUser ? currentUser.full_name : 'System Agent';
};

// Login Handler
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    const errorEl = document.getElementById('login-error');

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      if (res.ok) {
        const data = await res.json();
        currentUser = data.user;
        document.getElementById('login-screen').style.display = 'none';
        
        // Update Profile UI
        const profileName = document.querySelector('.user-profile span');
        if (profileName) profileName.innerText = currentUser.full_name;
        
        await fetchData();
        switchView('dashboard');
      } else {
        errorEl.innerText = "Invalid username or password";
        errorEl.style.display = 'block';
      }
    } catch (err) {
      errorEl.innerText = "Connection error. Is the server running?";
      errorEl.style.display = 'block';
    }
  };
}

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
    const monthAdded = customers.filter(c => c.date && c.date.startsWith(thisMonth)).length;

    return `
    <div class="animate-fade-in">
      <div style="margin-bottom: 3rem">
        <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem">Welcome back, ${currentUser ? currentUser.full_name.split(' ')[0] : 'Agent'}!</h1>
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
                    <div class="customer-avatar">${cust.name ? cust.name[0] : '?'}</div>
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
              <th>Agent</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Date Logged</th>
              <th style="text-align: right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${bugs.length === 0 ? `<tr><td colspan="6" style="text-align: center; padding: 4rem; color: var(--text-muted)">No bugs reported yet. System is healthy!</td></tr>` : 
              bugs.map(bug => `
              <tr>
                <td>
                  <div style="font-weight: 600; margin-bottom: 0.25rem">${bug.title}</div>
                  <div style="font-size: 0.85rem; color: var(--text-muted); max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${bug.description}</div>
                </td>
                <td><div style="font-size: 0.9rem">${bug.agent_name || 'System'}</div></td>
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

      <div class="stats-grid report-stats" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 2.5rem">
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
        <div class="section-header">
          <div style="position: relative;">
            <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
            <input type="text" id="report-search" placeholder="Search reports..." value="${escapeHTML(query)}" style="padding-left: 40px; width: 320px;">
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Report</th>
              <th>Customer</th>
              <th>Written By</th>
              <th>Images</th>
              <th style="text-align: right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="5" style="text-align: center; padding: 4rem; color: var(--text-muted)">No reports found.</td></tr>` :
              filtered.map((report) => {
                const customer = report.customer || customers.find(c => c.id === report.customer_id) || {};
                const images = report.images || [];
                return `
                <tr>
                  <td>
                    <div style="font-weight: 600; margin-bottom: 0.35rem">${escapeHTML(report.title)}</div>
                    <div style="font-size: 0.78rem; color: var(--text-muted)">${formatDateTime(report.created_at)}</div>
                  </td>
                  <td>
                    <div style="font-weight: 500">${escapeHTML(customer.name || 'Unknown')}</div>
                    <div style="font-size: 0.85rem; color: var(--text-muted)">${escapeHTML(customer.company || '')}</div>
                  </td>
                  <td><div style="font-size: 0.9rem">${escapeHTML(report.written_by)}</div></td>
                  <td>
                    ${images.length === 0 ? '—' : `
                      <div style="display: flex; gap: 0.25rem">
                        ${images.slice(0, 3).map(img => `<img src="${API_URL}/reports/${report.id}/images/${img.id}" style="width: 30px; height: 30px; border-radius: 4px; object-fit: cover">`).join('')}
                        ${images.length > 3 ? `<span style="font-size: 0.75rem; align-self: center">+${images.length - 3}</span>` : ''}
                      </div>
                    `}
                  </td>
                  <td style="text-align: right">
                    <button class="action-plus-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); width: 34px; height: 34px;" title="Delete" onclick="window.deleteReport(${report.id})">
                      <i data-lucide="trash-2" style="width: 14px"></i>
                    </button>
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

  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.view === viewName);
  });

  const addBtn = document.getElementById('add-customer-btn');
  if (addBtn) addBtn.onclick = () => modal.style.display = 'flex';

  const searchInput = document.getElementById('customer-search');
  if (searchInput) {
    searchInput.oninput = (e) => {
      window.customerSearchQuery = e.target.value;
      switchView('customers');
      document.getElementById('customer-search').focus();
      document.getElementById('customer-search').setSelectionRange(e.target.value.length, e.target.value.length);
    };
  }

  const reportSearchInput = document.getElementById('report-search');
  if (reportSearchInput) {
    reportSearchInput.oninput = (e) => {
      window.reportSearchQuery = e.target.value;
      switchView('reports');
      document.getElementById('report-search').focus();
      document.getElementById('report-search').setSelectionRange(e.target.value.length, e.target.value.length);
    };
  }
};

// Initialization
document.querySelectorAll('.nav-link').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    switchView(link.dataset.view);
  };
});

window.openBugModal = () => {
  const bugModal = document.getElementById('bug-modal-overlay');
  const bugForm = document.getElementById('bug-form');
  if (bugModal && bugForm) {
    bugForm.reset();
    bugModal.setAttribute('style', 'display: flex !important; visibility: visible !important; opacity: 1 !important;');
  }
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
  if (confirm('Are you sure?')) {
    await fetch(`${API_URL}/bugs/${id}`, { method: 'DELETE' });
    await fetchData();
    switchView('bugs');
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
  if (confirm('Delete customer?')) {
    await fetch(`${API_URL}/customers/${id}`, { method: 'DELETE' });
    await fetchData();
    switchView(currentView);
  }
};

window.openReportModal = () => {
  const modal = document.getElementById('report-modal-overlay');
  const form = document.getElementById('report-form');
  form.reset();
  document.getElementById('report-written-by').value = getCurrentAgent();
  modal.style.display = 'flex';
};

document.getElementById('close-modal').onclick = () => modal.style.display = 'none';
document.getElementById('close-bug-modal').onclick = () => document.getElementById('bug-modal-overlay').style.display = 'none';
document.getElementById('close-report-modal').onclick = () => document.getElementById('report-modal-overlay').style.display = 'none';

window.handleReportCustomerSearch = () => {
  const query = document.getElementById('report-customer-search').value.trim();
  const matches = customers.filter(c => customerMatchesQuery(c, query)).slice(0, 5);
  const container = document.getElementById('report-customer-matches');
  container.innerHTML = matches.map(c => `<button type="button" class="report-customer-option" onclick="window.selectReportCustomer(${c.id})">${c.name} (${c.company || '—'})</button>`).join('');
};

window.selectReportCustomer = (id) => {
  const c = customers.find(x => x.id === id);
  document.getElementById('report-form').dataset.customerId = id;
  document.getElementById('report-customer-search').value = c.name;
  document.getElementById('report-customer-matches').innerHTML = '';
};

document.getElementById('report-customer-search').oninput = window.handleReportCustomerSearch;

document.getElementById('report-form').onsubmit = async (e) => {
  e.preventDefault();
  const cid = e.target.dataset.customerId;
  if (!cid) return alert('Select customer');
  const fd = new FormData();
  fd.append('customer_id', cid);
  fd.append('written_by', document.getElementById('report-written-by').value);
  fd.append('title', document.getElementById('report-title').value);
  fd.append('description', document.getElementById('report-desc').value);
  fd.append('troubleshooting', document.getElementById('report-troubleshooting').value);
  Array.from(document.getElementById('report-images').files).forEach(f => fd.append('images', f));

  await fetch(`${API_URL}/reports/`, { method: 'POST', body: fd });
  await fetchData();
  document.getElementById('report-modal-overlay').style.display = 'none';
  switchView('reports');
};

document.getElementById('bug-form').onsubmit = async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('bug-title').value,
    agent_name: getCurrentAgent(),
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

// Set default user for auto-login
currentUser = { username: 'andrew', full_name: 'Andrew Pos' };

// Start App
fetchData().then(() => {
  switchView('dashboard');
  lucide.createIcons();
});
