from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, Response, Request, WebSocket, WebSocketDisconnect
from sqlalchemy import String, cast, inspect, text, or_
from sqlalchemy.orm import Session, joinedload, defer
from typing import List, Optional
from backend import models, schemas
from backend.database import engine, get_db
from fastapi.middleware.cors import CORSMiddleware
import datetime
import openpyxl
import io




def init_db():
    # Create database tables
    models.Base.metadata.create_all(bind=engine)
    
    # Create default user if none exists
    create_default_user()
    
    # Ensure schema is up to date
    ensure_report_schema()
    ensure_links_accounts_schema()
    ensure_data_entry_schema()
    ensure_chat_schema()
    migrate_data_entry_files()
    ensure_instructions_schema()
    ensure_resource_codes_schema()
    ensure_chat_schema()

# Create default user if none exists
def create_default_user():
    from backend.database import SessionLocal
    db = SessionLocal()
    if not db.query(models.User).first():
        admin = models.User(username="andrew", password="andrew123", full_name="Andrew Pos")
        db.add(admin)
        db.commit()
    db.close()

def ensure_report_schema():
    inspector = inspect(engine)
    if "reports" not in inspector.get_table_names():
        return

    existing_columns = {column["name"] for column in inspector.get_columns("reports")}
    column_statements = {
        "customer_id": "ALTER TABLE reports ADD COLUMN customer_id BIGINT NULL",
        "written_by": "ALTER TABLE reports ADD COLUMN written_by VARCHAR(255) NULL",
        "title": "ALTER TABLE reports ADD COLUMN title VARCHAR(255) NULL",
        "description": "ALTER TABLE reports ADD COLUMN description TEXT NULL",
        "troubleshooting": "ALTER TABLE reports ADD COLUMN troubleshooting TEXT NULL",
        "status": "ALTER TABLE reports ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'Open'",
        "created_at": "ALTER TABLE reports ADD COLUMN created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
        "report_name": "ALTER TABLE reports ADD COLUMN report_name VARCHAR(255) NULL",
        "report_type": "ALTER TABLE reports ADD COLUMN report_type VARCHAR(100) NULL",
        "generated_by": "ALTER TABLE reports ADD COLUMN generated_by VARCHAR(255) NULL",
        "data_json": "ALTER TABLE reports ADD COLUMN data_json JSON NULL",
    }

    with engine.begin() as connection:
        for column_name, statement in column_statements.items():
            if column_name not in existing_columns:
                connection.execute(text(statement))

        if "report_name" in existing_columns:
            connection.execute(text("ALTER TABLE reports MODIFY report_name VARCHAR(255) NULL"))
        connection.execute(text("UPDATE reports SET status = 'Open' WHERE status IS NULL OR status = ''"))

def ensure_links_accounts_schema():
    inspector = inspect(engine)
    if "links_accounts" not in inspector.get_table_names():
        models.LinkAccount.__table__.create(bind=engine, checkfirst=True)
        return

    existing_columns = {column["name"] for column in inspector.get_columns("links_accounts")}
    column_statements = {
        "item_type": "ALTER TABLE links_accounts ADD COLUMN item_type VARCHAR(50) NOT NULL DEFAULT 'Link'",
        "title": "ALTER TABLE links_accounts ADD COLUMN title VARCHAR(255) NULL",
        "category": "ALTER TABLE links_accounts ADD COLUMN category VARCHAR(100) NULL",
        "url": "ALTER TABLE links_accounts ADD COLUMN url VARCHAR(500) NULL",
        "username": "ALTER TABLE links_accounts ADD COLUMN username VARCHAR(255) NULL",
        "password": "ALTER TABLE links_accounts ADD COLUMN password VARCHAR(255) NULL",
        "notes": "ALTER TABLE links_accounts ADD COLUMN notes TEXT NULL",
        "created_at": "ALTER TABLE links_accounts ADD COLUMN created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
        "updated_at": "ALTER TABLE links_accounts ADD COLUMN updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
    }

    with engine.begin() as connection:
        for column_name, statement in column_statements.items():
            if column_name not in existing_columns:
                connection.execute(text(statement))

        connection.execute(text("UPDATE links_accounts SET item_type = 'Link' WHERE item_type IS NULL OR item_type = ''"))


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

