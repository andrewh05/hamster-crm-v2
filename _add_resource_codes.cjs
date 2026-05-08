const fs = require('fs');

// ============================================
// 1. Add ResourceCode model to models.py
// ============================================
let models = fs.readFileSync('backend/models.py', 'utf8');
const resourceCodeModel = `
class ResourceCode(Base):
    __tablename__ = "resource_codes"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    code_content = Column(Text, nullable=False)
    tab_category = Column(String(100), default="Default") # Default, Custom, Customer Custom
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
`;
if (!models.includes('__tablename__ = "resource_codes"')) {
  models = models.trimEnd() + '\n' + resourceCodeModel + '\n';
  fs.writeFileSync('backend/models.py', models, 'utf8');
  console.log('✅ models.py updated');
}

// ============================================
// 2. Add ResourceCode schemas to schemas.py
// ============================================
let schemas = fs.readFileSync('backend/schemas.py', 'utf8');
const resourceCodeSchemas = `
class ResourceCodeBase(BaseModel):
    title: str
    description: Optional[str] = None
    code_content: str
    tab_category: str = "Default"

class ResourceCodeCreate(ResourceCodeBase):
    pass

class ResourceCode(ResourceCodeBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
`;
if (!schemas.includes('class ResourceCodeBase')) {
  schemas = schemas.trimEnd() + '\n' + resourceCodeSchemas + '\n';
  fs.writeFileSync('backend/schemas.py', schemas, 'utf8');
  console.log('✅ schemas.py updated');
}

// ============================================
// 3. Add ResourceCode endpoints to main.py
// ============================================
let mainPy = fs.readFileSync('backend/main.py', 'utf8');

const ensureResourceCodesSchema = `
def ensure_resource_codes_schema():
    inspector = inspect(engine)
    if "resource_codes" not in inspector.get_table_names():
        models.ResourceCode.__table__.create(bind=engine, checkfirst=True)
        return

    existing_columns = {column["name"] for column in inspector.get_columns("resource_codes")}
    column_statements = {
        "title": "ALTER TABLE resource_codes ADD COLUMN title VARCHAR(255) NOT NULL DEFAULT ''",
        "description": "ALTER TABLE resource_codes ADD COLUMN description TEXT NULL",
        "code_content": "ALTER TABLE resource_codes ADD COLUMN code_content TEXT NOT NULL",
        "tab_category": "ALTER TABLE resource_codes ADD COLUMN tab_category VARCHAR(100) NULL DEFAULT 'Default'",
        "created_at": "ALTER TABLE resource_codes ADD COLUMN created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
        "updated_at": "ALTER TABLE resource_codes ADD COLUMN updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
    }

    with engine.begin() as connection:
        for column_name, statement in column_statements.items():
            if column_name not in existing_columns:
                connection.execute(text(statement))
`;

if (!mainPy.includes('def ensure_resource_codes_schema():')) {
  mainPy = mainPy.replace(
    'def ensure_instructions_schema():',
    ensureResourceCodesSchema + '\ndef ensure_instructions_schema():'
  );
}

if (!mainPy.includes('ensure_resource_codes_schema()')) {
  mainPy = mainPy.replace(
    'ensure_instructions_schema()',
    'ensure_resource_codes_schema()\n    ensure_instructions_schema()'
  );
}

const resourceCodeEndpoints = `
# --- Resource Code Endpoints ---

@app.get("/resource-codes/", response_model=List[schemas.ResourceCode])
def get_resource_codes(db: Session = Depends(get_db)):
    return db.query(models.ResourceCode).order_by(models.ResourceCode.created_at.desc()).all()

@app.post("/resource-codes/", response_model=schemas.ResourceCode)
def create_resource_code(item: schemas.ResourceCodeCreate, db: Session = Depends(get_db)):
    db_item = models.ResourceCode(**item.dict())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/resource-codes/{item_id}", response_model=schemas.ResourceCode)
def update_resource_code(item_id: int, item: schemas.ResourceCodeCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.ResourceCode).filter(models.ResourceCode.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Resource code not found")
    for key, value in item.dict().items():
        setattr(db_item, key, value)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.delete("/resource-codes/{item_id}")
def delete_resource_code(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.ResourceCode).filter(models.ResourceCode.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Resource code not found")
    db.delete(db_item)
    db.commit()
    return {"message": "Resource code deleted"}
`;

