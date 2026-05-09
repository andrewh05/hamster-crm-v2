from pydantic import BaseModel, Field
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
    anydesks: Optional[List[str]] = Field(default_factory=list)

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

class ReportImage(BaseModel):
    id: int
    filename: Optional[str] = None
    mime_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ReportBase(BaseModel):
    customer_id: int
    written_by: str
    title: str
    description: Optional[str] = None
    troubleshooting: Optional[str] = None
    status: str = "Open"

class Report(ReportBase):
    id: int
    created_at: datetime
    customer: Optional[Customer] = None
    images: List[ReportImage] = Field(default_factory=list)

    class Config:
        from_attributes = True

class QuerySnippetBase(BaseModel):
    title: str
    description: Optional[str] = None
    sql: str

class QuerySnippetCreate(QuerySnippetBase):
    pass

class QuerySnippet(QuerySnippetBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class LinkAccountBase(BaseModel):
    item_type: str = "Link"
    title: str
    category: Optional[str] = None
    url: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    notes: Optional[str] = None

class LinkAccountCreate(LinkAccountBase):
    pass

class LinkAccount(LinkAccountBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class TutorialBase(BaseModel):
    title: str
    description: Optional[str] = None
    tutorial_type: str # 'pdf' or 'video'
    video_url: Optional[str] = None

class TutorialCreate(TutorialBase):
    pass

class Tutorial(TutorialBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class DataEntryBase(BaseModel):
    customer_name: str
    agent_assigned: Optional[str] = None
    agent_finished: Optional[str] = None
    status: str = "Pending"
    system_tested: int = 0
    due_date: Optional[datetime] = None
    contact_number: Optional[str] = None

class DataEntryCreate(DataEntryBase):
    pass

class DataEntryFile(BaseModel):
    id: int
    entry_id: int
    file_type: str
    filename: str
    mime_type: Optional[str] = None
    is_damaged: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

class DataEntry(DataEntryBase):
    id: int
    created_at: datetime
    initial_filename: Optional[str] = None
    final_filename: Optional[str] = None
    files: List[DataEntryFile] = []

    class Config:
        from_attributes = True

class InstructionBase(BaseModel):
    title: str
    content: str
    category: Optional[str] = None

class InstructionCreate(InstructionBase):
    pass

class Instruction(InstructionBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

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


class UserBase(BaseModel):
    username: str
    full_name: str

class UserResponse(UserBase):
    id: int
    class Config:
        from_attributes = True

class ChatMessageBase(BaseModel):
    sender_id: Optional[int] = None
    sender_name: str
    receiver_id: Optional[int] = None
    message: str
    customer_id: Optional[int] = None

class ChatMessageCreate(ChatMessageBase):
    pass

class ChatMessage(ChatMessageBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