def ensure_instructions_schema():
    inspector = inspect(engine)
    if "instructions" not in inspector.get_table_names():
        models.Instruction.__table__.create(bind=engine, checkfirst=True)
        return

    existing_columns = {column["name"] for column in inspector.get_columns("instructions")}
    column_statements = {
        "title": "ALTER TABLE instructions ADD COLUMN title VARCHAR(255) NOT NULL DEFAULT ''",
        "content": "ALTER TABLE instructions ADD COLUMN content TEXT NOT NULL",
        "category": "ALTER TABLE instructions ADD COLUMN category VARCHAR(100) NULL",
        "created_at": "ALTER TABLE instructions ADD COLUMN created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
        "updated_at": "ALTER TABLE instructions ADD COLUMN updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP",
    }

    with engine.begin() as connection:
        for column_name, statement in column_statements.items():
            if column_name not in existing_columns:
                connection.execute(text(statement))


def ensure_chat_schema():
    inspector = inspect(engine)
    if "chat_messages" not in inspector.get_table_names():
        models.ChatMessage.__table__.create(bind=engine, checkfirst=True)
        return

    existing_columns = {column["name"] for column in inspector.get_columns("chat_messages")}
    column_statements = {
        "sender_id": "ALTER TABLE chat_messages ADD COLUMN sender_id INTEGER NULL",
        "receiver_id": "ALTER TABLE chat_messages ADD COLUMN receiver_id INTEGER NULL",
    }

    with engine.begin() as connection:
        for column_name, statement in column_statements.items():
            if column_name not in existing_columns:
                connection.execute(text(statement))

app = FastAPI(title="Hamster CRM API", version="1.0.0")

# Enable CORS for Flutter web and other origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1000)

@app.get("/users/", response_model=List[schemas.UserResponse])
def get_users(db: Session = Depends(get_db)):
    return db.query(models.User).all()

# --- Auth Endpoints ---

@app.post("/login")
def login(login_data: dict, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == login_data.get("username")).first()
    if not user or user.password != login_data.get("password"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"status": "success", "user": {"id": user.id, "username": user.username, "full_name": user.full_name}}

# --- Customer Endpoints ---

@app.get("/customers/", response_model=List[schemas.Customer])
def get_customers(db: Session = Depends(get_db)):
    return db.query(models.Customer).all()

@app.get("/customers/search/", response_model=List[schemas.Customer])
def search_customers(q: str = "", db: Session = Depends(get_db)):
    query = q.strip()
    if not query:
        return []

    pattern = f"%{query}%"
    return (
        db.query(models.Customer)
        .filter(
            or_(
                cast(models.Customer.id, String).ilike(pattern),
                models.Customer.name.ilike(pattern),
                models.Customer.email.ilike(pattern),
                models.Customer.company.ilike(pattern),
                models.Customer.phone.ilike(pattern),
                models.Customer.location.ilike(pattern),
                models.Customer.telegram.ilike(pattern),
                models.Customer.chatid.ilike(pattern),
                models.Customer.webpass.ilike(pattern),
                cast(models.Customer.anydesks, String).ilike(pattern),
                cast(models.Customer.date, String).ilike(pattern),
            )
        )
        .limit(25)
        .all()
    )

@app.post("/customers/", response_model=schemas.Customer)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    # Check if customer already exists by ID
    existing = db.query(models.Customer).filter(models.Customer.id == customer.id).first()
    if existing:
        return existing
        
    db_customer = models.Customer(**customer.dict())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

