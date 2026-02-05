# Updated Registration Flow - Separated Phone & Age Pages

## 🎯 **New Registration Flow Structure**

### **Step 1: Personal Information**
```
register_name.jsx → register_phone.jsx → register_age.jsx
```

### **Step 2: Create Account**
```
verification.jsx (Email + Password + API Call)
```

### **Step 3: Verification**
```
register_OTP_verify.jsx (OTP Verification)
```

### **Optional Steps (Can Skip):**
```
register_gender.jsx → register_wight_height.jsx → register_allergies.jsx → register_conditions.jsx
```

## 📱 **Updated Navigation Flow**

### **Required Steps:**
1. **`register_name.jsx`** → Collects first name + last name
   - Navigates to: `register_phone.jsx`
   - Progress: Step 1 (Personal Info) - Active

2. **`register_phone.jsx`** → Collects phone number
   - Navigates to: `register_age.jsx`
   - Progress: Step 1 (Personal Info) - Active

3. **`register_age.jsx`** → Collects date of birth
   - Navigates to: `verification.jsx`
   - Progress: Step 1 (Personal Info) - Active

4. **`verification.jsx`** → Collects email + password + API call
   - Navigates to: `register_OTP_verify.jsx`
   - Progress: Step 2 (Create Account) - Active

5. **`register_OTP_verify.jsx`** → OTP verification
   - Navigates to: `welcome_page`
   - Progress: Step 3 (Verification) - Active

## 🔧 **Files Updated**

### **New Files Created:**
- ✅ **`register_phone.jsx`** - Dedicated phone number collection page

### **Files Modified:**
- ✅ **`register_name.jsx`** - Now navigates to `register_phone.jsx`
- ✅ **`register_age.jsx`** - Removed phone field, navigates to `verification.jsx`
- ✅ **`_layout.jsx`** - Added proper Stack navigation for auth screens
- ✅ **`(auth)/_layout.jsx`** - New layout file for auth screens

## 🎨 **Navigation Layout Improvements**

### **Stack Navigation Configuration:**
```javascript
// Main Layout (_layout.jsx)
<Stack>
  <Stack.Screen name="welcome_page" options={{ headerShown: false }} />
  <Stack.Screen name="(auth)" options={{ headerShown: false }} />
</Stack>

// Auth Layout ((auth)/_layout.jsx)
<Stack>
  <Stack.Screen name="login" options={{ headerShown: false }} />
  <Stack.Screen name="Registeration/register_name" options={{ headerShown: false }} />
  <Stack.Screen name="Registeration/register_phone" options={{ headerShown: false }} />
  <Stack.Screen name="Registeration/register_age" options={{ headerShown: false }} />
  // ... other registration screens
</Stack>
```

## 📊 **Progress Indicators**

### **register_phone.jsx:**
- Step 1: Personal Info (Active - Blue with "2")
- Step 2: Create Account (Future - Gray)
- Step 3: Verification (Future - Gray)

### **register_age.jsx:**
- Step 1: Personal Info (Active - Blue with "1")
- Step 2: Create Account (Future - Gray)
- Step 3: Verification (Future - Gray)

## 🚀 **Benefits of New Structure**

### **✅ Better User Experience:**
- **Cleaner separation** of data collection
- **Focused screens** - one input per screen
- **Better mobile UX** - smaller forms are easier to fill

### **✅ Improved Navigation:**
- **Proper Stack navigation** with consistent headers
- **Clean routing** between auth screens
- **Better back navigation** handling

### **✅ Code Organization:**
- **Modular components** - each screen has single responsibility
- **Easier maintenance** - changes to one field don't affect others
- **Better testing** - can test individual screens in isolation

## 🧪 **Testing the New Flow**

### **1. Start the App:**
```bash
cd Health_Tracker/frontend
npx expo start
```

### **2. Test the Flow:**
1. **Name** → Enter first + last name → Continue
2. **Phone** → Enter phone number → Continue
3. **Age** → Select date of birth → Continue
4. **Create Account** → Enter email + password → API call
5. **Verification** → Enter OTP → Complete

### **3. Test Optional Steps:**
- Navigate to any optional screen
- Use "Skip for now" buttons
- Verify navigation works correctly

## 🎉 **Ready for Testing!**

The registration flow is now properly separated with:
- ✅ **Dedicated phone number page**
- ✅ **Clean navigation between screens**
- ✅ **Proper Stack navigation setup**
- ✅ **Consistent progress indicators**
- ✅ **Better mobile UX**

Your registration system is now more organized and user-friendly! 🚀
