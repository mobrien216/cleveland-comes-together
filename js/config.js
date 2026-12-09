/* Site settings.
   googleMapsKey: a Google Maps Platform API key with the "Map Tiles API" enabled. When set, Google's
   photorealistic 3D city (real building shapes, trees, streets) streams in on top of the public
   satellite layer. Leave it empty and the page still works with public USGS imagery and elevation.

   This key is visible to anyone who views the page source (that is how browser map keys work).
   Before publishing, restrict it in Google Cloud Console to the site's web address (HTTP referrer)
   and to the Map Tiles API only, and set a daily quota cap.

   This repository is public, so don't put the key here. For local testing, copy
   js/config.local.example.js to js/config.local.js and put the key there. That file is git-ignored. */
window.CCT_CONFIG = {
  googleMapsKey: ''
};
