#!/bin/bash
# Install and start Redis in WSL
# Run this in WSL: bash install-redis-wsl.sh

echo "========================================"
echo "Installing Redis in WSL"
echo "========================================"
echo

# Update package list
echo "Step 1: Updating package list..."
sudo apt-get update

# Install Redis
echo
echo "Step 2: Installing Redis..."
sudo apt-get install redis-server -y

# Start Redis
echo
echo "Step 3: Starting Redis service..."
sudo service redis-server start

# Enable Redis to start on boot
echo
echo "Step 4: Enabling Redis to start automatically..."
sudo systemctl enable redis-server

# Test Redis
echo
echo "Step 5: Testing Redis..."
redis-cli ping

echo
echo "========================================"
echo "Redis Installation Complete!"
echo "========================================"
echo
echo "To start Redis manually:"
echo "  sudo service redis-server start"
echo
echo "To test Redis:"
echo "  redis-cli ping"
echo
echo "To stop Redis:"
echo "  sudo service redis-server stop"
echo
