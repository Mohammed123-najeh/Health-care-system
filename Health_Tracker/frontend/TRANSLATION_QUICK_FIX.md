# Quick Fix for Translation Service Error

## Error
```
Unable to resolve "@react-native-ml-kit/translate"
```

## Solution Options

### Option 1: Install Package (Recommended)
Even if you're not using translation yet, install it to prevent the error:

```bash
cd Health_Tracker/frontend
npm install react-native-mlkit-translate --legacy-peer-deps
```

**Note:** Use `--legacy-peer-deps` because the package requires React 16, but your project uses React 19. This is safe for optional dependencies.

Then restart Metro:
```bash
npx expo start --clear
```

**Alternative:** If you get compatibility errors, use Option 2 (stub service) until you're ready to set up translation properly.

### Option 2: Use Stub Service (Temporary)
If you don't want to install ML Kit right now:

1. Backup the current service:
```bash
cd Health_Tracker/frontend/app/services
cp translationService.jsx translationService.backup.jsx
```

2. Use the stub:
```bash
cp translationService.stub.js translationService.jsx
```

3. Restart Metro:
```bash
npx expo start --clear
```

**Note:** Translation won't work with the stub, but the app will run without errors.

### Option 3: Comment Out Translation (Temporary)
If you want to disable translation temporarily:

1. In `report-detail.jsx`, comment out the TranslationModal import and usage
2. The action sheet will still show "Translate" but it won't work

## Why This Happens

Metro bundler analyzes all `require()` calls at build time, even in try-catch blocks. The package must be installed for Metro to resolve it, even if the code handles it gracefully at runtime.

## Long-term Solution

When you're ready to use translation:
1. Install: `npm install react-native-mlkit-translate`
2. Install dev client: `npx expo install expo-dev-client`
3. Rebuild: `npx expo prebuild && npx expo run:android`

**Note:** This package currently supports Android only.

See `OFFLINE_TRANSLATION_SETUP.md` for full setup instructions.

