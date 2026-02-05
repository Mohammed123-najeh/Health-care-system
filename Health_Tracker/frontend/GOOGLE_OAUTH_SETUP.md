# Google OAuth "Access Blocked" – Setup for Phone (Expo)

If you see **"Access Blocked"** when signing in with Google on your phone, it is usually due to redirect URIs or OAuth app configuration. Follow these steps.

---

## 1. Add redirect URIs in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Open your **OAuth 2.0 Client ID** (type **Web application**).
3. In **Authorized redirect URIs**, add **all** of these that apply:

   | Environment        | Redirect URI                         | When to use                |
   |--------------------|--------------------------------------|----------------------------|
   | **Expo Go (phone)**| `https://auth.expo.io/@YOUR_USERNAME/my-health` | Testing in Expo Go app     |
   | **Dev/standalone** | `myhealth://auth`                    | EAS / dev / production app |
   | **Web**            | `http://localhost:8081`              | Local web                  |

### Finding your Expo Go redirect URI

When you run the app in **Expo Go** and tap "Continue with Google", the dev console logs the exact URI, for example:

```
📋 Add this redirect URI to Google Cloud Console (Expo Go): https://auth.expo.io/@your-expo-username/my-health
```

Add that **exact** URL to **Authorized redirect URIs** in the same OAuth client.

If you don’t see that log:

- Run `expo login` and use an Expo account (not `@anonymous`).
- Start the app with `npx expo start` and open it in Expo Go, then try Google sign-in again and check the logs.

---

## 2. OAuth consent screen: add test users (while in "Testing")

If the app is in **Testing**:

1. **APIs & Services** → **OAuth consent screen**.
2. Under **Test users**, click **+ ADD USERS**.
3. Add the **Gmail addresses** you use to sign in on the phone.

If a Google account is not in the test users list, Google can show **"Access Blocked"** even when redirect URIs are correct.

---

## 3. Android: custom URI scheme (for `myhealth://auth`)

If you use **`myhealth://auth`** (e.g. in dev/standalone builds) and still get errors on Android:

1. In **Credentials**, open your **Web application** OAuth client.
2. Open **Advanced** / **Additional settings** (or similar, depending on console layout).
3. Enable use of **custom URI schemes** / **Custom URI scheme** if such an option exists.

(Exact labels can vary; the goal is to allow a non-https redirect like `myhealth://auth` for this client.)

---

## 4. Summary checklist

- [ ] **Expo Go**: `https://auth.expo.io/@YOUR_EXPO_USERNAME/my-health` added to **Authorized redirect URIs** (use the value from the dev log).
- [ ] **Dev/standalone**: `myhealth://auth` added to **Authorized redirect URIs**.
- [ ] **Web (local)**: `http://localhost:8081` added if you test on web.
- [ ] **OAuth consent screen**: If in **Testing**, your Google account(s) are in **Test users**.
- [ ] **Expo Go**: You are logged in with `expo login` (not `@anonymous`) when developing.

After changing redirect URIs or test users, wait a short time and try again; cached OAuth settings can take a few minutes to update.

---

## 5. If you see a token/backend error after the Google screen

If "Access Blocked" is fixed but you then get an error when finishing sign-in (e.g. token or backend error), the app may be using a **Web** OAuth client from the phone, which can be stricter. In that case you may need to:

- Use a **development** or **production** build (with `myhealth://auth`) instead of Expo Go, or  
- In Google Cloud, create an **Android** OAuth client (package `com.yourcompany.healthtracker`, your signing SHA-1) and use that for the app; this would require code changes to use the Android client on Android.

For most cases, fixing redirect URIs and test users is enough.
