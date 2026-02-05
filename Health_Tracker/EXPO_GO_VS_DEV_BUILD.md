# 📱 Expo Go vs Development Build - Why Notifications Don't Work

## 🔴 **Current Problem: You're Using Expo Go**

The warnings you're seeing:
```
⚠️ Cannot schedule notifications - not available in Expo Go
⚠️ Cannot cancel notifications - not available in Expo Go
```

**This means:** You're using the **Expo Go app** (the QR code scanner), which **does NOT support notifications**.

---

## ✅ **Solution: Create a Development Build**

A "development build" is like having your own custom version of the app with ALL features enabled, including notifications.

---

## 🚀 **How to Build Your Own App (Step-by-Step)**

### **Step 1: Install EAS CLI**

```powershell
npm install -g eas-cli
```

### **Step 2: Login to Expo**

```powershell
eas login
```

(If you don't have an account, it will ask you to create one - it's free)

### **Step 3: Navigate to Frontend Directory**

```powershell
cd Health_Tracker\frontend
```

### **Step 4: Configure EAS (First Time Only)**

```powershell
eas build:configure
```

This creates an `eas.json` file. Choose "Development build" when asked.

### **Step 5: Build for Android**

```powershell
eas build --profile development --platform android
```

**What happens:**
- Builds your app in the cloud (takes 10-20 minutes first time)
- Creates an APK file
- Gives you a download link

### **Step 6: Install on Your Phone**

1. **Download the APK** from the link EAS gives you
2. **Transfer to your Android phone** (via USB, email, or cloud storage)
3. **Install:**
   - On phone, tap the APK file
   - Allow "Install from unknown sources" if asked
   - Tap "Install"
   - Done!

### **Step 7: Use Your Custom App**

1. **Uninstall Expo Go** (optional, but recommended)
2. **Open your custom app** (it will have your app's icon)
3. **Notifications will now work!** ✅

---

## 📋 **Quick Comparison**

| Feature | Expo Go | Development Build |
|---------|---------|-------------------|
| QR Code Scanning | ✅ Yes | ❌ No (manual install) |
| Hot Reload | ✅ Yes | ✅ Yes |
| **Notifications** | ❌ **NO** | ✅ **YES** |
| Camera | ⚠️ Limited | ✅ Full |
| All Features | ❌ Limited | ✅ Full |

---

## 🔍 **How to Check What You're Using**

**In your app code, this check happens:**

```javascript
const isExpoGo = Constants.executionEnvironment === 'storeClient';
```

**Result:**
- `true` = Using Expo Go → Notifications disabled
- `false` = Using development build → Notifications enabled

---

## ⚡ **Quick Alternative: Use Local Build (Faster)**

If you have Android Studio installed:

```powershell
cd Health_Tracker\frontend
npx expo run:android
```

This builds and installs directly on your connected Android device/emulator.

**Requirements:**
- Android Studio installed
- Android device connected via USB OR Android emulator running
- USB debugging enabled on phone

---

## 🎯 **After Building: Test Notifications**

1. **Open your custom-built app**
2. **Add a medication** scheduled for **2 minutes from now**
3. **Enable notifications**
4. **Wait 2 minutes**
5. **Notification should appear!** 🔔

---

## 📝 **Summary**

**The Problem:**
- You're using Expo Go
- Expo Go doesn't support notifications
- That's why you see the warnings

**The Solution:**
- Build a development build
- Install it on your phone
- Use that instead of Expo Go
- Notifications will work! ✅

---

## 💡 **Why Expo Go Has Limitations**

Expo Go is like a "demo app" - it can run many apps but can't access all phone features. Notifications require special permissions that Expo Go doesn't have.

A development build is YOUR app - it has access to everything your code requests, including notifications!

---

**Next Step:** Run `eas build --profile development --platform android` to create your development build! 🚀
