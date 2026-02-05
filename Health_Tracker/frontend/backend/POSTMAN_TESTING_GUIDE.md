# 🧪 Postman Testing Guide

## Complete API Testing Flow

### **Step 1: Register a New User**

**Method:** `POST`  
**URL:** `http://127.0.0.1:8000/api/register`

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Body (raw JSON):**
```json
{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    "password": "Test123!@#"
}
```

**Expected Response (201):**
```json
{
    "status": "success",
    "message": "User created successfully",
    "data": {
        "user": {
            "id": 1,
            "first_name": "John",
            "last_name": "Doe",
            "email": "john.doe@example.com"
        },
        "token": "1|abcdef123456789..."
    }
}
```

**✅ Copy the token from the response!**

---

### **Step 2: Login**

**Method:** `POST`  
**URL:** `http://127.0.0.1:8000/api/login`

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Body (raw JSON):**
```json
{
    "email": "john.doe@example.com",
    "password": "Test123!@#"
}
```

**Expected Response (200):**
```json
{
    "status": "success",
    "message": "Login successful",
    "data": {
        "user": {
            "id": 1,
            "first_name": "John",
            "last_name": "Doe",
            "email": "john.doe@example.com",
            ...
        },
        "token": "2|xyz987654321..."
    }
}
```

**✅ Copy the NEW token from the response!**

---

### **Step 3: Get Current User (Protected)**

**Method:** `GET`  
**URL:** `http://127.0.0.1:8000/api/user`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN_HERE
Accept: application/json
```

**Body:** None (leave empty)

**Expected Response (200):**
```json
{
    "id": 1,
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    ...
}
```

---

### **Step 4: Create User Profile (Protected)**

**Method:** `POST`  
**URL:** `http://127.0.0.1:8000/api/user-profile`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json
Accept: application/json
```

**Body (raw JSON):**
```json
{
    "phone_number": "1234567890",
    "gender": "male",
    "date_of_birth": "1990-01-01",
    "height": 175.5,
    "weight": 70.0,
    "allergies": "None",
    "family_history": "No known conditions",
    "medical_conditions": "None"
}
```

**Expected Response (201):**
```json
{
    "status": "success",
    "message": "Profile created successfully",
    "data": {
        "id": 1,
        "user_id": 1,
        "phone_number": "1234567890",
        "gender": "male",
        ...
    }
}
```

---

### **Step 5: Logout (Protected)**

**Method:** `POST`  
**URL:** `http://127.0.0.1:8000/api/logout`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN_HERE
Accept: application/json
```

**Body:** None (leave empty or `{}`)

**Expected Response (200):**
```json
{
    "status": "success",
    "message": "Successfully logged out"
}
```

---

### **Step 6: Verify Token Deleted**

**Method:** `GET`  
**URL:** `http://127.0.0.1:8000/api/user`

**Headers:**
```
Authorization: Bearer YOUR_OLD_TOKEN
Accept: application/json
```

**Expected Response (401):**
```json
{
    "message": "Unauthenticated."
}
```

**✅ This confirms the token was deleted on logout!**

---

## 🔑 Important Notes

### **About Tokens:**
- Each login creates a NEW token
- Old tokens remain valid until logout
- Logout deletes ONLY the current token (the one used in the request)

### **Headers Checklist:**
For ALL requests:
- ✅ `Accept: application/json`
- ✅ `Content-Type: application/json` (for POST/PUT)

For PROTECTED routes:
- ✅ `Authorization: Bearer {token}`

### **Body Type in Postman:**
- Select `raw`
- Select `JSON` from dropdown (NOT Text!)

---

## ❌ Common Errors

### **1. "The email field is required"**
- **Cause:** Body type set to "Text" instead of "JSON"
- **Fix:** Change dropdown to "JSON"

### **2. "Unauthenticated"**
- **Cause:** Missing or invalid token
- **Fix:** Add `Authorization: Bearer {token}` header

### **3. "Table not found"**
- **Cause:** Migrations not run
- **Fix:** Run `php artisan migrate`

### **4. "SQLSTATE[HY000]: General error"**
- **Cause:** Field mismatch between model and migration
- **Fix:** Check `$fillable` in models

---

## 📊 Test Results Checklist

- [ ] Register returns 201 with token
- [ ] Login returns 200 with token
- [ ] Get user returns 200 with user data
- [ ] Create profile returns 201 with profile data
- [ ] Logout returns 200 with success message
- [ ] Old token returns 401 after logout

---

## 🔄 Quick Test Flow

1. **Register** → Copy token
2. **Login** → Copy NEW token
3. **Get User** (with token) → Success
4. **Create Profile** (with token) → Success
5. **Logout** (with token) → Success
6. **Get User** (with OLD token) → 401 Error ✅

---

## 🚀 Next: Frontend Integration

Once all Postman tests pass, integrate with frontend:

```javascript
// 1. Login
const result = await authService.login(email, password);

// 2. Get user
const user = await authService.fetchCurrentUser();

// 3. Create profile
await userProfileService.createProfile(profileData);

// 4. Logout
await authService.logout();
```

**See `FRONTEND_API_INTEGRATION.md` for complete examples!**

