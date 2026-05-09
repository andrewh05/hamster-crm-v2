from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Update with your MySQL credentials: mysql+pymysql://user:password@host:port/dbname
SQLALCHEMY_DATABASE_URL = "mysql+pymysql://andrew:%40ndrew@172.17.0.1:3306/hamstercrm"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
