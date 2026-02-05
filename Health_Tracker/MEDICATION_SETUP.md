# Medication Feature - Quick Setup Guide

## Prerequisites
- Backend server running
- Frontend app configured
- User authenticated

## Step-by-Step Setup

### 1. Install Required NPM Packages

Open a terminal in the frontend directory:

```bash
cd Health_Tracker/frontend
npm install @react-native-community/datetimepicker@^8.2.0 @react-native-picker/picker@^2.7.5
```

### 2. Run Database Migrations

Open a terminal in the backend directory:

```bash
cd Health_Tracker/frontend/backend
php artisan migrate
```

You should see output like:
```
Migrating: 2025_01_18_000001_create_medications_table
Migrated:  2025_01_18_000001_create_medications_table
Migrating: 2025_01_18_000002_create_medication_logs_table
Migrated:  2025_01_18_000002_create_medication_logs_table
```

### 3. Restart the Application

#### Backend:
```bash
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000
```

#### Frontend:
```bash
cd Health_Tracker/frontend
npx expo start
```

Press `r` to reload the app or restart completely.

## Using the Medication Feature

### Adding Your First Medication

1. **Open the App** and login
2. **Tap the Medications tab** in the bottom navigation (pill icon)
3. **Tap the "+" button** in the top right
4. **Fill in the form**:
   - Name: e.g., "Aspirin"
   - Dose: e.g., "500"
   - Unit: Select "mg"
   - Purpose: e.g., "Pain relief"
   - Start Date: Today
   - Times: Add times like "08:00", "14:00", "20:00"
5. **Tap "Save Medication"**

### Tracking Your Medication

1. **Tap on a medication card** to open details
2. **View the weekly schedule** showing all days
3. **Tap a time slot** (circle with time) to mark it as taken
4. The circle will **turn green** with a checkmark
5. **Navigate weeks** using the arrow buttons

### Status Indicators

- **Gray Circle** = Pending (not taken yet)
- **Green Circle with ✓** = Taken (successfully marked)
- **Red Circle with ✗** = Missed (past time, not taken)

## Troubleshooting

### "Failed to load medications"
- Ensure backend server is running
- Check API base URL in `frontend/app/services/api.jsx`
- Verify user is authenticated

### "Validation failed"
- Check all required fields are filled
- Ensure times are in HH:MM format (24-hour)
- Start date must be before or equal to end date

### Date/Time Picker not showing
- Ensure packages are installed: `npm install`
- For iOS: `cd ios && pod install && cd ..`
- Restart the app completely

### Migration errors
- Check database connection in `.env`
- Ensure you're in the correct directory
- Try: `php artisan migrate:fresh` (WARNING: This will delete all data)

## Testing Checklist

- [ ] Medications tab appears in bottom navigation
- [ ] Can add a new medication
- [ ] Medication appears in list
- [ ] Can open medication detail
- [ ] Weekly schedule displays correctly
- [ ] Can navigate between weeks
- [ ] Can mark medication as taken (turns green)
- [ ] Status persists after refresh
- [ ] Can edit medication
- [ ] Can delete medication
- [ ] Multiple medications work correctly
- [ ] Multiple times per day work correctly

## Notes

- The feature automatically creates medication logs for scheduled times
- Missed medications are automatically marked as "missed" when past due
- You can only mark medications as taken if the scheduled time has passed
- Future time slots cannot be marked as taken (prevents accidental marking)
- All data is synced with the backend in real-time

## Support

If you encounter any issues:
1. Check browser/app console for error messages
2. Verify backend logs: `storage/logs/laravel.log`
3. Ensure all migrations ran successfully
4. Confirm packages are installed correctly

## Success Confirmation

You'll know everything is working when:
1. Medications tab shows in bottom navigation
2. You can add a medication without errors
3. The medication appears in the list with a gradient card
4. Opening the medication shows the weekly schedule
5. Tapping a time slot marks it as taken (green)

**The medication tracking feature is now ready to use!** 🎉

