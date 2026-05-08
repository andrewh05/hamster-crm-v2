#!/bin/bash
# Move to the project root
cd "$(dirname "$0")/.."
ROOT_DIR=$(pwd)
VENV_DIR="$ROOT_DIR/venv"

# 1. Create virtual environment if it doesn't exist
if [ ! -d "$VENV_DIR" ]; then
    echo "Creating virtual environment in $VENV_DIR..."
    python3 -m venv "$VENV_DIR" || {
        echo "ERROR: Failed to create virtual environment."
        echo "Please run: sudo apt update && sudo apt install python3-venv"
        exit 1
    }
fi

# 2. Use explicit paths to avoid system-wide pip/python conflicts
PIP_PATH="$VENV_DIR/bin/pip"
PYTHON_PATH="$VENV_DIR/bin/python"

# 3. Install dependencies
echo "Installing dependencies from backend/requirements.txt..."
"$PIP_PATH" install --upgrade pip
"$PIP_PATH" install -r backend/requirements.txt || {
    echo "ERROR: Failed to install dependencies."
    exit 1
}

echo "Starting Hamster CRM Backend with 4 workers..."
# Run the main module which handles DB initialization and starts uvicorn with 4 workers
"$PYTHON_PATH" -m backend.main
