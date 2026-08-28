# Cerney Build Invoice PWA

This is a mobile-first Progressive Web App built around the supplied Cerney Build Word invoice template.

## Included
- `index.html`, `styles.css`, `app.js`
- `manifest.webmanifest` and `sw.js` for PWA installation/offline caching
- The two embedded images from the supplied Word template: stone-wall illustration and signature
- Local draft saving and invoice history
- Live total calculation
- PDF generation in-browser, with Share on supported phones and download fallback

## Run it

A PWA must be served over HTTP(S), not opened directly with `file://`.

### Easiest local test
If Python is installed:
    python -m http.server 8080

Then open:
    http://localhost:8080

For a phone, put the folder on any HTTPS static host. GitHub Pages, Netlify, Cloudflare Pages or similar will work.

### Important
The supplied Word template is reproduced as a mobile-friendly HTML invoice and uses the same main content, branding, table structure, contact/payment details, stone-wall illustration and signature. The generated PDF is a rendered one-page A4 PDF, so its text is image-based rather than selectable.

For a production version, the next useful additions would be:
- customer address book
- sequential invoice numbers
- editable payment details
- unlimited work lines
- VAT toggle/rates if needed
- cloud backup/sync
- password/PIN protection
