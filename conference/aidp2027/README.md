# AIDP 2027 website

The AIDP 2027 conference website is built in this directory. It is intentionally not linked from the published AIDP 2026 navigation, and every HTML page includes `noindex, nofollow` while conference details are being confirmed.

The homepage includes a **Conference heritage** section with a photo carousel from AIDP 2026, plus links to the completed conference website and Programme Booklet. The carousel photographs are stored in `images/heritage/` and credited to the AIDP 2026 conference photo collection.

## Current status

- Site layout, responsive navigation, and core pages are in place.
- Pre-arrival information follows the 2026 guidance except weather and venue-specific travel arrangements, which remain TBD.
- Dates, venue, contact address, leadership, and organizing units remain TBD.
- Speakers, scientific programme, registration and poster workflows, programme booklet, and webinar policy remain TBD.
- Registration and poster submission stay closed until privacy, CAPTCHA, retention, deadlines, and organizer workflows are approved.

## Before publication

1. Confirm dates, venue, contact address, leadership, and organizing units.
2. Add confirmed speakers with official affiliations, verified biographies, and locally stored portraits.
3. Publish the scientific programme, session chairs, meal arrangements, maps, and webinar policy.
4. Configure a separate registration instance with `EVENT_SLUG=aidp2027`, `EVENT_REFERENCE_PREFIX=AIDP27`, `STATIC_SITE_PATH=conference/aidp2027`, and a new `DATA_DIR`.
5. Keep `REGISTRATION_OPEN=false` and `POSTER_OPEN=false` until privacy, CAPTCHA, retention, deadlines, and organizer workflows are approved.
6. Remove `noindex, nofollow` and add the site to public navigation only after all content is approved.
7. Run service tests, a clean Jekyll build, desktop and mobile visual checks, and link validation.
