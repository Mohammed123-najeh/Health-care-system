# 🚀 Backend Server Setup Guide

## ✅ **Your Backend is Now Running!**

Your Laravel backend is successfully running on:
- **Server URL:** `http://0.0.0.0:8000`
- **Accessible at:** `http://192.168.10.107:8000`
- **API Base:** `http://192.168.10.107:8000/api`

---

## 📝 **How to Start the Backend Server**

### **Method 1: Using the Batch File (Easiest)**

1. Double-click `START_BACKEND_SERVER.bat` in the project root
2. Keep the window open
3. Server will run at `http://192.168.10.107:8000`

### **Method 2: Manual Command**

Open terminal and run:

```bash
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000
```

### **Method 3: PowerShell**

```powershell
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000
```

---

## 🔍 **Verify Server is Running**

### **Test 1: Browser**
Open browser and go to:
```
http://192.168.10.107:8000
```

You should see the Laravel welcome page.

### **Test 2: API Endpoint**
Try accessing:
```
http://192.168.10.107:8000/api/login
```

You should see an error message (this is expected for GET request):
```json
{
    "message": "The GET method is not supported for route api/login. Supported methods: POST."
}
```

### **Test 3: PowerShell**
```powershell
Invoke-WebRequest -Uri "http://192.168.10.107:8000" -UseBasicParsing
```

Should return `StatusCode: 200`

---

## ⚙️ **What Does `--host=0.0.0.0` Mean?**

| Command | What It Does | Can React Native Connect? |
|---------|-------------|---------------------------|
| `php artisan serve` | Runs on `127.0.0.1` (localhost only) | ❌ No - Only accessible from same computer |
| `php artisan serve --host=0.0.0.0` | Runs on all network interfaces | ✅ Yes - Accessible from your phone/emulator |

**`0.0.0.0` = Listen on ALL network interfaces**
- Localhost (`127.0.0.1`)
- Your WiFi IP (`192.168.10.107`)
- Any other network connections

---

## 🔐 **Security Note**

**Development Mode:**
- `0.0.0.0` is fine for local development
- Only accessible on your local network (WiFi)

**Production:**
- Use proper web server (Apache/Nginx)
- Configure firewall
- Use HTTPS

---

## 🐛 **Troubleshooting**

### **Problem: Port 8000 already in use**

**Solution:**
```bash
# Use a different port
php artisan serve --host=0.0.0.0 --port=8001

# Don't forget to update your API URL in api.jsx:
const API_BASE_URL = 'http://192.168.10.107:8001/api';
```

### **Problem: Can't connect from phone**

**Checklist:**
- [ ] Backend server is running (`php artisan serve --host=0.0.0.0`)
- [ ] Phone and computer on same WiFi network
- [ ] Not using VPN
- [ ] Windows Firewall allows PHP
- [ ] API URL in `api.jsx` matches your IP

### **Problem: "Network request failed" in app**

**Solution:**
1. Check server is running
2. Test in browser: `http://192.168.10.107:8000`
3. Verify IP address: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
4. Update `app/services/api.jsx` if IP changed

---

## 📱 **Testing the Connection**

### **From Your React Native App:**

1. Make sure backend is running
2. Open your app
3. Try to register or login
4. Check Metro bundler console for logs

**Expected logs:**
```
🌐 Making request to: http://192.168.10.107:8000/api/register
✅ Response status: 201
✅ Registration successful & token stored
```

---

## 🔄 **Different Scenarios**

### **Using Android Emulator:**

If using Android Emulator, use special IP:
```javascript
// In app/services/api.jsx
const API_BASE_URL = 'http://10.0.2.2:8000/api';
```

Then start server normally:
```bash
php artisan serve  # No need for --host=0.0.0.0
```

### **Using iOS Simulator:**

```javascript
// In app/services/api.jsx
const API_BASE_URL = 'http://localhost:8000/api';
```

### **Using Physical Device (Current Setup):**

```javascript
// In app/services/api.jsx
const API_BASE_URL = 'http://192.168.10.107:8000/api';
```

Start server with:
```bash
php artisan serve --host=0.0.0.0 --port=8000
```

---

## 📊 **Server Status**

### **Current Configuration:**
- ✅ Server: Running
- ✅ Host: `0.0.0.0` (All interfaces)
- ✅ Port: `8000`
- ✅ IP: `192.168.10.107`
- ✅ API URL: `http://192.168.10.107:8000/api`

### **Check if Running:**

**Windows:**
```powershell
Get-Process -Name php
```

**Stop Server:**
Press `Ctrl+C` in the terminal where it's running

---

## 🎯 **Quick Commands**

### **Start Server:**
```bash
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000
```

### **Check Your IP:**
```bash
ipconfig  # Windows
ifconfig  # Mac/Linux
```

### **Test API:**
```bash
# Windows PowerShell
Invoke-WebRequest -Uri "http://192.168.10.107:8000/api/login" -Method GET

# Linux/Mac
curl http://192.168.10.107:8000/api/login
```

---

## ✅ **You're Ready!**

Your backend server is now:
- ✅ Running on `0.0.0.0:8000`
- ✅ Accessible at `http://192.168.10.107:8000`
- ✅ Ready to accept connections from your React Native app

**Next Steps:**
1. Keep the server running (don't close the terminal)
2. Open your React Native app
3. Try registration or login
4. It should work now! 🎉

---

## 📚 **Related Files**

- **Start Server:** `START_BACKEND_SERVER.bat`
- **API Config:** `Health_Tracker/frontend/app/services/api.jsx`
- **Auth Service:** `Health_Tracker/frontend/app/services/authService.jsx`

**Happy coding!** 🚀

