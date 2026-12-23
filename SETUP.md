# Pearl Dreams Safaris testimonials

## Files

- `testimonial.html` and `testimonial-public.js` provide the guest form and approved gallery.
- `admin-site.html` is your supplied admin console with a Testimonial approval panel in Reviews.
- `testimonial-admin.js` manages approval, rejection and returning submissions to pending.
- `testimonial-config.js` contains the public Firebase and Cloudinary settings.
- `testimonials.rules.txt` contains the Firestore rule block to merge into your existing rules.

## Setup

1. Copy the HTML and JavaScript files to your website together. The styled testimonial page uses your existing pd-pages.css, hero image, fonts and site navigation assets. Keep your existing site assets and scripts used by the admin console, including `pd-core.js`, `pd-admin.js`, `pd-site.js`, `pd-ai.js`, `pd-media.js` and `guide-videos-data.js`.
2. In `testimonial-config.js`, check the Firebase project, Cloudinary cloud name and unsigned upload preset. The supplied console uses `jhxsn43g` and `Pearl_Gallery`. Confirm that the preset permits unsigned image and video uploads and enforces appropriate file size and format limits. Change the cloud name in the rule block if you change it in the configuration.
3. In Firebase Authentication, enable Anonymous and Email/Password sign-in. Verify the admin account `pearldreamssafaris@gmail.com`. Change the email in `testimonial-admin.js`, the console allowlist and the rules together if your actual admin differs.
4. Merge `testimonials.rules.txt` inside the existing `match /databases/{database}/documents` block in Firestore Rules. Keep the other collection rules. The console’s Data Center also contains an updated copy of the rules from the supplied code. Review it against your deployed rules before publishing. Ensure no broader rule permits public reads or updates of pending testimonials. Publish the rules in Firebase.
5. Open `testimonial.html` on your hosted site, submit a story, then sign in to `admin-site.html` and open Reviews. Approve the entry to publish it. Rejection and returning to pending remove it from the public gallery on the next load.

## Notes

The public page reads only documents with `status: approved` from `testimonials`. Existing documents in `reviews` are managed separately by the original console. A submitted media file is uploaded to Cloudinary immediately and its URL is stored in Firestore with pending status. Cloudinary delivery URLs can be accessed by anyone who has them. Use authenticated Cloudinary delivery and server-side signing if pending media must be private. If the Firestore write fails after an upload, the uploaded file may need manual cleanup in Cloudinary. Unsigned uploads can be abused, so configure preset restrictions and consider server-side rate limiting for a public site. Never put a Cloudinary API secret in browser code.
