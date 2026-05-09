from sqlalchemy import Column, Integer, String, BigInteger, Text, JSON, Date, DateTime, ForeignKey
from sqlalchemy.dialects.mysql import LONGBLOB
from sqlalchemy.orm import relationship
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
    reports = relationship("Report", back_populates="customer", cascade="all, delete-orphan")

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
    customer_id = Column(BigInteger, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    written_by = Column(String(255), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    troubleshooting = Column(Text)
    status = Column(String(50), default="Open")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Legacy columns are kept nullable so older deployments can roll forward without
    # dropping any previous placeholder report data.
    report_name = Column(String(255))
    report_type = Column(String(100))
    generated_by = Column(String(255))
    data_json = Column(JSON)

    customer = relationship("Customer", back_populates="reports")
    images = relationship("ReportImage", back_populates="report", cascade="all, delete-orphan")

class ReportImage(Base):
    __tablename__ = "report_images"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    report_id = Column(Integer, ForeignKey("reports.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255))
    mime_type = Column(String(100), default="application/octet-stream")
    data = Column(LONGBLOB, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    report = relationship("Report", back_populates="images")

class QuerySnippet(Base):
    __tablename__ = "queries"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    sql = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class LinkAccount(Base):
    __tablename__ = "links_accounts"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    item_type = Column(String(50), nullable=False, default="Link")
    title = Column(String(255), nullable=False)
    category = Column(String(100))
    url = Column(String(500))
    username = Column(String(255))
    password = Column(String(255))
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True)
    password = Column(String(255))
    full_name = Column(String(100))

class Tutorial(Base):
    __tablename__ = "tutorials"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    tutorial_type = Column(String(50), nullable=False) # 'pdf' or 'video'
    content = Column(LONGBLOB) # For PDF data
    video_url = Column(String(500)) # For video link
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class DataEntry(Base):
    __tablename__ = "data_entries"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    customer_name = Column(String(255), nullable=False)
    agent_assigned = Column(String(255))
    agent_finished = Column(String(255))
    status = Column(String(50), default="Pending") # Pending, Finished, Returned
    # Legacy single-file columns (to be migrated)
    initial_file_data = Column(LONGBLOB)
    initial_filename = Column(String(255))
    initial_mime_type = Column(String(100))
    final_file_data = Column(LONGBLOB)
    final_filename = Column(String(255))
    final_mime_type = Column(String(100))
    
    files = relationship("DataEntryFile", back_populates="entry", cascade="all, delete-orphan")
    system_tested = Column(Integer, default=0) # 0 or 1
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    due_date = Column(DateTime)
    contact_number = Column(String(50))

class DataEntryFile(Base):
    __tablename__ = "data_entry_files"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    entry_id = Column(Integer, ForeignKey("data_entries.id", ondelete="CASCADE"))
    file_type = Column(String(20)) # 'initial' or 'final'
    filename = Column(String(255))
    mime_type = Column(String(100))
    file_data = Column(LONGBLOB)
    is_damaged = Column(Integer, default=0) # 0 or 1
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    entry = relationship("DataEntry", back_populates="files")

class ResourceCode(Base):
    __tablename__ = "resource_codes"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    code_content = Column(Text, nullable=False)
    tab_category = Column(String(100), default="Default") # Default, Custom, Customer Custom
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class Instruction(Base):
    __tablename__ = "instructions"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(100))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    sender_name = Column(String(255), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Null for group chat
    message = Column(Text, nullable=False)
    customer_id = Column(BigInteger, ForeignKey("customers.id", ondelete="CASCADE"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])
    customer = relationship("Customer")
