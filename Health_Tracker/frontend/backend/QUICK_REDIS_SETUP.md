# 🚀 Quick Redis Setup Guide

## Step 1: Install Redis on Windows

### Option A: Using WSL2 (Easiest)

1. **Open PowerShell as Administrator** and run:
   ```powershell
   wsl --install
   ```
   Restart your computer.

2. **Open WSL terminal:**
   ```powershell
   wsl
   ```

3. **Install Redis:**
   ```bash
   sudo apt-get update
   sudo apt-get install redis-server -y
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

### Option B: Using Memurai (Windows Native - No WSL needed)

1. **Download Memurai:**
   - Visit: https://www.memurai.com/get-memurai
   - Download and install (it's Redis-compatible)

2. **Memurai starts automatically** as a Windows service

3. **Test Redis:**
   ```powershell
   # If redis-cli is in PATH
   redis-cli ping
   
   # Or use Memurai's redis-cli (usually at):
   "C:\Program Files\Memurai\redis-cli.exe" ping
   ```

---

## Step 2: Update .env File

Open `Health_Tracker/frontend/backend/.env` and change:

```env
# Change this line:
QUEUE_CONNECTION=database

# To:
QUEUE_CONNECTION=redis

# Redis settings (already in .env, just verify):
REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
REDIS_DB=0
REDIS_CACHE_DB=1
```

---

## Step 3: Install PHP Redis Extension (Optional but Recommended)

Laravel can use **Predis** (pure PHP) or **phpredis** (C extension - faster).

### Check if phpredis is installed:
```bash
php -m | findstr redis
```

### If NOT installed, you have two options:

**Option A: Use Predis (No installation needed)**
- Laravel already includes Predis
- Just change `.env`: `REDIS_CLIENT=predis`
- Works immediately, no installation needed!

**Option B: Install phpredis extension (Faster)**
- Download from: https://pecl.php.net/package/redis
- Or use: `pecl install redis` (if PECL is available)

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

If you get an error, try:
```php
>>> config('database.redis.client')
// Should return: "phpredis" or "predis"
```

If using Predis (no extension needed):
```env
REDIS_CLIENT=predis
```

---

## Step 5: Start Queue Worker with Redis

```bash
cd Health_Tracker/frontend/backend
php artisan queue:work redis --timeout=900 --verbose
```

**OR use the batch file:**
- Double-click: `START_REDIS_QUEUE_WORKER.bat`

---

## Step 6: Verify It's Working

```bash
php artisan queue:check-status
```

Should show:
- ✅ Queue Connection: **redis**
- ✅ Redis is connected
- ✅ Jobs in queue: 0 (or number)

---

## Quick Setup (Using Predis - No Extension Needed!)

**Fastest way to get Redis working:**

1. **Install Redis server** (WSL or Memurai) - see Step 1 above

2. **Update `.env`:**
   ```env
   QUEUE_CONNECTION=redis
   REDIS_CLIENT=predis  # Use Predis (no PHP extension needed!)
   REDIS_HOST=127.0.0.1
   REDIS_PORT=6379
   ```

3. **Test:**
   ```bash
   php artisan tinker
   >>> Redis::ping()
   ```

4. **Start worker:**
   ```bash
   php artisan queue:work redis --timeout=900
   ```

**That's it!** Predis is already included in Laravel, so no PHP extension installation needed.

---

## Troubleshooting

### "Connection refused"
- Redis server not running
- Start Redis: `wsl -e sudo service redis-server start` (WSL) or start Memurai service

### "Class 'Redis' not found"
- Use Predis instead: Set `REDIS_CLIENT=predis` in `.env`
- No extension installation needed!

### "Could not connect to Redis"
- Check Redis is running: `redis-cli ping`
- Check `.env` has correct `REDIS_HOST` and `REDIS_PORT`

---

## Summary

**Easiest Setup:**
1. Install Redis (WSL or Memurai)
2. Update `.env`: `QUEUE_CONNECTION=redis` and `REDIS_CLIENT=predis`
3. Test: `php artisan tinker` → `Redis::ping()`
4. Start: `php artisan queue:work redis --timeout=900`

**No PHP extension needed if you use Predis!** ✅
