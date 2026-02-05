# 🔔 Expo Notifications - Simple Explanation & Fix

## ❓ Why Don't Notifications Work in Expo Go?

**Simple Answer:** Expo Go (the app you scan QR codes with) **does NOT support notifications**. It's a limitation of Expo Go itself.

**Why?** Expo Go is like a "demo app" - it can't access all phone features like notifications, cameras, etc.

---

## ✅ How to Make Notifications Work

### **Option 1: Use a Development Build (Recommended for Testing)**

A "development build" is like having your own custom version of Expo Go with all features enabled.

**Steps:**
1. Install EAS CLI (Expo's build tool):
   ```bash
   npm install -g eas-cli
   ```

2. Login to Expo:
   ```bash
   eas login
   ```

3. Create development build:
   ```bash
   cd Health_Tracker/frontend
   eas build --profile development --platform android
   # OR for iOS:
   eas build --profile development --platform ios
   ```

4. Install the build on your device and use it instead of Expo Go

**Pros:** Full notification support, works just like a real app  
**Cons:** Takes 10-20 minutes to build the first time

---

### **Option 2: Build a Real App (For Production)**

When you're ready to publish your app:

```bash
cd Health_Tracker/frontend
eas build --platform android  # Creates .apk file
# OR
eas build --platform ios      # Creates .ipa file
```

---

## 🧠 How Notifications Work (Simple Explanation)

### **Think of it like an alarm clock:**

1. **Schedule Notification** = Set alarm clock
   - You tell your phone: "Ring at 8:00 PM every day"
   - This is stored ON YOUR PHONE (not internet needed!)

2. **Notification Triggers** = Alarm rings
   - At 8:00 PM, your phone's operating system (Android/iOS) shows the notification
   - Works even if app is closed!

3. **User Taps Notification** = Opens app
   - Phone opens your app
   - App can do something (like mark medication as taken)

### **Technical Flow:**

```
User adds medication → App schedules notification → Phone stores it → Time arrives → Phone shows notification → User taps → App opens
```

---

## 🔧 How the Code Works

### **1. Checking if Notifications Available**

```javascript
// Check if we're in Expo Go
const isExpoGo = Constants.executionEnvironment === 'storeClient';

if (!isExpoGo) {
  // ✅ Notifications available - load the library
  Notifications = require('expo-notifications');
} else {
  // ❌ Expo Go - notifications won't work
  console.warn('Notifications not available in Expo Go');
}
```

**What it does:** Checks if you're using Expo Go. If yes, notifications are disabled.

---

### **2. Requesting Permission**

```javascript
// Ask user: "Can this app send notifications?"
const { status } = await Notifications.requestPermissionsAsync();

if (status === 'granted') {
  // ✅ User said yes - notifications will work
} else {
  // ❌ User said no - notifications won't work
}
```

**What it does:** Like asking "Can I set alarms on your phone?" User must say yes.

---

### **3. Scheduling a Notification**

```javascript
// Schedule notification for 8:00 PM
await Notifications.scheduleNotificationAsync({
  content: {
    title: '💊 Time for Medicine',
    body: 'Take your medication now!',
  },
  trigger: {
    hour: 20,    // 8 PM
    minute: 0,
    repeats: true  // Repeat every day
  }
});
```

**What it does:** Like setting an alarm for 8:00 PM that repeats daily.

---

### **4. When Notification Arrives**

```javascript
// Listen for when notification appears
Notifications.addNotificationReceivedListener((notification) => {
  console.log('Notification received!', notification);
  // App can do something here (like save to history)
});
```

**What it does:** When notification shows up, do something (like log it).

---

## 🚨 Common Issues & Fixes

### **Issue 1: "Notifications not available in Expo Go"**

**Problem:** You're using Expo Go app (the QR code scanner)

**Fix:** 
- ✅ Use a development build (see Option 1 above)
- OR build a real app (Option 2)

---

### **Issue 2: "Notification permissions denied"**

**Problem:** User clicked "No" when asked for permission

**Fix:**
1. Go to phone Settings → Apps → Your App → Notifications
2. Enable notifications
3. Restart app

---

### **Issue 3: Notifications not showing**

**Checklist:**
- ✅ Not using Expo Go? (must use development build or real app)
- ✅ Permission granted? (check phone settings)
- ✅ Notification scheduled correctly? (check app logs)
- ✅ Time hasn't passed? (check if time is in the future)
- ✅ Phone not in "Do Not Disturb" mode?

---

## 📱 Testing Notifications

### **Quick Test:**

1. **Schedule a test notification for 2 minutes from now:**
   ```javascript
   await Notifications.scheduleNotificationAsync({
     content: {
       title: 'Test Notification',
       body: 'This is a test!',
     },
     trigger: {
       seconds: 120  // 2 minutes from now
     }
   });
   ```

2. **Wait 2 minutes**
3. **Notification should appear!**

---

## 🎯 Summary

**For Notifications to Work:**
1. ❌ **Cannot use Expo Go** (use development build instead)
2. ✅ **Must request permission** (user must allow)
3. ✅ **Must schedule notifications** (tell phone when to ring)
4. ✅ **Must be on real device** (not simulator - notifications work but testing is harder)

**Simple Rule:** Expo Go = No notifications. Development Build or Real App = Notifications work! ✅

---

## 📚 More Resources

- [Expo Notifications Docs](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [Development Builds Guide](https://docs.expo.dev/develop/development-builds/introduction/)
- [EAS Build Guide](https://docs.expo.dev/build/introduction/)

---

**Remember:** If you're testing and see "Notifications not available in Expo Go" - that's normal! You need a development build or real app for notifications to work. 🎉
