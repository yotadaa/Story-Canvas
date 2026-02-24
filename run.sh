#!/bin/bash

# ANSI color codes for better output formatting
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to handle cleanup on exit (Ctrl+C)
cleanup() {
    echo -e "\n${YELLOW}Stopping Writing Assistant...${NC}"
    # Redirecting stderr to /dev/null to hide termination messages
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}All servers stopped successfully.${NC}"
    exit
}

# Trap SIGNINT (Ctrl+C) and SIGTERM to run cleanup function
trap cleanup SIGINT SIGTERM

echo -e "${GREEN}Starting Writing Assistant...${NC}\n"

# Ensure we are in the project root
cd "$(dirname "$0")" || exit

# 1. Start the FastAPI backend
echo -e "${BLUE}[1/2] Starting FastAPI Backend...${NC}"
# Activate virtual environment
if [ -d "venv" ]; then
    source venv/bin/activate
else
    echo -e "${YELLOW}Warning: 'venv' directory not found. Running backend without virtual environment.${NC}"
fi

# Set PYTHONPATH to root so backend module imports work
export PYTHONPATH=$PWD
cd backend || exit
# Run uvicorn in background
uvicorn main:app --reload --port 8000 > /dev/null 2>&1 &
BACKEND_PID=$!
cd ..

# 2. Start the Vite frontend
echo -e "${BLUE}[2/2] Starting Vite Frontend...${NC}"
cd frontend || exit
# Run npm dev in background
npm run dev > /dev/null 2>&1 &
FRONTEND_PID=$!
cd ..

echo -e "\n${GREEN}Both servers are now running!${NC}"
echo -e "Frontend: ${BLUE}http://localhost:5174${NC} (or whichever port Vite assigned)"
echo -e "Backend:  ${BLUE}http://localhost:8000${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop both servers simultaneously.${NC}\n"

# Keep the script running to wait for Ctrl+C
wait
