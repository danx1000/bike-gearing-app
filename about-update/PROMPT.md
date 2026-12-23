# Task: add the About page and change the site from "we" to "I"

Work on the `preview` branch, following CLAUDE.md. Show me a short plan first and wait for my approval. Do not push. I push from GitHub Desktop.

The files are in this `about-update` folder. It is a handoff folder: do not commit it.

## Before editing
1. Confirm the working tree is clean. If it isn't, stop and tell me.
2. List the commits on `preview` that are not on `main`. They will go live with this change, so I need to see them.

## 1. Build /about/
- Create `content/about/index.njk` from `about-index.njk`. Adapt it to the current layout and macros. Keep the bio wording exactly as written, including the hyphens used as dashes.
- Put the three `.webp` files wherever the repo keeps its other photos, and fix the paths to match. Use the existing image component if it can do what is described here.
- `about-page-preview.html` shows the approved look. Match its layout, using the site's own header, footer, tokens and fonts.
- Banner: across the top, above the H1. Use the phone crop at 700 px and under.
- Portrait: floats right, 255 px wide, rounded corners, starting beside the opening line, with the bio wrapping around it. At 700 px and under: centered, 75% of the text width, no float.
- Leave out the "On this page" sidebar here if it squeezes the wrap.
- Put styles in the site stylesheet, not inline. It must read well in light and dark themes.
- Do not show a "Last reviewed" date.
- Link About from the footer and from the "How I see it" section on Home. Do not add it to the top menu. Check `_redirects` for any old /about/ rule, and add /about/ to the sitemap if there is one.

## 2. Change "we" to "I"
Rule: "I" for opinions, promises and Dan's own experience. "You" for advice. Neither for facts, or for what the quiz and calculator do.

Apply these. "Now" is a quick reference; match by meaning if punctuation differs.

| Page | Now | Change to |
| --- | --- | --- |
| Footer | We don't earn commissions, accept payment for coverage, or take free products from brands. If that ever changes, we'll say so clearly on every page it affects. | I don't earn commissions, accept payment for coverage, or take free products from brands. If that ever changes, I'll say so clearly on every page it affects. |
| Footer or Home link | More about our independence | More about my independence |
| Home | Answer five questions and we'll point at one or two types. | Answer five questions and get one or two types that fit. |
| Home | How we see it | How I see it |
| Choose a Bike | Answer five quick questions and we'll point you to the type that fits your riding. | Answer five quick questions to find the type that fits your riding. |
| Upgrade | So we've organized this section | So I've organized this section |
| Upgrade | Pick your goal and we'll walk you through | Pick your goal and I'll walk you through |
| Upgrade | We'll also help you find what upgrades will work on your bike. | I'll also help you find what upgrades will work on your bike. |
| Resources | organizations we'd point a friend to | organizations I'd point a friend to |
| Useful links | The good stuff we'd send a friend. | The good stuff I'd send a friend. |
| Independence, meta description | How we stay independent, and how we'll tell you | How I stay independent, and how I'll tell you |
| Independence | No brand or shop pays us to appear here, and we don't take free products in exchange for coverage. When we mention a website, tool or video, it's because we think it's useful. | No brand or shop pays me to appear here, and I don't take free products in exchange for coverage. When I mention a website, tool or video, it's because I think it's useful. |
| Independence | Our advice leans toward spending less, not more. | My advice leans toward spending less, not more. |
| Independence | Someday we may add shopping links that earn a small commission. If we do, we'll say so clearly before the first link on any page, and we'll never let it decide what we recommend. | Someday I may add shopping links that earn a small commission. If I do, I'll say so clearly before the first link on any page, and I'll never let it decide what I recommend. |
| Privacy | We don't want your data, so we don't collect it. | I don't want your data, so I don't collect it. |
| Privacy | Nothing you enter is sent to us. | Nothing you enter is sent to me. |
| Privacy | We don't get a list of who visited. | I don't get a list of who visited. |
| Privacy | We don't count visitors today. If we turn on Cloudflare Web Analytics later ... We'll update this page first. | I don't count visitors today. If I turn on Cloudflare Web Analytics later ... I'll update this page first. |
| Privacy | We link to shops ... their privacy rules apply, not ours. | I link to shops ... their privacy rules apply, not mine. |
| Terms, new first sentence of "Using this site" | (none) | BikesExplained is run by one person, Daniel Schrader. "I" and "me" on this page mean him. |
| Terms | We explain bikes and gear in general terms. We can't see your bike | I explain bikes and gear in general terms. I can't see your bike |
| Terms | We're not liable for | I'm not liable for |
| Terms | We work hard to keep things accurate | I work hard to keep things accurate |
| Terms | We link to other websites because they're useful. We don't control them and aren't responsible | I link to other websites because they're useful. I don't control them and I'm not responsible |
| Terms, heading | Our content | My content |
| Terms | We may update these terms. | I may update these terms. |
| Accessibility | Our goal; We want everyone; We aim to meet | My goal; I want everyone; I aim to meet |
| Accessibility | What we're still working on; We haven't finished testing | What I'm still working on; I haven't finished testing |
| Accessibility | Tell us about a problem; Tell us the page; We'll do our best | Tell me about a problem; Tell me the page; I'll do my best |

If the Privacy page is wrong about analytics today, tell me instead of rewording it.

Then search everything readers can see, including page metadata, data files, the quiz, the calculator and anything in `public/`, for whole words: we, we're, we've, we'll, we'd, our, ours, us. Include curly apostrophes. Show me each extra match with your proposed wording in the plan. Leave "US" (United States) and quoted names alone.

## 3. Keep it that way
- Add a check to `npm test` that fails if those words appear in the built pages, with a short allow list for real exceptions.
- Change the voice rule in CLAUDE.md and the site spec in `docs/` to the rule above. Update the independence statement in the spec, and update any calculator privacy note that must match the Privacy page.

## Check before you call it done
- `npm run check` (or `npm test` and `npm run build`) passes, with zero broken links.
- /about/ has no sideways scrolling at 320, 390 and 1280 px, in both themes.
- The email link opens mailto:hello@bikesexplained.com.
- Commit to `preview` with a clear message, then stop and tell me what to look at.
