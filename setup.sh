#!/bin/bash

# Exit on error
set -e

echo "🚀 Starting NER Smart Logistics Platform Setup..."

echo ""
echo "----------------------------------------"
echo "1. Setting up Environment Variables..."
echo "----------------------------------------"
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env from .env.example"
else
    echo "⏭️  .env already exists, skipping."
fi

if [ ! -f web/.env.local ]; then
    echo "NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ1IjoibWluaGFqMzgzNiIsImEiOiJjbXRkZmZwYTMwbWp5MnpzYzM1eGd3cDVxIn0.WdhCnDAz3JUHaMWOBbsphw" > web/.env.local
    echo "NEXT_PUBLIC_BACKEND_URL=http://localhost:8000" >> web/.env.local
    echo "✅ Created web/.env.local with default configuration"
else
    echo "⏭️  web/.env.local already exists, skipping."
fi

echo ""
echo "----------------------------------------"
echo "2. Setting up Valhalla Routing Engine..."
echo "----------------------------------------"
mkdir -p valhalla_data
echo "Checking for OSM PBF map data in valhalla_data/ ..."

PBF_FILE=$(ls valhalla_data/*.osm.pbf 2>/dev/null | head -n 1)

if [ -z "$PBF_FILE" ]; then
    echo "⚠️  No .osm.pbf file found in valhalla_data/ directory."
    echo "   Please download an OSM PBF file (e.g., from Geofabrik for your region)"
    echo "   and place it inside the valhalla_data/ directory."
    echo "   Once you have done that, run this setup script again to build the routing tiles."
    VALHALLA_READY=false
else
    echo "✅ Found map data: $PBF_FILE"
    
    # Check if tiles are already built
    if [ -f "valhalla_data/valhalla.json" ]; then
        echo "⏭️  Valhalla tiles appear to be already built (valhalla.json exists)."
    else
        echo "Building Valhalla routing tiles using Docker... (This may take a while)"
        docker run --rm --name valhalla_build \
          -e build_elevation=True -e build_admins=True -e build_timezones=True \
          -v $PWD/valhalla_data:/custom_files \
          ghcr.io/gis-ops/docker-valhalla/valhalla:latest
    fi
      
    echo "Starting Valhalla server..."
    if [ "$(docker ps -q -f name=valhalla_server)" ]; then
        echo "⏭️  Valhalla server is already running."
    else
        docker rm valhalla_server 2>/dev/null || true
        docker run -dt --name valhalla_server -p 8002:8002 \
          -v $PWD/valhalla_data:/custom_files \
          ghcr.io/gis-ops/docker-valhalla/valhalla:latest
        echo "✅ Valhalla server started on port 8002."
    fi
    VALHALLA_READY=true
fi

echo ""
echo "----------------------------------------"
echo "3. Setting up Backend (FastAPI)..."
echo "----------------------------------------"
cd backend
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
fi
source venv/bin/activate
echo "Installing Python dependencies..."
pip install -r requirements.txt
cd ..
echo "✅ Backend setup complete."

echo ""
echo "----------------------------------------"
echo "4. Setting up Frontend (Next.js)..."
echo "----------------------------------------"
cd web
echo "Installing Node.js dependencies..."
npm install
cd ..
echo "✅ Frontend setup complete."

echo ""
echo "----------------------------------------"
echo "5. Finalizing..."
echo "----------------------------------------"
if [ -f "start.sh" ]; then
    chmod +x start.sh
    echo "✅ Made start.sh executable."
fi

echo ""
echo "🎉 Setup Complete! 🎉"
if [ "$VALHALLA_READY" = false ]; then
    echo "⚠️  NOTE: You still need to download the OSM map data and rerun this script to configure Valhalla."
else
    echo "Everything is ready! You can now start the application using:"
    echo "./start.sh"
fi
