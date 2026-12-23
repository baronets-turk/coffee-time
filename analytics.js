/**
 * Google Tag Manager, on the public site only: pages opened from disk or a local server are not counted.
 * No analytics cookies in the EU, the EEA, the UK and Switzerland, where they need the reader's consent; no ad data anywhere.
 * ?me=1 on any page stops counting this browser on the whole site, ?me=0 counts it again.
 * The first ?me=1 stays in the address so that it can be bookmarked; later ones are removed, so that a copied link doesn't carry it.
 */
(() => {
if (location.hostname !== 'baronets-turk.github.io') return;
const KEY = 'coffee-time:me', url = new URL(location.href), me = url.searchParams.get('me');
let mine = false;
try {
  const known = localStorage.getItem(KEY) === '1';
  if (me === '1') localStorage.setItem(KEY, '1');
  if (me === '0') localStorage.removeItem(KEY);
  mine = localStorage.getItem(KEY) === '1';
  if (me === '0' || (me === '1' && known)) {
    url.searchParams.delete('me');
    history.replaceState(history.state, '', url);
  }
} catch {
  mine = me === '1';
}
if (mine) return;
const ID = 'GTM-5ZPS4KNJ';
const ASK_FIRST = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
const NO_ADS = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('consent', 'default', { ...NO_ADS, analytics_storage: 'granted' });
gtag('consent', 'default', { ...NO_ADS, analytics_storage: 'denied', region: ASK_FIRST });
dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
const script = document.createElement('script');
script.async = true;
script.src = 'https://www.googletagmanager.com/gtm.js?id=' + ID;
document.head.append(script);
})();
