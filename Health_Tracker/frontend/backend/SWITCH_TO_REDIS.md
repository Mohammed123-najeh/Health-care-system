# 🔴 Switch to Redis Queue - Step by Step

## ✅ Good News!

**You don't need to install PHP Redis extension!** Laravel includes **Predis** (pure PHP Redis client) which works without any extension.

---

## 🚀 Quick Setup (3 Steps)

### Step 1: Install Redis Server

**Option A: WSL2 (Recommended)**
```powershell
# Install WSL2 (if not installed)
wsl --install
# Restart computer

# Then in WSL:
wsl
sudo apt-get update
sudo apt-get install redis-server -y
sudo service redis-server start
redis-cli ping  # Should return: PONG
```

**Option B: Memurai (Windows Native)**
1. Download: https://www.memurai.com/get-memurai
2. Install (starts automatically)
3. Test: `redis-cli ping`

**Option C: Use the helper script:**
- Double-click: `INSTALL_REDIS_WINDOWS.bat`

---

### Step 2: Update .env File

Open `Health_Tracker/frontend/backend/.env` and change:

```env
# Change from:
QUEUE_CONNECTION=database

# To:
QUEUE_CONNECTION=redis

# Also set (use Predis - no extension needed!):
REDIS_CLIENT=predis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
REDIS_DB=0
REDIS_CACHE_DB=1
```

**Important:** Use `REDIS_CLIENT=predis` - this works without installing PHP extension!

---

### Step 3: Test and Start

**Test Redis connection:**
```bash
cd Health_Tracker/frontend/backend
php artisan tinker
```

In tinker:
```php
>>> Redis::ping()
// Should return: "PONG"
```

**Start queue worker:**
```bash
php artisan queue:work redis --timeout=900 --verbose
```

**OR use batch file:**
- Double-click: `START_REDIS_QUEUE_WORKER.bat`

---

## ✅ Verify It's Working

```bash
php artisan queue:check-status
```

Should show:
- ✅ Queue Connection: **redis**
- ✅ Redis is connected
- ✅ Jobs in queue: 0 (or number)

---

## 🔄 Migrate Existing Jobs

If you have jobs in the database queue, they need to be processed first:

1. **Process remaining database jobs:**
   ```bash
   php artisan queue:work database --timeout=900
   ```
   Let it finish processing all jobs.

2. **Then switch to Redis:**
   - Update `.env`: `QUEUE_CONNECTION=redis`
   - Start Redis worker: `php artisan queue:work redis --timeout=900`

---

## 📊 Benefits of Redis

- ✅ **Faster** - In-memory, much faster than database
- ✅ **Better for production** - Handles high traffic
- ✅ **Scalable** - Can run multiple workers easily
- ✅ **Real-time** - Better for WebSocket scaling

---

## 🆘 Troubleshooting

### "Connection refused"
**Solution:**
```bash
# WSL
wsl -e sudo service redis-server start

# Or check if Memurai service is running
# Windows Services → Memurai
```

### "Class 'Redis' not found"
**Solution:**
- Use Predis: Set `REDIS_CLIENT=predis` in `.env`
- No extension needed!

### "Could not connect to Redis"
**Solution:**
1. Check Redis is running: `redis-cli ping`
2. Check `.env` has correct `REDIS_HOST=127.0.0.1`
3. Check firewall isn't blocking port 6379

---

## 📝 Summary

1. ✅ **Install Redis** (WSL, Memurai, or Docker)
2. ✅ **Update `.env`**: `QUEUE_CONNECTION=redis` and `REDIS_CLIENT=predis`
3. ✅ **Test**: `php artisan tinker` → `Redis::ping()`
4. ✅ **Start worker**: `php artisan queue:work redis --timeout=900`

**No PHP extension installation needed if you use Predis!** ✅

---

## 🎯 Next Steps

After setup:
1. Stop database queue worker (if running)
2. Start Redis queue worker
3. Upload a file to test
4. Should process much faster!
