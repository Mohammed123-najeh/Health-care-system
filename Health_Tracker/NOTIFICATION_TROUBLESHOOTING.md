# 🔔 Notification Troubleshooting Guide

## ❌ Problem: Notifications Don't Appear at Scheduled Time

### **Step 1: Check if You're Using Expo Go**

**How to Check:**
- Look at your terminal/console logs
- If you see: `⚠️ Running in Expo Go - Push notifications are not available`
- **Then:** Notifications **WILL NOT WORK** in Expo Go

**Solution:** You MUST use a development build or production app (not Expo Go)

---

### **Step 2: Check Notification Permissions**

**On Android:**
1. Go to: Settings → Apps → Your App → Notifications
2. Make sure notifications are **ENABLED**
3. Check that "Medication Reminders" channel is enabled

**On iOS:**
1. Go to: Settings → Your App → Notifications
2. Make sure "Allow Notifications" is **ON**

**In App:**
- When you add a medication, you should see a permission popup
- Click **"Allow"** or **"Yes"**

---

### **Step 3: Check Console Logs**

When you add a medication, look for these logs:

**✅ Good Logs (Notifications Working):**
```
📅 Scheduling notifications for: Aspirin
✅ Notification permissions granted
📅 Scheduling notification for Aspirin at 1/20/2025, 8:00:00 PM
✅ Notification scheduled with ID: abc123 for 1/20/2025, 8:00:00 PM
✅ Scheduled 64 daily notifications for 8:00 PM
✅ Total notifications scheduled: 64
```

**❌ Bad Logs (Notifications NOT Working):**
```
⚠️ Cannot schedule notifications - not available in Expo Go
```
**OR**
```
❌ Notification permissions denied
```
**OR**
```
⚠️ WARNING: No notifications were scheduled!
```

---

### **Step 4: Test with Immediate Notification**

Add this test function to verify notifications work:

**In your app console/terminal, run:**
```javascript
// Test notification in 10 seconds
import notificationService from './app/services/notificationService';

// Test immediately
notificationService.sendTestNotification();
```

**Expected Result:**
- Notification appears in 5 seconds
- If it doesn't appear → Notifications are not working on your device

---

### **Step 5: Check Scheduled Notifications**

**Add this debug code temporarily:**

```javascript
// After adding medication, check what was scheduled
const scheduled = await notificationService.getAllScheduledNotifications();
console.log('All scheduled notifications:', scheduled);
```

**What to Look For:**
- Should see your medication notifications in the list
- Each notification should have a future date/time
- If list is empty → Nothing was scheduled

---

## 🐛 Common Issues & Fixes

### **Issue 1: "Notifications not available in Expo Go"**

**Problem:** Using Expo Go app

**Fix:**
1. Build a development build:
   ```bash
   cd Health_Tracker/frontend
   eas build --profile development --platform android
   ```
2. Install the APK on your device
3. Use that instead of Expo Go

---

### **Issue 2: "No notifications were scheduled"**

**Possible Causes:**
1. **Time already passed today** → Notifications scheduled for tomorrow
2. **Start date in future** → Notifications start from start date
3. **All times in past** → Check your medication times

**Fix:**
- Set medication time to **2-5 minutes from now** for testing
- Make sure start date is **today or in the past**

---

### **Issue 3: "Permission denied"**

**Problem:** User denied notification permission

**Fix:**
1. Go to phone Settings → Apps → Your App → Notifications
2. Enable notifications
3. Restart app
4. Try adding medication again

---

### **Issue 4: Notification scheduled but doesn't appear**

**Check:**
1. **Phone in Do Not Disturb mode?** → Turn off
2. **App notifications disabled in phone settings?** → Enable
3. **Time zone correct?** → Check phone time zone
4. **Phone time correct?** → Check phone clock

**Test:**
- Schedule a test notification for 1 minute from now
- If it doesn't appear → Device/OS issue, not app issue

---

## ✅ Quick Test Checklist

Before reporting an issue, check:

- [ ] Not using Expo Go? (Using development build or production app)
- [ ] Notification permissions granted? (Check phone settings)
- [ ] Medication time is in the future? (Not in the past)
- [ ] Start date is today or past? (Not in future)
- [ ] Console shows "✅ Notification scheduled"?
- [ ] Phone not in Do Not Disturb mode?
- [ ] App notifications enabled in phone settings?
- [ ] Test notification works? (5 second test)

---

## 🔍 Debug Commands

**In your app, add this to test:**

```javascript
// 1. Check if notifications available
console.log('Notifications available:', notificationService.isAvailable());

// 2. Check permissions
const perms = await Notifications.getPermissionsAsync();
console.log('Permission status:', perms.status);

// 3. Get all scheduled notifications
const all = await notificationService.getAllScheduledNotifications();
console.log('Scheduled count:', all.length);

// 4. Test notification (5 seconds)
await notificationService.sendTestNotification();
```

---

## 📱 Platform-Specific Notes

### **Android:**
- Notifications work in development builds ✅
- Need notification channel configured ✅ (already done)
- Check: Settings → Apps → Your App → Notifications

### **iOS:**
- Notifications work in development builds ✅
- Need permission granted ✅
- Check: Settings → Your App → Notifications

---

## 🎯 Most Likely Issue

**90% of the time, the issue is:**

1. **Using Expo Go** → Notifications don't work
   - **Solution:** Build development build

2. **Permissions denied** → User clicked "No"
   - **Solution:** Enable in phone settings

3. **Time in past** → Notification scheduled for tomorrow
   - **Solution:** Set time 2-5 minutes from now for testing

---

## 💡 Quick Fix Test

**To quickly test if notifications work:**

1. Add a medication
2. Set time to **2 minutes from now**
3. Enable notifications
4. Save medication
5. Wait 2 minutes
6. Notification should appear!

**If it doesn't appear:**
- Check console logs for errors
- Check phone notification settings
- Make sure you're not using Expo Go

---

**Remember:** Notifications are stored on your **device's operating system**, not in the app. Once scheduled, they work even if the app is closed! 🔔
