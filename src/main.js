import './style.css'

// State Management
let customers = JSON.parse(localStorage.getItem('hamster_customers')) || [
  { id: 1715097600000, name: 'ZREIK SAMER', email: 'chezsamerlavage@Yopougon.com', company: 'CHEZ SAMER', phone: '0505636814', location: 'Yopougon', telegram: '@zreik_samer', anydesk: '998 776 554', date: new Date().toISOString().split('T')[0] },
  { id: 1, name: 'Alex Rivera', email: 'alex@rivera.io', company: 'Rivera Tech', phone: '+1 234 567 890', location: 'San Francisco, CA', telegram: '', anydesk: '', date: '2024-05-01' },
  { id: 2, name: 'Sarah Chen', email: 'sarah.c@tech.com', company: 'Cloud Dynamics', phone: '+1 987 654 321', location: 'Toronto, Canada', telegram: '', anydesk: '', date: '2024-05-03' },
  { id: 3, name: 'Marcus Wright', email: 'm.wright@design.co', company: 'Wright Design', phone: '+1 555 444 333', location: 'London, UK', telegram: '', anydesk: '', date: '2024-04-28' },
  { id: 5, name: 'Elena Gomez', email: 'elena@gomez.net', company: 'Gomez Global', phone: '+1 111 222 333', location: 'Madrid, Spain', telegram: '', anydesk: '', date: '2024-04-15' },
];

// Ensure ZREIK SAMER is present for the demo
if (!customers.find(c => c.name === 'ZREIK SAMER')) {
  customers.unshift({ id: 1715097600000, name: 'ZREIK SAMER', email: 'chezsamerlavage@Yopougon.com', company: 'CHEZ SAMER', phone: '0505636814', location: 'Yopougon', telegram: '@zreik_samer', anydesk: '998 776 554', date: new Date().toISOString().split('T')[0] });
  localStorage.setItem('hamster_customers', JSON.stringify(customers));
}

const saveToLocal = () => {
  localStorage.setItem('hamster_customers', JSON.stringify(customers));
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
    const filtered = customers.filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.company.toLowerCase().includes(query.toLowerCase()) ||
      c.email.toLowerCase().includes(query.toLowerCase()) ||
      (c.location && c.location.toLowerCase().includes(query.toLowerCase())) ||
      (c.phone && c.phone.toLowerCase().includes(query.toLowerCase()))
    );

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
  deals: () => `<div class="animate-fade-in"><h1>Deals</h1><p style="color: var(--text-muted)">Pipeline management coming soon...</p></div>`,
  reports: () => `<div class="animate-fade-in"><h1>Reports</h1><p style="color: var(--text-muted)">Advanced analytics coming soon...</p></div>`,
  settings: () => `<div class="animate-fade-in"><h1>Settings</h1><p style="color: var(--text-muted)">Platform configuration coming soon...</p></div>`,
};

// Navigation
const switchView = (viewName) => {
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
      const filtered = customers.filter(c =>
        c.name.toLowerCase().includes(window.customerSearchQuery.toLowerCase()) ||
        c.company.toLowerCase().includes(window.customerSearchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(window.customerSearchQuery.toLowerCase()) ||
        (c.location && c.location.toLowerCase().includes(window.customerSearchQuery.toLowerCase())) ||
        (c.phone && c.phone.toLowerCase().includes(window.customerSearchQuery.toLowerCase()))
      );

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

customerForm.onsubmit = (e) => {
  e.preventDefault();
  const editingId = customerForm.dataset.editingId;

  const customerData = {
    name: document.getElementById('cust-name').value,
    email: document.getElementById('cust-email').value,
    company: document.getElementById('cust-company').value,
    phone: document.getElementById('cust-phone').value,
    location: document.getElementById('cust-location').value,
  };

  if (editingId) {
    const index = customers.findIndex(c => c.id == editingId);
    if (index !== -1) {
      customers[index] = { ...customers[index], ...customerData };
    }
    delete customerForm.dataset.editingId;
  } else {
    const newCust = {
      id: Date.now(),
      ...customerData,
      date: new Date().toISOString().split('T')[0]
    };
    customers.unshift(newCust);
  }

  saveToLocal();
  modal.style.display = 'none';
  customerForm.reset();
  document.querySelector('#customer-modal h2').innerText = 'Add New Customer';

  // Refresh current view
  const activeView = document.querySelector('.nav-link.active').dataset.view;
  switchView(activeView);
};

// Exposed functions for HTML onclicks
window.deleteCustomer = (id) => {
  if (confirm('Are you sure you want to delete this customer?')) {
    customers = customers.filter(c => c.id !== id);
    saveToLocal();
    const activeView = document.querySelector('.nav-link.active').dataset.view;
    switchView(activeView);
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
document.getElementById('advanced-form').onsubmit = (e) => {
  e.preventDefault();
  const id = parseInt(e.target.dataset.editingId);
  const custIndex = customers.findIndex(c => c.id === id);

  if (custIndex !== -1) {
    const anydeskInputs = document.querySelectorAll('.adv-anydesk-val');
    const anydesks = Array.from(anydeskInputs).map(input => input.value).filter(val => val.trim() !== '');

    customers[custIndex] = {
      ...customers[custIndex],
      telegram: document.getElementById('adv-telegram').value,
      chatid: document.getElementById('adv-chatid').value,
      webpass: document.getElementById('adv-webpass').value,
      anydesks: anydesks,
      anydesk: anydesks[0] || '', // Keep legacy single field for compat
    };
    saveToLocal();
    renderView();
    document.getElementById('advanced-modal-overlay').style.display = 'none';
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

document.getElementById('close-adv-modal').onclick = () => {
  document.getElementById('advanced-modal-overlay').style.display = 'none';
};

// Close menus when clicking outside
window.addEventListener('click', () => {
  document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
});

// Start App
switchView('dashboard');
