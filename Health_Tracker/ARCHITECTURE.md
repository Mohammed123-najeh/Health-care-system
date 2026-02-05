# Health Tracker - Architecture Overview

## 📱 Frontend-Backend Integration Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERFACE                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    REGISTRATION SCREENS                          │
├─────────────────────────────────────────────────────────────────┤
│  register_name.jsx         → firstName, lastName                 │
│  register_gender.jsx       → gender                              │
│  register_age.jsx          → dateOfBirth                         │
│  register_wight_height.jsx → height, weight                      │
│  register_allergies.jsx    → allergies                           │
│  register_conditions.jsx   → medical_conditions                  │
│  verification.jsx          → email, password  [API CALL HERE]    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                   REGISTRATION CONTEXT                           │
├─────────────────────────────────────────────────────────────────┤
│  Stores all registration data in memory:                        │
│  {                                                               │
│    firstName: "John",                                            │
│    lastName: "Doe",                                              │
│    email: "john@example.com",                                    │
│    password: "********",                                         │
│    gender, dateOfBirth, height, weight, etc...                   │
│  }                                                               │
│                                                                  │
│  Functions:                                                      │
│  - updateRegistrationData()                                      │
│  - registerUser() → calls authService ✅                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      API SERVICES LAYER                          │
├─────────────────────────────────────────────────────────────────┤
│  api.jsx                                                         │
│  └─ Base HTTP client (POST, GET, etc.)                          │
│                                                                  │
│  authService.jsx                                                 │
│  └─ register(userData)                                           │
│     └─ Transforms: firstName → first_name                        │
│     └─ Calls: POST /api/register                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ↓ HTTP Request
┌─────────────────────────────────────────────────────────────────┐
│                    LARAVEL BACKEND API                           │
├─────────────────────────────────────────────────────────────────┤
│  routes/api.php                                                  │
│  └─ POST /register → AuthController@register                     │
│                                                                  │
│  AuthController.php                                              │
│  └─ Validates input                                              │
│  └─ Creates user in database                                     │
│  └─ Returns JSON response                                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                          DATABASE                                │
├─────────────────────────────────────────────────────────────────┤
│  users table:                                                    │
│  ├─ id                                                           │
│  ├─ first_name                                                   │
│  ├─ last_name                                                    │
│  ├─ email                                                        │
│  ├─ password (hashed)                                            │
│  └─ timestamps                                                   │
│                                                                  │
│  user_profiles table:                                            │
│  ├─ user_id (foreign key)                                        │
│  ├─ gender, phone, date_of_birth                                 │
│  ├─ height, weight                                               │
│  ├─ allergies, family_history, medical_conditions                │
│  └─ timestamps                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 Registration Flow (Step by Step)

### Phase 1: Data Collection
```
User fills form → Data stored in RegistrationContext
```

### Phase 2: Account Creation
```
verification.jsx
  ↓ User clicks "Create Account"
  ↓ Validates: email, password, firstName, lastName
  ↓ Calls: registerUser()
  ↓
RegistrationContext
  ↓ Calls: authService.register(registrationData)
  ↓
authService.jsx
  ↓ Transforms data
  ↓ POST /api/register
  ↓
Laravel API
  ↓ Validates input
  ↓ Hashes password
  ↓ Creates user in database
  ↓ Returns success response
  ↓
Frontend
  ↓ Shows success message
  ↓ Navigates to OTP verification
```

## 📦 Project Structure

```
Health_Tracker/
├── frontend/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login.jsx
│   │   │   └── Registeration/
│   │   │       ├── register_name.jsx      ✅ Collects firstName, lastName
│   │   │       ├── register_gender.jsx
│   │   │       ├── register_age.jsx
│   │   │       ├── register_wight_height.jsx
│   │   │       ├── register_allergies.jsx
│   │   │       ├── register_conditions.jsx
│   │   │       └── verification.jsx       ✅ Collects email, password + API call
│   │   ├── components/
│   │   │   ├── Button.jsx
│   │   │   └── Textfildes.jsx
│   │   ├── contexts/
│   │   │   └── RegistrationContext.jsx    ✅ State management + API integration
│   │   └── services/
│   │       ├── api.jsx                    ✅ HTTP client
│   │       └── authService.jsx            ✅ Authentication API
│   └── backend/
│       ├── routes/
│       │   └── api.php                    ✅ API routes
│       ├── app/
│       │   ├── Http/Controllers/
│       │   │   └── AuthController.php     ✅ Registration logic
│       │   └── Models/
│       │       └── User.php               ✅ User model
│       └── database/
│           └── migrations/
│               ├── create_users_table.php         ✅ Users table
│               └── create_user_profiles_table.php ✅ Profiles table
└── docs/
    ├── INTEGRATION_SUMMARY.md     ✅ Implementation summary
    └── ARCHITECTURE.md            ✅ This file
```

## 🔐 Security Features

1. **Password Hashing** - Laravel automatically hashes passwords
2. **Input Validation** - Both frontend and backend validation
3. **Email Validation** - Regex pattern matching
4. **Password Strength** - Frontend checks for strong passwords
5. **CORS Protection** - Laravel CORS middleware
6. **SQL Injection Protection** - Laravel Eloquent ORM

## 🎯 Current Status

✅ **Completed:**
- Frontend UI for registration
- Data collection and state management
- API service layer
- Backend API endpoint for registration
- Database schema
- Frontend-Backend integration

🔄 **In Progress:**
- Testing the complete flow

⏳ **Next Steps:**
- Login API
- Email verification (OTP)
- Profile management
- Password reset