if (!mainPy.includes('@app.get("/resource-codes/"')) {
  mainPy = mainPy.trimEnd() + '\n' + resourceCodeEndpoints + '\n';
}

fs.writeFileSync('backend/main.py', mainPy, 'utf8');
console.log('✅ main.py updated');

// ============================================
// 4. Add sidebar nav link to index.html
// ============================================
let html = fs.readFileSync('index.html', 'utf8');

const instLinkIndex = html.indexOf('<a href="#" class="nav-link" data-view="instructions">');
if (instLinkIndex !== -1 && !html.includes('data-view="resource-codes"')) {
  const liStart = html.lastIndexOf('<li class="nav-item">', instLinkIndex);
  const resourceCodeNavItem = `<li class="nav-item">
              <a href="#" class="nav-link" data-view="resource-codes">
                <i data-lucide="code"></i>
                <span>Resource Codes</span>
              </a>
            </li>
            `;
  html = html.substring(0, liStart) + resourceCodeNavItem + html.substring(liStart);
}

const resourceCodeModal = `<!-- Resource Code Modal -->
    <div class="modal-overlay" id="resource-code-modal-overlay">
      <div class="modal" style="max-width: 760px">
        <h2 id="resource-code-modal-title">Add Resource Code</h2>
        
        <form id="resource-code-form">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
            <div class="form-group">
              <label>Title</label>
              <input type="text" id="rc-title" placeholder="e.g. Nginx Config" required>
            </div>
            <div class="form-group">
              <label>Category (Tab)</label>
              <select id="rc-tab" class="text-area" style="min-height: 42px; padding: 0.5rem;" required>
                <option value="Default">Default</option>
                <option value="Custom">Custom</option>
                <option value="Customer Custom">Customer Custom</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Description (Optional)</label>
            <input type="text" id="rc-desc" placeholder="e.g. Used for routing static files">
          </div>

          <div class="form-group">
            <label>Code Content</label>
            <textarea id="rc-content" class="text-area" style="min-height: 250px; font-family: monospace; font-size: 0.85rem; line-height: 1.5; white-space: pre;" required></textarea>
          </div>

          <div style="display: flex; gap: 1rem; margin-top: 2rem">
            <button type="button" class="btn-primary" style="background: transparent; border: 1px solid var(--glass-border); box-shadow: none;" onclick="document.getElementById('resource-code-modal-overlay').style.display = 'none';">Cancel</button>
            <button type="submit" class="btn-primary" style="flex: 1">Save Resource Code</button>
          </div>
        </form>
      </div>
    </div>
  `;

if (!html.includes('id="resource-code-modal-overlay"')) {
  html = html.replace('<script type="module" src="/src/main.js">', resourceCodeModal + '<script type="module" src="/src/main.js">');
}
fs.writeFileSync('index.html', html, 'utf8');
console.log('✅ index.html updated');

// ============================================
// 5. Update main.js
// ============================================
let mainJs = fs.readFileSync('src/main.js', 'utf8');

// Add state
if (!mainJs.includes('let resourceCodes = [];')) {
  mainJs = mainJs.replace(
    'let instructions = [];',
    'let instructions = [];\nlet resourceCodes = [];'
  );
}
if (!mainJs.includes('resourceCodes: 0')) {
  mainJs = mainJs.replace(
    'instructions: 0',
    'instructions: 0,\n  resourceCodes: 0'
  );
}
if (!mainJs.includes('window.resourceCodeSearchQuery =')) {
  mainJs = mainJs.replace(
    "window.instructionSearchQuery = '';",
    "window.instructionSearchQuery = '';\nwindow.resourceCodeSearchQuery = '';\nwindow.resourceCodeTab = 'Default';"
  );
}

// Add fetch
const fetchRC = `const fetchResourceCodes = async (force = false) => {
  if (!force && Date.now() - lastFetch.resourceCodes < CACHE_TTL && resourceCodes.length > 0) return;
  try {
    const res = await fetch(\`\${API_URL}/resource-codes/\`);
    if (res.ok) {
      resourceCodes = await res.json();
      lastFetch.resourceCodes = Date.now();
    }
  } catch (err) { console.error("Resource Codes Fetch Error:", err); }
};
`;
if (!mainJs.includes('const fetchResourceCodes =')) {
  mainJs = mainJs.replace('const fetchInstructions =', fetchRC + '\nconst fetchInstructions =');
}

