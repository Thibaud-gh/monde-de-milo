import { Capacitor } from '@capacitor/core';

// The website opened from its icon on the iPad's home screen ("Add to Home Screen" in
// Safari): full screen, with no address bar.
function fromHomeScreen() {
  if (typeof window === 'undefined') return false;
  return (
    (navigator as { standalone?: boolean }).standalone === true ||
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)
  );
}
export const homeScreenApp = !Capacitor.isNativePlatform() && fromHomeScreen();
// What the child holds: the native iPad app or the home-screen web app. A browser tab is
// the parent's.
export const childApp = Capacitor.isNativePlatform() || homeScreenApp;