@app.delete("/customers/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    db_customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(db_customer)
    db.commit()
    return {"message": "Customer deleted"}

@app.post("/customers/import/")
async def import_customers(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an Excel file.")
    
    content = await file.read()
    try:
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading Excel file: {str(e)}")
        
    sheet = wb.active
    
    # Expected columns: Name, Email, Company, Phone, Location, Telegram
    headers = [str(cell.value).strip() if cell.value else "" for cell in sheet[1]]
    
    imported_count = 0
    for row_cells in sheet.iter_rows(min_row=2):
        row = [cell.value for cell in row_cells]
        if not any(row): continue
        
        data = dict(zip(headers, row))
        
        name = data.get('Name') or data.get('name') or row[0]
        if not name: continue
        
        email = data.get('Email') or data.get('email') or (row[1] if len(row) > 1 else None)
        company = data.get('Company') or data.get('company') or (row[2] if len(row) > 2 else None)
        phone = data.get('Phone') or data.get('phone') or (row[3] if len(row) > 3 else None)
        location = data.get('Location') or data.get('location') or (row[4] if len(row) > 4 else None)
        telegram = data.get('Telegram') or data.get('telegram') or (row[5] if len(row) > 5 else None)
        
        db_customer = models.Customer(
            name=str(name),
            email=str(email) if email else None,
            company=str(company) if company else None,
            phone=str(phone) if phone else None,
            location=str(location) if location else None,
            telegram=str(telegram) if telegram else None
        )
        db.add(db_customer)
        imported_count += 1
        
    db.commit()
    return {"message": f"Successfully imported {imported_count} customers"}

@app.put("/customers/{customer_id}", response_model=schemas.Customer)
def update_customer(customer_id: int, customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    update_data = customer.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_customer, key, value)
    
    db.commit()
    db.refresh(db_customer)
    return db_customer

# --- Bug Endpoints ---

@app.get("/bugs/", response_model=List[schemas.Bug])
def get_bugs(status: Optional[str] = None, severity: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Bug)
    if status:
        query = query.filter(models.Bug.status == status)
    if severity:
        query = query.filter(models.Bug.severity == severity)
    return query.all()

@app.post("/bugs/", response_model=schemas.Bug)
def create_bug(bug: schemas.BugCreate, db: Session = Depends(get_db)):
    db_bug = models.Bug(**bug.dict(), id=int(datetime.datetime.now().timestamp()))
    db.add(db_bug)
    db.commit()
    db.refresh(db_bug)
    return db_bug

@app.patch("/bugs/{bug_id}/status")
def update_bug_status(bug_id: int, status: str, db: Session = Depends(get_db)):
    db_bug = db.query(models.Bug).filter(models.Bug.id == bug_id).first()
    if not db_bug:
        raise HTTPException(status_code=404, detail="Bug not found")
    db_bug.status = status
    db.commit()
    return {"message": "Status updated"}

@app.delete("/bugs/{bug_id}")
def delete_bug(bug_id: int, db: Session = Depends(get_db)):
    db_bug = db.query(models.Bug).filter(models.Bug.id == bug_id).first()
    if not db_bug:
        raise HTTPException(status_code=404, detail="Bug not found")
    db.delete(db_bug)
    db.commit()
    return {"message": "Bug deleted"}

# --- Reports Endpoints ---

@app.get("/reports/", response_model=List[schemas.Report])
def get_reports(status: Optional[str] = None, db: Session = Depends(get_db)):
    query = (
        db.query(models.Report)
        .options(
            joinedload(models.Report.customer),
            joinedload(models.Report.images).defer(models.ReportImage.data)
        )
        .filter(
            models.Report.customer_id.isnot(None),
            models.Report.title.isnot(None),
            models.Report.written_by.isnot(None),
        )
    )
    if status:
        query = query.filter(models.Report.status == status)
    return query.order_by(models.Report.created_at.desc()).all()

@app.post("/reports/", response_model=schemas.Report)
async def create_report(
    customer_id: int = Form(...),
    written_by: str = Form(...),
    title: str = Form(...),
    description: str = Form(""),
    troubleshooting: str = Form(""),
    status: str = Form("Open"),
    images: Optional[List[UploadFile]] = File(default=None),
    db: Session = Depends(get_db),
):
    db_customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if status not in {"Open", "Solved"}:
        raise HTTPException(status_code=400, detail="Invalid report status")

    db_report = models.Report(
        customer_id=customer_id,
        written_by=written_by,
        title=title,
        description=description,
        troubleshooting=troubleshooting,
        status=status,
        report_name=title,
        report_type="customer",
        generated_by=written_by,
        data_json={"customer_id": customer_id},
    )
    db.add(db_report)
    db.flush()

    for image in images or []:
        data = await image.read()
        if not data:
            continue
        db.add(
            models.ReportImage(
                report_id=db_report.id,
                filename=image.filename,
                mime_type=image.content_type or "application/octet-stream",
                data=data,
            )
        )

    db.commit()
    return (
        db.query(models.Report)
        .options(joinedload(models.Report.customer), joinedload(models.Report.images))
        .filter(models.Report.id == db_report.id)
        .first()
    )

@app.patch("/reports/{report_id}/status")
def update_report_status(report_id: int, status: str, db: Session = Depends(get_db)):
    if status not in {"Open", "Solved"}:
        raise HTTPException(status_code=400, detail="Invalid report status")

    db_report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not db_report:
        raise HTTPException(status_code=404, detail="Report not found")

    db_report.status = status
    db.commit()
    return {"message": "Status updated"}

@app.get("/reports/{report_id}/images/{image_id}")
def get_report_image(report_id: int, image_id: int, db: Session = Depends(get_db)):
    image = (
        db.query(models.ReportImage)
        .filter(
            models.ReportImage.id == image_id,
            models.ReportImage.report_id == report_id,
        )
        .first()
    )
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")

    headers = {}
    if image.filename:
        headers["Content-Disposition"] = f'inline; filename="{image.filename}"'
    return Response(content=image.data, media_type=image.mime_type, headers=headers)

@app.delete("/reports/{report_id}")
def delete_report(report_id: int, db: Session = Depends(get_db)):
    db_report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not db_report:
        raise HTTPException(status_code=404, detail="Report not found")
    db.delete(db_report)
    db.commit()
    return {"message": "Report deleted"}

# --- Query Snippet Endpoints ---

@app.get("/queries/", response_model=List[schemas.QuerySnippet])
def get_queries(db: Session = Depends(get_db)):
    return db.query(models.QuerySnippet).order_by(models.QuerySnippet.id.asc()).all()

@app.post("/queries/", response_model=schemas.QuerySnippet)
def create_query(query: schemas.QuerySnippetCreate, db: Session = Depends(get_db)):
    db_query = models.QuerySnippet(**query.dict())
    db.add(db_query)
    db.commit()
    db.refresh(db_query)
    return db_query

@app.put("/queries/{query_id}", response_model=schemas.QuerySnippet)
def update_query(query_id: int, query: schemas.QuerySnippetCreate, db: Session = Depends(get_db)):
    db_query = db.query(models.QuerySnippet).filter(models.QuerySnippet.id == query_id).first()
    if not db_query:
        raise HTTPException(status_code=404, detail="Query not found")

    for key, value in query.dict().items():
        setattr(db_query, key, value)

    db.commit()
    db.refresh(db_query)
    return db_query

@app.delete("/queries/{query_id}")
def delete_query(query_id: int, db: Session = Depends(get_db)):
    db_query = db.query(models.QuerySnippet).filter(models.QuerySnippet.id == query_id).first()
    if not db_query:
        raise HTTPException(status_code=404, detail="Query not found")

    db.delete(db_query)
    db.commit()
    return {"message": "Query deleted"}

# --- Links & Accounts Endpoints ---

def validate_link_account_type(item_type: str):
    if item_type not in {"Link", "Account"}:
        raise HTTPException(status_code=400, detail="Invalid item type")

@app.get("/links-accounts/", response_model=List[schemas.LinkAccount])
def get_links_accounts(item_type: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.LinkAccount)
    if item_type:
        validate_link_account_type(item_type)
        query = query.filter(models.LinkAccount.item_type == item_type)
    return query.order_by(models.LinkAccount.created_at.desc()).all()

@app.post("/links-accounts/", response_model=schemas.LinkAccount)
def create_link_account(item: schemas.LinkAccountCreate, db: Session = Depends(get_db)):
    validate_link_account_type(item.item_type)
    db_item = models.LinkAccount(**item.dict())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/links-accounts/{item_id}", response_model=schemas.LinkAccount)
def update_link_account(item_id: int, item: schemas.LinkAccountCreate, db: Session = Depends(get_db)):
    validate_link_account_type(item.item_type)
    db_item = db.query(models.LinkAccount).filter(models.LinkAccount.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Link/account not found")

    for key, value in item.dict().items():
        setattr(db_item, key, value)

    db.commit()
    db.refresh(db_item)
    return db_item

@app.delete("/links-accounts/{item_id}")
def delete_link_account(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.LinkAccount).filter(models.LinkAccount.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Link/account not found")

    db.delete(db_item)
    db.commit()
    return {"message": "Link/account deleted"}

# --- Tutorial Endpoints ---

@app.get("/tutorials/", response_model=List[schemas.Tutorial])
def get_tutorials(db: Session = Depends(get_db)):
    return db.query(models.Tutorial).order_by(models.Tutorial.created_at.desc()).all()

@app.post("/tutorials/", response_model=schemas.Tutorial)
async def create_tutorial(
    title: str = Form(...),
    description: str = Form(""),
    tutorial_type: str = Form(...), # 'pdf' or 'video'
    video_url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    content = None
    if tutorial_type == "pdf" and file:
        content = await file.read()
    
    db_tutorial = models.Tutorial(
        title=title,
        description=description,
        tutorial_type=tutorial_type,
        video_url=video_url,
        content=content
    )
    db.add(db_tutorial)
    db.commit()
    db.refresh(db_tutorial)
    return db_tutorial

@app.get("/tutorials/{tutorial_id}/pdf")
def get_tutorial_pdf(tutorial_id: int, download: bool = False, db: Session = Depends(get_db)):
    tutorial = db.query(models.Tutorial).filter(models.Tutorial.id == tutorial_id).first()
    if not tutorial or not tutorial.content:
        raise HTTPException(status_code=404, detail="PDF not found")
    
    disposition = "attachment" if download else "inline"
    return Response(
        content=tutorial.content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'{disposition}; filename="{tutorial.title}.pdf"'}
    )

@app.put("/tutorials/{tutorial_id}", response_model=schemas.Tutorial)
async def update_tutorial(
    tutorial_id: int,
    title: str = Form(...),
    description: str = Form(""),
    tutorial_type: str = Form(...),
    video_url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    db_tutorial = db.query(models.Tutorial).filter(models.Tutorial.id == tutorial_id).first()
    if not db_tutorial:
        raise HTTPException(status_code=404, detail="Tutorial not found")
    
    db_tutorial.title = title
    db_tutorial.description = description
    db_tutorial.tutorial_type = tutorial_type
    db_tutorial.video_url = video_url
    
    if tutorial_type == "pdf" and file:
        db_tutorial.content = await file.read()
    elif tutorial_type == "video":
        db_tutorial.content = None # Clear PDF data if switched to video
    
    db.commit()
    db.refresh(db_tutorial)
    return db_tutorial

@app.delete("/tutorials/{tutorial_id}")
def delete_tutorial(tutorial_id: int, db: Session = Depends(get_db)):
    db_tutorial = db.query(models.Tutorial).filter(models.Tutorial.id == tutorial_id).first()
    if not db_tutorial:
        raise HTTPException(status_code=404, detail="Tutorial not found")
    db.delete(db_tutorial)
    db.commit()
    return {"message": "Tutorial deleted"}

# --- Data Entry Endpoints ---

@app.get("/data-entries/", response_model=List[schemas.DataEntry])
def get_data_entries(db: Session = Depends(get_db)):
    from sqlalchemy.orm import joinedload
    return db.query(models.DataEntry).options(joinedload(models.DataEntry.files)).order_by(models.DataEntry.created_at.desc()).all()

@app.post("/data-entries/", response_model=schemas.DataEntry)
async def create_data_entry(
    customer_name: str = Form(...),
    agent_assigned: str = Form(...),
    contact_number: Optional[str] = Form(None),
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    now = datetime.datetime.utcnow()
    due_date = now + datetime.timedelta(days=2)
    
    db_entry = models.DataEntry(
        customer_name=customer_name,
        agent_assigned=agent_assigned,
        contact_number=contact_number,
        status="Pending",
        created_at=now,
        due_date=due_date
    )
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    
    for file in files:
        content = await file.read()
        db_file = models.DataEntryFile(
            entry_id=db_entry.id,
            file_type="initial",
            filename=file.filename,
            mime_type=file.content_type,
            file_data=content
        )
        db.add(db_file)
        
        # Keep legacy filename for backward compatibility (first file)
        if not db_entry.initial_filename:
            db_entry.initial_filename = file.filename
            
    db.commit()
    db.refresh(db_entry)
    return db_entry

@app.post("/data-entries/{entry_id}/finish", response_model=schemas.DataEntry)
async def finish_data_entry(
    entry_id: int,
    agent_finished: str = Form(...),
    system_tested: int = Form(0),
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    db_entry = db.query(models.DataEntry).filter(models.DataEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    db_entry.agent_finished = agent_finished
    db_entry.status = "Finished"
    db_entry.system_tested = system_tested
    
    for file in files:
        content = await file.read()
        db_file = models.DataEntryFile(
            entry_id=db_entry.id,
            file_type="final",
            filename=file.filename,
            mime_type=file.content_type,
            file_data=content
        )
        db.add(db_file)
        
        # Keep legacy filename for backward compatibility (first file)
        if not db_entry.final_filename:
            db_entry.final_filename = file.filename
            
    db.commit()
    db.refresh(db_entry)
    return db_entry

@app.patch("/data-entries/{entry_id}/return", response_model=schemas.DataEntry)
def return_data_entry(entry_id: int, db: Session = Depends(get_db)):
    db_entry = db.query(models.DataEntry).filter(models.DataEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    db_entry.status = "Returned"
    db_entry.agent_finished = None # Reset finished agent if returning
    
    # Mark current final files as damaged
    for file in db_entry.files:
        if file.file_type == "final":
            file.is_damaged = 1
            
    db.commit()
    db.refresh(db_entry)
    return db_entry

@app.patch("/data-entries/{entry_id}/toggle-tested", response_model=schemas.DataEntry)
def toggle_tested_data_entry(entry_id: int, db: Session = Depends(get_db)):
    db_entry = db.query(models.DataEntry).filter(models.DataEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    db_entry.system_tested = 1 if db_entry.system_tested == 0 else 0
    db.commit()
    db.refresh(db_entry)
    return db_entry

@app.get("/data-entries/{entry_id}/file/{file_type}")
def get_data_entry_file_legacy(entry_id: int, file_type: str, db: Session = Depends(get_db)):
    # Maintaining this for any old links, but pointing to the new table if possible
    db_entry = db.query(models.DataEntry).filter(models.DataEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    # Try to find the first file of this type in the new table
    first_file = db.query(models.DataEntryFile).filter(
        models.DataEntryFile.entry_id == entry_id,
        models.DataEntryFile.file_type == file_type
    ).first()
    
    if first_file:
        return Response(
            content=first_file.file_data,
            media_type=first_file.mime_type or "application/octet-stream",
            headers={"Content-Disposition": f'attachment; filename="{first_file.filename}"'}
        )
    
    # Fallback to legacy columns
    if file_type == "initial":
        data = db_entry.initial_file_data
        filename = db_entry.initial_filename
        mime = db_entry.initial_mime_type
    else:
        data = db_entry.final_file_data
        filename = db_entry.final_filename
        mime = db_entry.final_mime_type
    
    if not data:
        raise HTTPException(status_code=404, detail="File not found")
    
    return Response(
        content=data,
        media_type=mime or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

@app.get("/data-entries/files/{file_id}")
def download_data_entry_file(file_id: int, db: Session = Depends(get_db)):
    db_file = db.query(models.DataEntryFile).filter(models.DataEntryFile.id == file_id).first()
    if not db_file:
        raise HTTPException(status_code=404, detail="File not found")
    
    return Response(
        content=db_file.file_data,
        media_type=db_file.mime_type or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{db_file.filename}"'}
    )

@app.delete("/data-entries/{entry_id}")
def delete_data_entry(entry_id: int, db: Session = Depends(get_db)):
    db_entry = db.query(models.DataEntry).filter(models.DataEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(db_entry)
    db.commit()
    return {"message": "Entry deleted"}

def ensure_data_entry_schema():
    from backend.database import engine
    from sqlalchemy import inspect, text
    with engine.connect() as conn:
        inspector = inspect(engine)
        columns = [c['name'] for c in inspector.get_columns("data_entries")]
        if "contact_number" not in columns:
            try:
                conn.execute(text("ALTER TABLE data_entries ADD COLUMN contact_number VARCHAR(50)"))
                conn.commit()
            except Exception as e:
                print(f"Schema update error (DataEntry contact_number): {e}")

        # Ensure is_damaged exists in data_entry_files
        try:
            conn.execute(text("ALTER TABLE data_entry_files ADD COLUMN is_damaged INTEGER DEFAULT 0"))
            conn.commit()
        except Exception: 
            pass # Likely already exists

@app.on_event("startup")
def startup_event():
    # DB initialization moved to main block to avoid multi-worker conflicts
    pass

def migrate_data_entry_files():
    from backend.database import SessionLocal
    db = SessionLocal()
    try:
        entries = db.query(models.DataEntry).all()
        for entry in entries:
            # Check if already migrated
            existing_files = db.query(models.DataEntryFile).filter(models.DataEntryFile.entry_id == entry.id).count()
            if existing_files > 0:
                continue
                
            # Migrate initial file
            if entry.initial_file_data:
                db_file = models.DataEntryFile(
                    entry_id=entry.id,
                    file_type="initial",
                    filename=entry.initial_filename or "initial_file",
                    mime_type=entry.initial_mime_type,
                    file_data=entry.initial_file_data
                )
                db.add(db_file)
            
            # Migrate final file
            if entry.final_file_data:
                db_file = models.DataEntryFile(
                    entry_id=entry.id,
                    file_type="final",
                    filename=entry.final_filename or "final_file",
                    mime_type=entry.final_mime_type,
                    file_data=entry.final_file_data
                )
                db.add(db_file)
        db.commit()
    except Exception as e:
        print(f"Migration error (DataEntryFiles): {e}")
    finally:
        db.close()

if __name__ == "__main__":
    import uvicorn
    try:
        # Initialize database only once in the main process before spawning workers
        init_db()
        ensure_data_entry_schema()
        migrate_data_entry_files()
    except Exception as e:
        print(f"DATABASE INITIALIZATION FAILED: {e}")
        print("Continuing server startup, but database features may be unavailable.")
    
    # Use 1 worker to ensure all WebSocket connections share the same ConnectionManager
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, workers=1, loop="auto", http="auto")

# --- Instruction Endpoints ---

@app.get("/instructions/", response_model=List[schemas.Instruction])
def get_instructions(db: Session = Depends(get_db)):
    return db.query(models.Instruction).order_by(models.Instruction.created_at.desc()).all()

@app.post("/instructions/", response_model=schemas.Instruction)
def create_instruction(item: schemas.InstructionCreate, db: Session = Depends(get_db)):
    db_item = models.Instruction(**item.dict())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/instructions/{item_id}", response_model=schemas.Instruction)
def update_instruction(item_id: int, item: schemas.InstructionCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.Instruction).filter(models.Instruction.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Instruction not found")
    for key, value in item.dict().items():
        setattr(db_item, key, value)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.delete("/instructions/{item_id}")
def delete_instruction(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.Instruction).filter(models.Instruction.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Instruction not found")
    db.delete(db_item)
    db.commit()
    return {"message": "Instruction deleted"}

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

# --- Chat Endpoints ---

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()

@app.get("/chat/", response_model=List[schemas.ChatMessage])
def get_chat_messages(
    sender_id: Optional[int] = None, 
    receiver_id: Optional[int] = None, 
    customer_id: Optional[int] = None, 
    db: Session = Depends(get_db)
):
    query = db.query(models.ChatMessage)
    if customer_id:
        query = query.filter(models.ChatMessage.customer_id == customer_id)
    
    if receiver_id is not None:
        # Private chat between two users (bidirectional)
        if sender_id is not None:
            query = query.filter(
                or_(
                    (models.ChatMessage.sender_id == sender_id) & (models.ChatMessage.receiver_id == receiver_id),
                    (models.ChatMessage.sender_id == receiver_id) & (models.ChatMessage.receiver_id == sender_id)
                )
            )
        else:
            # Only receiver_id provided? Show all messages sent to that user? 
            # Usually we need both for a conversation history.
            query = query.filter(models.ChatMessage.receiver_id == receiver_id)
    elif sender_id is not None:
        # Show all messages from this sender (could be global or to anyone)
        query = query.filter(models.ChatMessage.sender_id == sender_id)
    else:
        # Global chat (receiver_id is null)
        query = query.filter(models.ChatMessage.receiver_id == None)

    return query.order_by(models.ChatMessage.created_at.asc()).limit(100).all()

@app.post("/chat/", response_model=schemas.ChatMessage)
async def create_chat_message(message: schemas.ChatMessageCreate, db: Session = Depends(get_db)):
    db_message = models.ChatMessage(**message.dict())
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    
    # Broadcast to all connected clients
    msg_data = schemas.ChatMessage.from_orm(db_message).dict()
    msg_data["created_at"] = msg_data["created_at"].isoformat()
    await manager.broadcast(msg_data)
    
    return db_message

@app.websocket("/ws/chat")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Receive message (could be a ping or actual data)
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
