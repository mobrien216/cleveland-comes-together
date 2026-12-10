# Cleveland Comes Together

A scroll-driven landing page. As visitors scroll, the camera flies over a real 3D satellite view of Cleveland and Cuyahoga County while the story plays out:

1. **Cleveland comes together.** The view starts wide over the county.
2. **Generosity comes together.** Gifts rise from communities across the county into one shared fund above Public Square.
3. **Invested to grow.** The camera drops in over downtown and the growth line rises from the fund.
4. **Grants benefit Cleveland.** Grants go out to 13 neighborhoods, each lighting up in its Impact Agenda pillar color.

**Overlays:** a dark green wash keeps the text readable through steps 1–3. When the grants go out, it lifts to a light, warm wash (a brighter tomorrow), and the caption panel switches to white.

## Map layers (hybrid)

| Layer | What it shows | When | Cost / terms |
|---|---|---|---|
| **Public base**: USGS satellite imagery on real elevation (Terrain Tiles, AWS Open Data) | The whole county, the shoreline, rivers and street grid | Always | Free, public data. Credit shown on screen and in the footer |
| **Google Photorealistic 3D Tiles** | Real 3D building shapes, trees and streets | Only when a key is set in `js/config.js` | Google Maps Platform billing (Map Tiles API). Google's credits must stay visible on screen (the page does this). Tiles stream live and may not be saved or pre-rendered |

Without a key, the page works as-is on the public layer. Close-up shots over downtown look soft without the Google layer. That layer is what adds the real buildings.

## Turning on the photorealistic 3D city

This needs someone with authority over a Google Cloud account and billing (IT and finance). It is not something to set up on a personal account.

1. In Google Cloud Console, create or choose a project with billing on, and enable the **Map Tiles API**.
2. Create an API key. **Restrict it** to the site's web address (HTTP referrers) and to the Map Tiles API only. Set a daily quota cap.
3. Add the key. This repository is public, so don't commit it in `js/config.js`. For local testing, copy `js/config.local.example.js` to `js/config.local.js` and paste the key there. That file is git-ignored. For a published site, add the site's address to the key's website restrictions first, then decide with IT how the key gets onto the hosted copy.
4. Check Google's current pricing and the Map Tiles API terms, including the attribution and logo requirements, with whoever owns vendor terms.

The key can be seen in the page source. That is normal for browser map keys, and it is why the restrictions in step 2 matter.

## Run it locally

```powershell
node serve.mjs
```

Then open http://localhost:5173. There is no build step. Three.js and the 3D tiles library load from the jsDelivr CDN at pinned versions (see the import map in `index.html`).

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the site whenever `main` changes. It can also be run by hand from the Actions tab.

One-time setup, in this order:

1. In Google Cloud Console, add the live address to the key's website restrictions, for example `https://mobrien216.github.io/cleveland-comes-together/*`. Keep the localhost entry.
2. In this repository, go to Settings > Secrets and variables > Actions and add a secret named `GOOGLE_MAPS_KEY` containing the key.
3. Go to Settings > Pages and set Source to **GitHub Actions**.
4. Run the workflow (merge to `main`, or Actions > Publish to GitHub Pages > Run workflow).

The workflow writes the key into `js/config.local.js` in the published copy only. Without the secret, the site publishes on the public satellite layer. The published page can still be read in the browser, so the key's restrictions and daily cap stay important.

The page carries a `noindex` tag so search engines leave it out while it is a demo. Remove that line in `index.html` once Communications approves a public launch.

## Files

- `index.html`: page markup and copy
- `css/site.css`: brand tokens, overlays and layout
- `js/main.js`: map layers, camera path, story animation
- `js/places.js`: the fund location, gift origins and grant neighborhoods (all illustrative)
- `js/config.js`: site settings (the Google key stays empty here)
- `js/config.local.example.js`: template for the private, git-ignored `js/config.local.js`
- `.github/workflows/pages.yml`: publishing to GitHub Pages
- `assets/logo.png`: Cleveland Foundation logo

## Tuning

- **Camera path:** the `K` keyframes in `js/main.js`. Each one sets the scroll position, the point looked at, the distance, the compass heading and the downward tilt.
- **Overlay timing and strength:** the `ui()` function in `js/main.js` and the `.wash-dark` / `.wash-light` styles in `css/site.css`.
- **Places:** `js/places.js`.

## Before publishing

- The neighborhoods, gifts and growth line are **illustrative**, and the page says so. Communications should review the copy and disclaimers.
- If real grant data replaces the illustrative neighborhoods, it should come from approved sources.
- Add the Paralucent font file at `fonts/paralucent-bold.woff2`. Until then the page falls back to Aptos or the system font.
