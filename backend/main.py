from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend import models, schemas
from backend.database import engine, get_db
from fastapi.middleware.cors import CORSMiddleware
import datetime

# Create database tables
models.Base.metadata.create_all(bind=engine)

# Create default user if none exists
def create_default_user():
    db = SessionLocal()
    if not db.query(models.User).first():
        admin = models.User(username="andrew", password="andrew123", full_name="Andrew Pos")
        db.add(admin)
        db.commit()
    db.close()

create_default_user()

app = FastAPI(title="Hamster CRM API", version="1.0.0")

# Enable CORS for Flutter web and other origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Customer Endpoints ---

@app.get("/customers/", response_model=List[schemas.Customer])
def get_customers(db: Session = Depends(get_db)):
    return db.query(models.Customer).all()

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
def get_bugs(db: Session = Depends(get_db)):
    return db.query(models.Bug).all()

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
def get_reports(db: Session = Depends(get_db)):
    return db.query(models.Report).all()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
