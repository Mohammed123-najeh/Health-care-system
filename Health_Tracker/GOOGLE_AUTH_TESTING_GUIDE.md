# 🧪 Google Social Login - Testing Guide

## 🎉 **Implementation Complete!**

### **✅ What's Been Implemented:**

1. ✅ **Google OAuth Service** - Complete OAuth flow
2. ✅ **Backend API** - Google authentication endpoint
3. ✅ **Database Schema** - Google ID and profile picture fields
4. ✅ **UI Components** - Google login buttons
5. ✅ **Integration** - Welcome page and verification page

---

## 🚀 **Ready to Test!**

### **Your Google Client ID:**
```
Set EXPO_PUBLIC_GOOGLE_CLIENT_ID in .env or app config (from Google Cloud Console)
```

### **Backend Server Status:**
- ✅ **Running on:** `http://0.0.0.0:8000`
- ✅ **API Endpoint:** `POST /api/google-auth`
- ✅ **Database:** Updated with Google fields

---

## 🧪 **Testing Steps:**

### **Step 1: Start Frontend Web Server**
```bash
# Navigate to frontend directory
cd Health_Tracker/frontend

# Start web development server
npm run web
```

### **Step 2: Open Web App**
- ✅ **URL:** `http://localhost:8081`
- ✅ **Welcome Page:** Should show Google login button
- ✅ **Verification Page:** Should show Google sign up button

### **Step 3: Test Google Login**

#### **Test Scenario 1: Welcome Page**
1. ✅ **Open:** `http://localhost:8081`
2. ✅ **Click:** "Continue with Google" button
3. ✅ **Expected:** Google OAuth popup opens
4. ✅ **Login:** Use your Google account
5. ✅ **Expected:** Success alert and redirect to home

#### **Test Scenario 2: Verification Page**
1. ✅ **Navigate:** Name → Verification page
2. ✅ **Click:** "Continue with Google" button
3. ✅ **Expected:** Google OAuth popup opens
4. ✅ **Login:** Use your Google account
5. ✅ **Expected:** Success alert and redirect to OTP

---

## 🔍 **What to Look For:**

### **✅ Success Indicators:**
- 🔐 **Google OAuth popup** opens correctly
- 📱 **User login** with Google account works
- ✅ **Success alert** shows user name
- 🏠 **Redirect** to home/OTP page
- 💾 **Token saved** in AsyncStorage
- 👤 **User created** in database

### **❌ Error Scenarios:**
- 🚫 **OAuth popup** doesn't open
- 🚫 **Authentication fails** with error
- 🚫 **Backend error** in console
- 🚫 **Database error** during user creation

---

## 🐛 **Troubleshooting:**

### **Common Issues:**

#### **1. OAuth Popup Doesn't Open**
```bash
# Check browser console for errors
# Verify Client ID is correct
# Check network connectivity
```

#### **2. "Invalid Redirect URI" Error**
```bash
# Verify redirect URIs in Google Console:
# - http://localhost:8081
# - http://127.0.0.1:8081
```

#### **3. Backend Connection Error**
```bash
# Check if Laravel server is running
curl http://localhost:8000/api/google-auth

# Check CORS configuration
# Verify API endpoint is accessible
```

#### **4. Database Error**
```bash
# Check if migration was applied
php artisan migrate:status

# Verify User model has Google fields
```

---

## 📊 **Console Logs to Monitor:**

### **Frontend Logs:**
```javascript
// Look for these logs:
🔐 Starting Google OAuth flow...
📱 Opening Google OAuth URL: ...
🔄 OAuth result: ...
🎟️ Token data received: ...
👤 User info received: ...
✅ Google OAuth successful: ...
✅ Backend response: ...
✅ Google login complete!
```

### **Backend Logs:**
```php
// Check Laravel logs:
tail -f storage/logs/laravel.log

// Look for:
- Google authentication successful
- User created/updated
- Token generated
```

---

## 🎯 **Expected User Flow:**

### **Complete Google Login Flow:**
```
1. User clicks "Continue with Google"
2. Google OAuth popup opens
3. User selects Google account
4. Google returns authorization code
5. Frontend exchanges code for tokens
6. Frontend gets user info from Google
7. Frontend sends data to backend
8. Backend creates/updates user
9. Backend returns JWT token
10. Frontend saves token and redirects
11. User is logged in successfully
```

---

## 📱 **Testing on Different Platforms:**

### **Web Browser (Primary):**
- ✅ **Chrome:** Best compatibility
- ✅ **Firefox:** Should work
- ✅ **Safari:** Should work
- ✅ **Edge:** Should work

### **Mobile Browser:**
- ✅ **iOS Safari:** Test mobile experience
- ✅ **Android Chrome:** Test mobile experience

---

## 🔧 **Debug Commands:**

### **Check Backend API:**
```bash
# Test Google auth endpoint
curl -X POST http://localhost:8000/api/google-auth \
  -H "Content-Type: application/json" \
  -d '{
    "googleId": "test123",
    "email": "test@example.com",
    "firstName": "Test",
    "lastName": "User",
    "profilePicture": "https://example.com/pic.jpg"
  }'
```

### **Check Database:**
```bash
# Connect to database
php artisan tinker

# Check users table
User::latest()->first();
```

---

## 🎉 **Success Criteria:**

### **✅ Complete Success:**
- [ ] Google OAuth popup opens
- [ ] User can login with Google account
- [ ] User data is sent to backend
- [ ] User is created/updated in database
- [ ] JWT token is generated and saved
- [ ] User is redirected to home/OTP page
- [ ] No errors in console or backend

### **🎯 Ready for Production:**
- [ ] All tests pass
- [ ] Error handling works
- [ ] Security measures in place
- [ ] Performance is acceptable

---

## 🚀 **Next Steps After Testing:**

### **If Tests Pass:**
1. ✅ **Deploy to production**
2. ✅ **Create mobile OAuth clients**
3. ✅ **Add more social providers**
4. ✅ **Enhance user experience**

### **If Tests Fail:**
1. 🔧 **Debug specific errors**
2. 🔧 **Check Google Console settings**
3. 🔧 **Verify backend configuration**
4. 🔧 **Test individual components**

---

## 📞 **Need Help?**

### **Common Solutions:**
- 🔍 **Check console logs** for specific errors
- 🔧 **Verify Google Console** configuration
- 🛠️ **Test backend API** directly
- 📱 **Try different browsers** for compatibility

---

**Your Google social login implementation is ready for testing!** 🎉

**Start the frontend server and test the Google authentication flow!** 🚀
