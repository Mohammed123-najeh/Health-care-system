# Run Health Tracker on Web

## Quick start

```bash
cd Health_Tracker/frontend
npm install
npm run web
```

Then open **http://localhost:8081** (or the URL shown in the terminal) in your browser. If port 8081 is in use (e.g. Expo already running), run `npx expo start --web --port 8082` and use **http://localhost:8082**.

## Prerequisites

- Node.js 18+
- npm or yarn

## Web-specific optimizations

- **Notifications**: Disabled on web (no push).
- **Image picker**: "Choose from library" only on web (no camera).
- **ActionSheet**: Uses `Alert` on web; `ActionSheetIOS` only on iOS.
- **Tab bar**: Web-friendly height and padding.
- **API**: Use your backend URL in `.env` or `app/services/api.jsx` (e.g. `http://localhost:8000` for local Laravel).

## Build static web output

```bash
npx expo export --platform web
```

Output goes to `dist/`. Serve with any static host (e.g. `npx serve dist`).

## Troubleshooting

- **Blank screen**: Check browser console; ensure API base URL is correct and CORS allows your frontend origin.
- **Charts not rendering**: Ensure `react-native-svg` and `react-native-chart-kit` are installed; they support web.
- **OAuth / Google login**: Configure web client ID and redirect URIs for your web origin in Google Cloud Console.
