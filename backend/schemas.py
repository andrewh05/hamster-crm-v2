from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime

class CustomerBase(BaseModel):
    name: str
    email: Optional[str] = None
    company: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    telegram: Optional[str] = None
    chatid: Optional[str] = None
    webpass: Optional[str] = "12345678"
    anydesks: Optional[List[str]] = []

class CustomerCreate(CustomerBase):
    id: int

class Customer(CustomerBase):
    id: int
    date: date
    class Config:
        from_attributes = True

class BugBase(BaseModel):
    title: str
    description: Optional[str] = None
    severity: Optional[str] = "Medium"
    agent_name: Optional[str] = "System"
    status: str = "Open"

class BugCreate(BugBase):
    pass

class Bug(BugBase):
    id: int
    date: date
    class Config:
        from_attributes = True

class ReportBase(BaseModel):
    report_name: str
    report_type: str
    generated_by: str
    data_json: dict

class Report(ReportBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True
