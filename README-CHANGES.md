# What changed (this update)

## Do these 3 things first
1. **Publish `firestore.rules`** (Firebase console > Firestore > Rules). It now allows public reading of `siteContent`, `destinations`, `team` and *approved* `testimonials`, and lets visitors submit a *pending* testimonial. Both admin emails are included.
2. **Sign in once** at `/admin-site.html` (Website Studio) with the admin account, then use it for everything below.
3. **WeTravel:** `pd-data.js` still carries the old Brendava WeTravel address and package codes. In Studio > Settings enter *your* WeTravel address and organisation id, and replace the package `uuid` values in `pd-data.js` (`packages`) with your own, otherwise "Book & pay" opens the old account.

## Home page (`index.html`, `pd-home.js`, `pd-home.css`)
- Hero background can be a **photo or video** set in Studio > Hero. Reviews **slide across the hero**. Flags for Uganda, Rwanda, Kenya, Tanzania in the hero and on each country card.
- Gallery sliders are fed by the photos/videos you upload (Firestore `gallery`, `photos`, `videos`, Cloudinary tag `pearl_photos`) and link to Photos and Video gallery.
- Destinations: sliding row linking to every destination page. Explore the site: animated tab panels. Staff: sliding row (Studio > Team). Guest stories removed.

## Pages
- `about.html` rebuilt (story, mission, process, countries, team slider, FAQ, reviews). No Brendava content.
- `destination.html`: 41 destinations, search and country filter; each opens `destination-detail.html?d=...` (Read more).
- `testimonial.html`: visitors send text + photo. Photo goes to **Cloudinary**, text to **Firebase**; you approve in Studio > Testimonials.
- `get-started.html`: 5-step booking flow with transitions, live summary, saved progress, WeTravel checkout and "send my plan" (email + `bookings`).
- `stories.html` deleted. Brendava staff/agent-portal links removed from the home page and footer.

## Admin
- Studio tabs: Hero, Page text, Destinations, Testimonials, Team, Photos & videos, Bookings, Settings.
- On any rebuilt page add `?edit=1` (or use Studio > Page text) to click and edit text and photos directly.

## Languages and memory
- 50 languages (Google Website Translator) via the button in the header; choice is remembered.
- The site remembers language, name/email/phone, pages and destinations viewed, and the booking plan on that device only ("Forget my saved data" in the footer clears it).

## Not changed
`itineraries`, `featuredtrips`, `lodge`, `gallery`, `photos`, `services`, `Payments`, `terms`, `privacy`, `location`, `admin-news`, `admin.html` and the `brendava-*` files keep their old design and text. Ask and I will rebuild them the same way.
