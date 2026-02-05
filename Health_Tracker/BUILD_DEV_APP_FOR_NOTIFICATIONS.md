# 🔔 Fix Notifications - Build Your Own App (REQUIRED)

## ⚠️ **CRITICAL: Expo Go Cannot Support Notifications**

**The warnings you see:**
```
⚠️ Cannot schedule notifications - not available in Expo Go
```

**This means:** You **MUST** build your own app. **Notifications will NEVER work in Expo Go.**

---

## ✅ **Solution: Build a Development Build (10-15 minutes)**

### **Step 1: Install EAS CLI**

Open PowerShell and run:

```powershell
npm install -g eas-cli
```

### **Step 2: Login to Expo**

```powershell
eas login
```

- If you don't have an account, it will ask you to create one (it's **FREE**)
- Just enter your email and create a password

### **Step 3: Go to Frontend Directory**

```powershell
cd Health_Tracker\frontend
```

### **Step 4: Configure EAS (First Time Only)**

```powershell
eas build:configure
```

- It will ask: "Would you like to set up a profile?"
- Type: **yes**
- Choose: **development** profile
- This creates an `eas.json` file

### **Step 5: Build for Android**

```powershell
eas build --profile development --platform android
```

**What happens:**
1. Asks: "Would you like to submit this build to app stores?" → Type: **no**
2. Uploads your code to Expo's servers
3. Builds your app (takes 10-20 minutes first time)
4. Creates an APK file
5. Gives you a download link

### **Step 6: Install on Your Phone**

1. **Download the APK** from the link EAS gives you
   - You can download it directly on your phone by opening the link in a browser

2. **Install the APK:**
   - Tap the downloaded APK file
   - If it says "Blocked by Play Protect" → Tap "Install anyway"
   - Tap "Install"
   - Done!

3. **Open your new app:**
   - Look for an app icon on your phone (might have a different name/icon)
   - Open it - this is YOUR app with notifications enabled!

### **Step 7: Test Notifications**

1. **Open your custom-built app** (NOT Expo Go)
2. **Add a medication:**
   - Set time to **2 minutes from now**
   - Enable notifications toggle
   - Save medication
3. **Wait 2 minutes**
4. **Notification should appear!** 🔔

---

## 🚨 **Important Notes**

### **After Building:**

1. **Don't use Expo Go anymore** - use your custom-built app
2. **Your custom app can still use `npx expo start`** for hot reload
3. **Connect to same Metro bundler** - just scan QR code or press 'a' for Android

### **How to Run Your Custom App with Hot Reload:**

```powershell
# Terminal 1: Start Metro bundler
cd Health_Tracker\frontend
npx expo start

# Your custom-built app will connect automatically (if running)
# OR press 'a' for Android to open in emulator/device
```

---

## 🔧 **Alternative: Local Build (If You Have Android Studio)**

**Faster option if you have Android Studio:**

```powershell
cd Health_Tracker\frontend
npx expo run:android
```

**Requirements:**
- Android Studio installed
- Android device connected via USB OR Android emulator running
- USB debugging enabled

**This builds directly on your device - no cloud build needed!**

---

## 🎯 **What Changed**

I've added the `expo-notifications` plugin to your `app.json`. This is required for notifications to work.

**But:** You still need to build a development build because Expo Go doesn't support this plugin.

---

## 📝 **Summary**

**Why Notifications Don't Work:**
- ❌ Using Expo Go (doesn't support notifications)

**How to Fix:**
- ✅ Build a development build: `eas build --profile development --platform android`
- ✅ Install the APK on your phone
- ✅ Use that app instead of Expo Go
- ✅ Notifications will work! 🔔

---

## ⏱️ **Time Required**

- **First build:** 10-20 minutes (cloud build)
- **Subsequent builds:** 5-10 minutes
- **Installation:** 2 minutes

**Total:** ~15 minutes to get notifications working!

---

## 🆘 **Still Having Issues?**

**Check:**
1. ✅ Did you install the custom-built app? (Not Expo Go)
2. ✅ Are you opening the custom app? (Check app icon)
3. ✅ Notification permissions enabled? (Phone Settings → Apps → Your App)
4. ✅ Time set to future? (2+ minutes from now for testing)

**Test:**
- Add medication with time = **2 minutes from now**
- Check console logs: Should see `✅ Notification scheduled`
- Wait 2 minutes
- Notification should appear!

---

**Remember:** Expo Go = No notifications. Development Build = Notifications work! 🎉
