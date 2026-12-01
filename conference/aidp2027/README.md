# AIDP 2027 website draft

This directory is a private planning template and is intentionally not linked from the published AIDP 2026 navigation. Every HTML page includes `noindex, nofollow`. The homepage also includes a restrained **Conference heritage** section linking to the completed AIDP 2026 website and Programme Booklet; preserve this evidence of prior conference delivery when expanding the draft.

Before publication:

1. Confirm dates, venue, contact address, leadership, and organizing units.
2. Replace every `To be announced` and remove the draft notice and `noindex` metadata.
3. Add only confirmed speakers with verified biographies and locally stored portraits.
4. Review schedule titles, chairs, meal access, maps, webinar policy, and booklet content.
5. Configure a separate registration instance with `EVENT_SLUG=aidp2027`, `EVENT_REFERENCE_PREFIX=AIDP27`, `STATIC_SITE_PATH=conference/aidp2027`, and a new `DATA_DIR`.
6. Keep `REGISTRATION_OPEN=false` and `POSTER_OPEN=false` until privacy, CAPTCHA, retention, deadlines, and organizer workflows are approved.
7. Run service tests, Jekyll build, desktop/mobile visual checks, and link validation before adding any public navigation link.
