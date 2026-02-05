# Medication Feature - Troubleshooting Guide

## ✅ Issues Fixed

### 1. Migration Error - "Identifier name too long"
**Fixed**: Changed unique constraint name from auto-generated to shorter custom name `med_log_unique`

### 2. Validation Error - "preg_match(): No ending delimiter"
**Fixed**: Replaced regex validation with Laravel's built-in `date_format:H:i` validation

### 3. Schedule Loading - "Validation failed"
**Fixed**: Updated parameter handling to properly extract `week_start` from query string

## 🎯 Current Status

All issues are resolved. The feature should now work perfectly!

## 🧪 Testing Steps

### Test 1: Add Medication
1. Open Medications tab
2. Tap "+" button
3. Fill form:
   - Name: "Test Med"
   - Dose: "100"
   - Unit: "mg"
   - Purpose: "Testing"
   - Keep default time "08:00"
4. Tap "Save Medication"
5. **Expected**: Success message, redirect to list
6. **If error**: Check backend logs and console

### Test 2: View Medication Detail
1. Tap a medication card
2. **Expected**: See medication details and weekly schedule
3. **If error**: Check that week_start parameter is being sent

### Test 3: Mark as Taken
1. In medication detail
2. Find today's date
3. Tap a time slot that has passed
4. **Expected**: Circle turns green with checkmark
5. **If error**: Check network tab for API response

## 🔍 Common Issues & Solutions

### "Failed to save medication"
**Cause**: Validation error or network issue
**Solution**: 
- Check all required fields are filled
- Ensure time format is HH:MM (e.g., "08:00", not "8:00")
- Check backend server is running
- View console logs for specific error

### "Failed to load medications"
**Cause**: API connection issue
**Solution**:
- Verify backend is running on port 8000
- Check API URL in `app/services/api.jsx`
- Ensure you're logged in (check auth token)

### "Failed to load medication"
**Cause**: Invalid medication ID or schedule parameter
**Solution**:
- Check medication exists
- Verify week_start parameter format (YYYY-MM-DD)
- Check backend logs

### Date/Time Picker Not Showing
**Cause**: Packages not installed or app not reloaded
**Solution**:
```bash
npm install
# Then restart Expo completely (Ctrl+C, then npx expo start)
```

### "Identifier name too long" during migration
**Cause**: MySQL constraint name limit (64 chars)
**Solution**: Already fixed with custom name `med_log_unique`

### "Cannot drop table referenced by foreign key"
**Cause**: Trying to rollback in wrong order
**Solution**: 
```bash
php artisan migrate:fresh
# Or manually drop medication_logs before medications
```

## 📊 Debugging Checklist

If something doesn't work, check these in order:

1. **Backend Server Running?**
   ```bash
   php artisan serve --host=0.0.0.0 --port=8000
   ```

2. **Migrations Ran?**
   ```bash
   php artisan migrate:status
   # Should show medications and medication_logs as migrated
   ```

3. **Packages Installed?**
   ```bash
   npm list @react-native-community/datetimepicker
   npm list @react-native-picker/picker
   # Should show version numbers
   ```

4. **Console Logs**
   - Open React Native Debugger
   - Check browser console for errors
   - Look for specific error messages

5. **Backend Logs**
   - Check `storage/logs/laravel.log`
   - Look for validation or database errors

## 🛠️ Quick Fixes

### Reset Medications Data
If you want to start fresh:
```bash
php artisan tinker
>>> App\Models\Medication::truncate();
>>> App\Models\MedicationLog::truncate();
>>> exit
```

### Clear App Cache
If the app behaves strangely:
```bash
cd Health_Tracker/frontend
rm -rf node_modules/.cache
npx expo start -c
```

### Reinstall Packages
If pickers don't work:
```bash
npm install
# For iOS only:
cd ios && pod install && cd ..
```

## ✅ Success Indicators

You'll know everything works when:

1. ✅ Medications tab shows in bottom navigation
2. ✅ Can add medication without errors
3. ✅ Medication appears in list with gradient card
4. ✅ Can tap card to see details
5. ✅ Weekly schedule displays 7 days
6. ✅ Can navigate between weeks
7. ✅ Can tap time slot to mark as taken
8. ✅ Time slot turns green when marked
9. ✅ Can edit medication
10. ✅ Can delete medication

## 📞 Getting Help

If you encounter an error:

1. **Note the exact error message**
2. **Check which action caused it** (add, edit, view, etc.)
3. **Look at console logs** for details
4. **Check backend logs** at `storage/logs/laravel.log`
5. **Verify API response** in network tab

## 🎉 Current Status

All known issues have been fixed:
- ✅ Migration constraint name fixed
- ✅ Validation regex fixed
- ✅ Schedule parameter handling fixed
- ✅ All packages installed
- ✅ All files linting clean

**The medication feature is ready to use!**

Just restart your app if needed and start tracking medications! 💊