// Add view
const rcView = `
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

    return \`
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
        <button class="rc-tab-btn \${tab === 'Default' ? 'active' : ''}" onclick="window.setResourceCodeTab('Default')">Default</button>
        <button class="rc-tab-btn \${tab === 'Custom' ? 'active' : ''}" onclick="window.setResourceCodeTab('Custom')">Custom</button>
        <button class="rc-tab-btn \${tab === 'Customer Custom' ? 'active' : ''}" onclick="window.setResourceCodeTab('Customer Custom')">Customer Custom</button>
      </div>

      <div class="section-card" style="margin-bottom: 2rem; padding: 1.5rem">
        <div style="position: relative; width: 100%;">
          <i data-lucide="search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 18px; color: var(--text-muted)"></i>
          <input type="text" id="rc-search" placeholder="Search codes in \${tab}..." value="\${escapeHTML(window.resourceCodeSearchQuery || '')}" style="padding-left: 40px; width: 100%;">
        </div>
      </div>

      <div class="rc-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1rem;">
        \${filtered.length === 0 ? \`
          <div style="grid-column: 1 / -1; text-align: center; padding: 5rem; background: var(--card-bg); border-radius: 24px; border: 1px dashed var(--glass-border);">
            <i data-lucide="code" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem"></i>
            <p style="color: var(--text-muted)">No codes found in this tab. Add one!</p>
          </div>
        \` : filtered.map(rc => \`
          <div class="rc-card" style="background: var(--card-bg); border: 1px solid var(--glass-border); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;">
            <div style="padding: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <h3 style="font-size: 1.1rem; font-weight: 600; color: #fff; margin-bottom: 0.25rem;">\${escapeHTML(rc.title)}</h3>
                \${rc.description ? \`<p style="color: var(--text-muted); font-size: 0.85rem;">\${escapeHTML(rc.description)}</p>\` : ''}
              </div>
              <div style="display: flex; gap: 0.25rem; align-items: center">
                <button class="query-icon-btn" title="Edit" onclick="window.openResourceCodeModal(\${rc.id})"><i data-lucide="edit-3" style="width:16px;"></i></button>
                <button class="query-icon-btn danger" title="Delete" onclick="window.deleteResourceCode(\${rc.id})"><i data-lucide="trash-2" style="width:16px;"></i></button>
              </div>
            </div>
            <div style="background: rgba(0,0,0,0.3); padding: 1.25rem; flex: 1; position: relative;">
              <pre style="font-family: monospace; font-size: 0.8rem; color: #a5b4fc; white-space: pre-wrap; overflow-wrap: break-word; max-height: 200px; overflow-y: auto;">\${escapeHTML(rc.code_content)}</pre>
              <button class="btn-primary" style="position: absolute; top: 0.75rem; right: 0.75rem; padding: 0.4rem 0.75rem; font-size: 0.75rem; background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.3); box-shadow: none;" onclick="window.copyResourceCode(\${rc.id}, this)">
                <i data-lucide="copy" style="width:14px;"></i> Copy
              </button>
            </div>
            <div style="padding: 0.75rem 1.25rem; border-top: 1px solid rgba(255,255,255,0.05); font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
              <span>\${formatDateTime(rc.created_at)}</span>
              <span style="color: #818cf8;">\${rc.tab_category}</span>
            </div>
          </div>
        \`).join('')}
      </div>
    </div>
    \`;
  },
`;
if (!mainJs.includes("'resource-codes': () => {")) {
  mainJs = mainJs.replace("instructions: () => {", rcView + "\n  instructions: () => {");
}

// Add to switchView
if (!mainJs.includes("else if (viewName === 'resource-codes')")) {
  mainJs = mainJs.replace(
    "} else if (viewName === 'instructions') {",
    "} else if (viewName === 'resource-codes') {\n    await fetchResourceCodes();\n  } else if (viewName === 'instructions') {"
  );
}

