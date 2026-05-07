from sqlalchemy import Column, Integer, String, BigInteger, Text, JSON, Date, DateTime
from backend.database import Base
import datetime

class Customer(Base):
    __tablename__ = "customers"
    id = Column(BigInteger, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255))
    company = Column(String(255))
    phone = Column(String(50))
    location = Column(String(255))
    telegram = Column(String(100))
    chatid = Column(String(100))
    webpass = Column(String(255), default="12345678")
    anydesks = Column(JSON) # Stored as JSON array
    date = Column(Date, default=datetime.date.today)

class Bug(Base):
    __tablename__ = "bugs"
    id = Column(BigInteger, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    severity = Column(String(50))
    status = Column(String(50), default="Open")
    agent_name = Column(String(255))
    date = Column(Date, default=datetime.date.today)

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    report_name = Column(String(255), nullable=False)
    report_type = Column(String(100))
    generated_by = Column(String(255))
    data_json = Column(JSON)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
