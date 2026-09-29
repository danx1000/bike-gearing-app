# Bikes Explained prototype

The saved M7 interactive prototype v0.6.1 is in `prototype/index.html`.
It is copied unchanged from `Bike_App_M7_Interactive_Prototype_v0.6.1.html`.
Source SHA-256: `f4ae27ba4c5a55f6b626cd065d09597d9f9ee8a259566818062d47ddee97ec02`.

The prototype is a standalone HTML file with embedded styles and JavaScript. Open it in a browser for local review. The React/Vite application and calculation modules at the repository root remain a separate development workstream.

## Cloudflare Pages settings

Connect this private repository to a new Cloudflare Pages project:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | `prototype` |
| Build command | `exit 0` |
| Build output directory | `.` |

Using `prototype` as the root isolates this static deployment from the root application's package installation and build. The published folder contains only `index.html`.

After deployment, use the Pages project's Custom domains screen to add `prototype.bikesexplained.com` in the Cloudflare account that owns the domain. The requested sharing mode is public, with no visitor login. Keep the source repository private.

Connecting Cloudflare, setting the custom domain, and testing the live site are separate steps; adding these files does not itself perform them. Complete the project's security release checks before initial public deployment.

To update the hosted prototype, replace `prototype/index.html` with the next reviewed version and commit it to the configured production branch. Once connected, Cloudflare will deploy changes automatically.

Reference: https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
