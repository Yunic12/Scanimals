# Scanimals 🐾

A TikTok-style social app for pets whose main feature is a **digital pet ID**: every pet gets a QR tag that
opens a finder screen with the pet's photo, medical notes and a way to contact the owner.

Built with Expo SDK 54, React Native, TypeScript and Expo Router.

## Features
- **Accounts:** sign up, log in, forgot/reset password, change password, delete account (stored on the device)
- **Pet ID card:** per-pet QR code, microchip or `SCN-` tag id, vaccination badge, lost mode
- **Finder screen:** scanned pet details, call the owner, send GPS location by SMS or share sheet
- **Lost-pet alerts:** broadcast per pet, community alerts, sighting reports
- **Health passport:** vaccine records with due dates, status colours, phone reminders 7 days before and on the day
- **Pet profile:** photo, weight log with chart
- **Feed:** vertical clips, double-tap like, comments, "My pets" filter, posts saved between launches
- **Profile tab:** privacy switch for sharing your phone number, account tools

## Run it
```bash
npm install
npx expo install react-native-qrcode-svg expo-location expo-image-picker expo-file-system expo-notifications @react-native-community/datetimepicker
npx expo start -c
```
Scan the QR code with **Expo Go** (SDK 54) on your phone.

## Build an installable Android APK
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

## Project structure
| Path | What it holds |
| --- | --- |
| `app/(auth)` | login, sign up, forgot password |
| `app/(tabs)` | Home, Feed, Health, Alerts, Profile |
| `app/finder-view.tsx` | screen a finder sees after scanning a tag |
| `app/pet-profile.tsx` | pet profile and weight log |
| `context/AppContext.tsx` | accounts, pets, lost status, persistence |
| `components/` | shared UI (buttons, fields, pass card, avatar, date picker) |
| `utils/` | health-date logic, reminders, ID completeness |
| `supabase/schema.sql` | backend schema for the planned move to Supabase |

## Known limitations
- All data lives on the phone (AsyncStorage), and passwords are stored unhashed. A backend is needed before real use.
- A stranger's phone can only open a tag if it has the app, until the public finder page (Supabase) is built.
- Feed clips are emoji or photos, not video.

## Optional: cloud backup and public QR page (Supabase)
1. Create a free project at supabase.com, then run `supabase/schema.sql` in the SQL editor.
2. In Authentication → Providers → Email, turn **off** "Confirm email" (demo setting).
3. `npx expo install @supabase/supabase-js react-native-url-polyfill`
4. Copy `.env.example` to `.env` and fill in the project URL and anon key.
5. Edit the two values at the top of the script in `web/finder.html`, host that single file (Netlify drop, Vercel or GitHub Pages), and put its address in `EXPO_PUBLIC_FINDER_URL`.
Preview the page without a backend by opening `web/finder.html?demo=1`.
