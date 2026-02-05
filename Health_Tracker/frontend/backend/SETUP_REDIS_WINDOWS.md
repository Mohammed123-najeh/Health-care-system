# 🔴 Setup Redis on Windows for Queue

## Step 1: Install Redis on Windows

### Option A: Using WSL2 (Recommended)

1. **Install WSL2** (if not already installed):
   ```powershell
   wsl --install
   ```
   Restart your computer after installation.

2. **Open WSL terminal:**
   ```powershell
   wsl
   ```

3. **Install Redis in WSL:**
   ```bash
   sudo apt-get update
   sudo apt-get install redis-server
   ```

4. **Start Redis:**
   ```bash
   sudo service redis-server start
   ```

5. **Test Redis:**
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

6. **Make Redis start automatically:**
   ```bash
   sudo systemctl enable redis-server
   ```

### Option B: Using Memurai (Windows Native)

1. **Download Memurai** (Redis-compatible for Windows):
   - Go to: https://www.memurai.com/get-memurai
   - Download and install

2. **Start Memurai:**
   - It should start automatically as a Windows service
   - Check Windows Services to verify it's running

3. **Test Redis:**
   ```powershell
   # If redis-cli is in PATH
   redis-cli ping
   
   # Or use Memurai's redis-cli
   "C:\Program Files\Memurai\redis-cli.exe" ping
   ```

### Option C: Using Docker (If you have Docker)

1. **Run Redis container:**
   ```powershell
   docker run -d -p 6379:6379 --name redis redis:latest
   ```

2. **Test Redis:**
   ```powershell
   docker exec -it redis redis-cli ping
   # Should return: PONG
   ```

---

## Step 2: Update .env File

Open `Health_Tracker/frontend/backend/.env` and update:

```env
# Change from 'database' to 'redis'
QUEUE_CONNECTION=redis

# Redis configuration
REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
REDIS_DB=0
REDIS_CACHE_DB=1
```

---

## Step 3: Install PHP Redis Extension

### Check if already installed:
```bash
php -m | findstr redis
```

If you see "redis", it's already installed.

### If not installed:

**Option A: Using PECL (if available):**
```bash
pecl install redis
```

**Option B: Download pre-built DLL:**
1. Go to: https://pecl.php.net/package/redis
2. Download Windows DLL for your PHP version
3. Add to `php.ini`:
   ```ini
   extension=redis
   ```

**Option C: Using XAMPP/WAMP:**
- Download Redis extension from PECL
- Place DLL in PHP extensions folder
- Add to `php.ini`

---

## Step 4: Test Redis Connection

```bash
cd Health_Tracker/frontend/backend
php artisan tinker
```

Then in tinker:
```php
>>> Redis::ping()
// Should return: "PONG"
```

---

## Step 5: Start Queue Worker with Redis

```bash
cd Health_Tracker/frontend/backend
php artisan queue:work redis --timeout=900 --verbose
```

---

## Step 6: Verify Setup

Run the diagnostic:
```bash
php artisan queue:check-status
```

Should show:
- ✅ Queue Connection: redis
- ✅ Redis is connected
- ✅ Jobs in queue: 0 (or number of jobs)

---

## Troubleshooting

### Issue: "Connection refused"

**Solution:**
1. Make sure Redis is running:
   ```bash
   # WSL
   wsl
   sudo service redis-server status
   sudo service redis-server start
   ```

2. Check Redis is listening on port 6379:
   ```bash
   # WSL
   netstat -tuln | grep 6379
   ```

### Issue: "Class 'Redis' not found"

**Solution:**
- PHP Redis extension not installed
- Follow Step 3 above

### Issue: "Could not connect to Redis"

**Solution:**
1. Check Redis host/port in `.env`
2. Make sure Redis is running
3. Check firewall isn't blocking port 6379

---

## Quick Start Script

I've created `START_REDIS_QUEUE_WORKER.bat` - double-click to start!

---

## Summary

1. ✅ Install Redis (WSL2, Memurai, or Docker)
2. ✅ Update `.env`: `QUEUE_CONNECTION=redis`
3. ✅ Install PHP Redis extension
4. ✅ Test: `php artisan tinker` → `Redis::ping()`
5. ✅ Start worker: `php artisan queue:work redis --timeout=900`

Once Redis is set up, your queue will be much faster!
