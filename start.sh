#!/bin/bash

echo "🚀 Starting NER Smart Logistics Platform..."

cleanup() {
    echo ""
    echo "🛑 Stopping services..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit
}

# Trap Ctrl+C (SIGINT) and termination signals to cleanly shut down
trap cleanup SIGINT SIGTERM

# Start Backend
echo "📦 Starting Backend (FastAPI)..."
cd backend
if [ -d "venv" ]; then
    source venv/bin/activate
fi
# Run main.py with the backend folder as PYTHONPATH
PYTHONPATH="." python main.py &
BACKEND_PID=$!
cd ..

# Start Frontend
echo "🌐 Starting Web Command Center (Next.js)..."
cd web
# Only install if node_modules is missing to save time
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi
npm run dev &
FRONTEND_PID=$!
cd ..

echo "⏳ Waiting for services to initialize..."
sleep 5

echo ""
echo "==================================================="
echo "✅ APPLICATION STARTED SUCCESSFULLY!"
echo "📡 Backend API running at: http://localhost:8000/docs"
echo "🖥️  Web Command Center running at: http://localhost:3000"
echo "==================================================="
echo "Press Ctrl+C to stop all services."
echo ""

# Wait for both processes so the script doesn't exit immediately
wait $BACKEND_PID $FRONTEND_PID
