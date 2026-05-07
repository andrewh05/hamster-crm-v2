#!/bin/bash

# Define the venv directory
VENV_DIR="venv"

# 1. Create virtual environment if it doesn't exist
if [ ! -d "$VENV_DIR" ]; then
    echo "Creating virtual environment..."
    python3 -m venv $VENV_DIR
fi

# 2. Activate the virtual environment
echo "Activating virtual environment..."
source $VENV_DIR/bin/activate

# 3. Upgrade pip and install requirements
echo "Installing dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# 4. Run the FastAPI backend
echo "Starting Hamster CRM Backend on http://0.0.0.0:8000..."
python3 -m backend.main
