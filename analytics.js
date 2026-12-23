/**
 * Google Tag Manager, on the public site only: pages opened from disk or a local server are not counted.
 * No analytics cookies in the EU, the EEA, the UK and Switzerland, where they need the reader's consent; no ad data anywhere.
 */
(() => {
if (location.hostname !== 'baronets-turk.github.io') return;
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
