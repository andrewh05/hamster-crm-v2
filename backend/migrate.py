from backend.database import engine
from sqlalchemy import text

def run_migration():
    print("Running manual migration...")
    with engine.connect() as conn:
        try:
            # Check if column exists first (MySQL doesn't support IF NOT EXISTS for ADD COLUMN in older versions)
            result = conn.execute(text("SHOW COLUMNS FROM data_entries LIKE 'contact_number'"))
            if not result.fetchone():
                conn.execute(text("ALTER TABLE data_entries ADD COLUMN contact_number VARCHAR(50)"))
                conn.commit()
                print("Column 'contact_number' added.")
            else:
                print("Column 'contact_number' already exists.")
        except Exception as e:
            print(f"Migration error: {e}")

if __name__ == "__main__":
    run_migration()
