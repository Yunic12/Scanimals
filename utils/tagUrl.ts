import * as Linking from 'expo-linking';

// If you host the public finder page (web/finder.html), set EXPO_PUBLIC_FINDER_URL and every QR
// opens it in any phone's browser. Without it, the QR opens the app (works only where it is installed).
const FINDER = process.env.EXPO_PUBLIC_FINDER_URL;

export const tagUrl = (chip: string) =>
  FINDER
    ? `${FINDER}${FINDER.includes('?') ? '&' : '?'}chip=${encodeURIComponent(chip)}`
    : Linking.createURL('/finder-view', { queryParams: { chip } });
