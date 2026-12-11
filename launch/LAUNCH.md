# GSHM launch package

Launched December 11, 2026 on the existing Network Solutions hosting. The live
site is served from `/gshm-launch-20261211/`. The original `/public_html/` and
`/public_html.zip` were retained, and the complete backup and DNS export were
also downloaded locally. Do not remove them during launch follow-up.

The hosting pointer API reported an internal server error even though the server
applied the new directory. Verify actual live responses before trusting its
displayed pointer. The archive extractor skipped the hidden `.htaccess`; upload
that file separately and test the redirects after any future extraction.

All 104 live acceptance checks passed, including 54 redirect/retirement rules
and byte-for-byte verification of all 17 legacy PDFs. GA4 Realtime received
page_view, session_start and first_visit. Search Console domain ownership was
verified and the sitemap succeeded with 14 discovered pages.

The broken www CNAME was changed from kmhjnd3.sitelockcdn.net to gshm.org.
Both authoritative nameservers show the new value; recursive caches may retain
the previous value until their one-hour TTL expires. The www origin certificate
and redirect were verified against the current host. Mail records were preserved.
Hosting cache settings were restored to HTML one hour and CSS/scripts/images
four hours after a temporary refresh.

## Build and deploy

1. Run `npm run test:launch` and `npm test`. The launch test generates a fresh
   `dist/` production folder; that folder is disposable build output.
2. Deploy **the contents of `dist/`**, including hidden `.htaccess`, to the
   production document root. Do not upload the repository root: its pages are
   deliberately marked noindex for the GitHub review preview.
3. The production origin is `https://gshm.org/`. All 14 permanent visitor pages
   have matching canonical/OG URLs and are included in `sitemap.xml`. The empty
   announcement page and error page remain noindex. No sitemap dates are invented.
4. The packaged `.htaccess` is for Apache 2.4 with mod_rewrite and AllowOverride.
   Check that these are supported before uploading it. If HTTPS terminates at a
   proxy/CDN, adapt the HTTPS condition using that host's trusted proxy guidance
   to avoid a redirect loop. For another server, translate `redirect-manifest.json`
   into the provider's native rules. GitHub Pages does not execute `.htaccess`.
5. Set the canonical domain to gshm.org and provision certificates for both
   gshm.org and www.gshm.org. Redirect HTTP and www traffic to HTTPS/non-www.
   Preserve path and query strings. Do not use masked domain forwarding.

The PDF cache (`pdf/`) and generated package are excluded from Git. A fresh
checkout downloads all 17 originals from their existing public addresses and
verifies recorded checksums before building; a cached checkout can build offline.
Keep the full deployment archive and old-site backup so these documents remain
recoverable even if the live host is unavailable. A changed or missing PDF stops
the build instead of silently dropping it.

## Old URL preservation

`old-url-audit.json` records the public link crawl on December 11, 2026; it is not
an exhaustive inventory of unlinked historic pages. Check host files, access logs
and Search Console's indexed/linked URLs once access is available and extend
`routes.json` if additional routes are found.

- Eleven existing page topics redirect to matching `.html` pages.
- `/collections/` redirects to `/explore.html`.
- `/board/` and its variants return 410: the unconfirmed roster was removed and
  there is no approved replacement roster. No blanket homepage redirect is used.
- Both slash/no-slash and directory index variants are covered. `/index.html`
  and `/index.php` redirect to `/` without redirecting internal DirectoryIndex.
- All 17 existing `/pdf/` documents are retained byte-for-byte at their original
  addresses. `preserved-documents.json` records their SHA-256 checksums. Existing
  downloads under `/documents/` are also included. Retaining old public PDFs is
  for link continuity; it does not certify their rates/policies as newly updated.
- Keep permanent redirects for at least a year, preferably indefinitely.

## Search Console

Use the museum's existing Search Console property if available. Preserve existing
DNS verification TXT records and any HTML verification file before replacing the
site. Do not replace email, SPF, DKIM, DMARC or unrelated DNS records.

If needed, add the **Domain property `gshm.org`** in Google Search Console and add
its exact generated TXT verification record through the domain provider. The domain property was verified at launch. Keep its verification TXT record. A same-domain
website replacement does **not** need Search Console's Change of Address tool.

After deployment:

- Confirm `https://gshm.org/robots.txt` allows crawling and names the sitemap.
- Submit `https://gshm.org/sitemap.xml` in Search Console.
- Inspect the homepage, Visit and Explore URLs using the live URL test, then
  request indexing. Check that neither HTML nor server headers contain noindex.
- Review indexing, sitemap processing and new 404 reports after launch. Sitemap
  submission is a discovery aid, not a guarantee of indexing or ranking.

## Cutover and rollback

Before changing files or DNS, download the full old site (including hidden files
and verification files), export DNS, record the old web-host IP/target, and confirm
where museum email is hosted. Prefer staging the new files in a clean directory;
do not leave old directory indexes serving alongside the replacements. Retain the
backup outside the public document root. Switch only web-host records if moving
hosts; leave mail records alone. If validation fails, restore the old document
root or previous web-host target, keeping email records unchanged.

## Live acceptance checks

The local tests validate generated files and redirect-rule mappings. They do not
prove the actual hosting server accepts the configuration. Verify on that server:

- `/` responds 200, not a loop; `http://gshm.org/`, `https://www.gshm.org/` and
  `/index.html` redirect to `https://gshm.org/`.
- Every manifest 301 points directly to an existing 200 destination, including
  query-string requests. `/collections/` reaches Explore.
- `/board/` returns 410, and a made-up nested path returns 404, with functioning
  error-page links/assets. Missing pages must not return a false 200.
- All 17 `/pdf/` URLs still return their original documents.
- Mobile navigation, images, contact/directions links and downloads work.
- Accept analytics in a normal browser and confirm page_view/session_start in
  property 560861050, measurement ID G-6W8BS0Z6Q8. GitHub preview stays excluded.

References: [Google site migrations](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes),
[Google redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects),
[Apache per-directory rewrites](https://httpd.apache.org/docs/current/en/rewrite/htaccess.html).