// Handlers
const rcHandlers = `
  const rcSearchInput = document.getElementById('rc-search');
  if (rcSearchInput) {
    rcSearchInput.oninput = (e) => {
      window.resourceCodeSearchQuery = e.target.value;
      switchView('resource-codes');
      const el = document.getElementById('rc-search');
      if (el) { el.focus(); el.setSelectionRange(e.target.value.length, e.target.value.length); }
    };
  }
`;
if (!mainJs.includes("rc-search")) {
  mainJs = mainJs.replace("const instructionSearchInput =", rcHandlers + "\n  const instructionSearchInput =");
}

const rcFunctions = `
window.setResourceCodeTab = (tab) => {
  window.resourceCodeTab = tab;
  switchView('resource-codes');
};

window.openResourceCodeModal = (id = '') => {
  const modal = document.getElementById('resource-code-modal-overlay');
  const form = document.getElementById('resource-code-form');
  const rc = id ? resourceCodes.find(i => String(i.id) === String(id)) : null;

  form.reset();
  form.dataset.rcId = id || '';
  document.getElementById('resource-code-modal-title').innerText = id ? 'Edit Resource Code' : 'Add Resource Code';

  if (rc) {
    document.getElementById('rc-title').value = rc.title;
    document.getElementById('rc-desc').value = rc.description || '';
    document.getElementById('rc-tab').value = rc.tab_category || 'Default';
    document.getElementById('rc-content').value = rc.code_content;
  } else {
    document.getElementById('rc-tab').value = window.resourceCodeTab || 'Default';
  }

  modal.style.display = 'flex';
  document.getElementById('rc-title').focus();
};

window.deleteResourceCode = async (id) => {
  if (!confirm('Delete this resource code?')) return;
  try {
    const res = await fetch(\`\${API_URL}/resource-codes/\${id}\`, { method: 'DELETE' });
    if (res.ok) {
      await fetchResourceCodes(true);
      switchView('resource-codes');
    }
  } catch (err) { console.error("Delete RC Error:", err); }
};

window.copyResourceCode = (id, element) => {
  const rc = resourceCodes.find(i => String(i.id) === String(id));
  if (rc) window.copyToClipboard(rc.code_content, element);
};

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('resource-code-form');
  if(form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const submitButton = form.querySelector('button[type="submit"]');
      const editingId = form.dataset.rcId;
      const payload = {
        title: document.getElementById('rc-title').value.trim(),
        description: document.getElementById('rc-desc').value.trim() || null,
        tab_category: document.getElementById('rc-tab').value,
        code_content: document.getElementById('rc-content').value.trim()
      };

      if (!payload.title || !payload.code_content) return;

      try {
        submitButton.disabled = true;
        submitButton.innerText = 'Saving...';
        const response = await fetch(\`\${API_URL}/resource-codes/\${editingId ? editingId : ''}\`, {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(await response.text());

        await fetchResourceCodes(true);
        document.getElementById('resource-code-modal-overlay').style.display = 'none';
        switchView('resource-codes');
      } catch (err) {
        console.error('Save RC Error:', err);
        alert('Could not save resource code.');
      } finally {
        submitButton.disabled = false;
        submitButton.innerText = 'Save Resource Code';
      }
    };
  }
});
`;
if (!mainJs.includes('window.setResourceCodeTab')) {
  mainJs = mainJs.trimEnd() + '\n' + rcFunctions + '\n';
}

fs.writeFileSync('src/main.js', mainJs, 'utf8');
console.log('✅ main.js updated');

// ============================================
// 6. Update style.css
// ============================================
let css = fs.readFileSync('src/style.css', 'utf8');
const rcCss = `
.rc-tab-btn {
  flex: 1;
  padding: 0.75rem 1rem;
  background: transparent;
  color: var(--text-muted);
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  font-size: 0.9rem;
}

.rc-tab-btn:hover {
  background: rgba(255,255,255,0.03);
  color: #fff;
}

.rc-tab-btn.active {
  background: var(--primary);
  color: #fff;
  box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
}
`;

if (!css.includes('.rc-tab-btn')) {
  css = css.trimEnd() + '\n' + rcCss + '\n';
  fs.writeFileSync('src/style.css', css, 'utf8');
  console.log('✅ style.css updated');
}

console.log('All done!');
