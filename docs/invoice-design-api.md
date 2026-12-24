# Invoice design: backend design and API

Written for: the backend developers who add this to the Django API.

The reseller console (Brand & domain → Invoice design) already sends and renders these fields. This document is what the API needs to provide. Until it does, saving fails and invoices keep the standard look.

## Decisions

1. **The design is data, stored by the backend, per company.** The invoice layout stays in the frontend template (`src/lib/utils/invoice-print.ts`); the backend only stores and serves the settings and images.
2. **Every issued invoice keeps a snapshot of the design it was issued with.** Tax invoices (Mushak-6.3) must not change after issue. Issuer name, address and BIN are already frozen on the invoice; the design must be frozen the same way. Changing the design affects invoices issued from then on. (The console text says the new design applies to past invoices; change it to "invoices issued from now on" when this ships.)
3. **Images are immutable.** Each upload becomes a new asset with a content-hashed name. Replacing an image never deletes a file a snapshot still points to; only unreferenced assets are cleaned up.
4. **PDF: print in the browser now, render on the server later.** The console prints through the browser ("Save as PDF"), which needs nothing from the API and is already built. Add server-side PDF only when you need emailed attachments, API downloads or archives (see "PDF" below).

## Data model

```
InvoiceDesign                      # one row per company, the live settings
  company            OneToOne
  version            int           # +1 on every save
  header_color, footer_color, background_color   char(7) blank
  header_opacity     int           # 5-100, default 100
  logo_position, extra_logo_position             enum left|center|right
  logo_x, logo_y, extra_logo_x, extra_logo_y     float null   # 0-100
  background_position                            enum top|center|bottom
  background_x, background_y                     float null   # 0-100
  background_opacity int           # 5-100, default 15
  background_size    int           # 20-100, default 100
  header_image, logo, extra_logo, background     FK InvoiceDesignAsset null
  updated_at, updated_by

InvoiceDesignAsset                 # immutable
  company, kind (header|logo|extra_logo|background)
  file               # name = sha256 of the processed bytes
  sha256, width, height, bytes, scan_status, created_at

Invoice
  design_snapshot    JSON          # all design fields, images as asset ids, copied when the invoice is issued
  design_version     int
```

Validation of a save is all-or-nothing (one transaction). A colour is `#RRGGBB` or empty. `x` and `y` are set together or both empty. Empty clears the field back to its default.

## Endpoints

Owner and admin only (same rule as `update-branding`). Customers never read or write the design; they get it inside the invoice.

### `GET /api/provider/get-invoice-design`

Returns the live design, plus the limits so the form needn't hard-code them.

```json
{
  "success": true,
  "data": {
    "version": 4,
    "design": {
      "invoice_header": "/media/invoice-design/ab12….png",
      "invoice_header_color": "#0066ff",
      "invoice_footer_color": "",
      "invoice_background_color": "",
      "invoice_header_opacity": 100,
      "invoice_logo": null,
      "invoice_logo_position": "left",
      "invoice_logo_x": null,
      "invoice_logo_y": null,
      "invoice_extra_logo": null,
      "invoice_extra_logo_position": "right",
      "invoice_extra_logo_x": null,
      "invoice_extra_logo_y": null,
      "invoice_background": null,
      "invoice_background_position": "center",
      "invoice_background_x": null,
      "invoice_background_y": null,
      "invoice_background_opacity": 15,
      "invoice_background_size": 100
    },
    "limits": { "image_max_mb": 5, "image_types": ["png", "jpg", "jpeg", "webp", "gif", "svg"] }
  }
}
```

### `POST /api/provider/update-invoice-design`

`multipart/form-data`, partial update: send only what changed. Field names are the keys above. A file field with a file replaces the image; with an empty value removes it. Returns the same body as the GET. Bumps `version` only if something changed.

Errors use the usual envelope, with the field name as the key:

```json
{ "success": false, "message": "Invalid input.", "errors": { "invoice_header_color": ["Use a colour like #2E3192."] } }
```

### `POST /api/provider/reset-invoice-design`

Back to the standard look: clears every field and unlinks the images. Past invoices are untouched.

### `GET /api/provider/get-invoice/{id}` and `GET /api/reseller/get-invoice/{id}`

`data.branding` keeps its shape and gains the same flat fields. Their values come from **`invoice.design_snapshot`**, not from the live design:

```json
"branding": {
  "name": "ABCD Cloud", "logo": "/media/…", "brand_color": "#0066ff",
  "invoice_header": null, "invoice_header_color": "#0066ff", "invoice_footer_color": "#2e3191",
  "…": "all other invoice_* fields"
}
```

Invoices issued before this ships have no snapshot: return no `invoice_*` fields (the frontend then draws the standard layout). Platform (MetroVPS) invoices use a fixed platform design.

### Moving off `update-branding` (optional)

The frontend currently posts to `update-branding` and reads `get-brand`. If the API adopts the endpoints above instead, the console change is small (one endpoint file, one query). Say so before building, so both sides use the same one. Do not support both.

## Fields

> The header (96 px) and footer (100 px) of an A4 page have one fixed size: the same on every invoice and on every page of a long invoice. The API stores no sizes for them.

| Field                                          | Type                | Default       | Notes                                                                                                                 |
| ---------------------------------------------- | ------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `invoice_header`                               | image               | none          | Full-width banner replacing the coloured bar. Cropped to the fixed 96 px (A4) header; about 1588 × 200 px works well. |
| `invoice_header_color`                         | `#RRGGBB`           | brand colour  |                                                                                                                       |
| `invoice_header_opacity`                       | int 5–100           | 100           | Opacity of the header image. Below 100 the header colour shows through it.                                            |
| `invoice_footer_color`                         | `#RRGGBB`           | `#2e3191`     |                                                                                                                       |
| `invoice_background_color`                     | `#RRGGBB`           | white         |                                                                                                                       |
| `invoice_logo`                                 | image               | portal `logo` |                                                                                                                       |
| `invoice_logo_position`                        | left\|center\|right | left          |                                                                                                                       |
| `invoice_logo_x`, `invoice_logo_y`             | float 0–100         | null          | % of the header. Both set: overrides the position.                                                                    |
| `invoice_extra_logo`                           | image               | none          | A second header logo or badge.                                                                                        |
| `invoice_extra_logo_position`                  | left\|center\|right | right         |                                                                                                                       |
| `invoice_extra_logo_x`, `invoice_extra_logo_y` | float 0–100         | null          | As above.                                                                                                             |
| `invoice_background`                           | image               | none          | Faint page background.                                                                                                |
| `invoice_background_position`                  | top\|center\|bottom | center        |                                                                                                                       |
| `invoice_background_x`, `invoice_background_y` | float 0–100         | null          | % of the page. Both set: overrides the position.                                                                      |
| `invoice_background_opacity`                   | int 5–100           | 15            | Opacity of the background image.                                                                                      |
| `invoice_background_size`                      | int 20–100          | 100           | % of the page width.                                                                                                  |

The frontend ignores invalid or unknown values and falls back to the standard layout, so a field the API leaves out is never an error.

## Image handling (security)

- Accept png, jpg, jpeg, webp, gif, svg, up to 5 MB each. Check the real content type, not the extension.
- Re-encode raster images (drops EXIF and anything appended) and cap the size, for example 4000 px on the long side.
- **Sanitise SVG** (remove `<script>`, event handlers, `foreignObject`, external references) or reject it. The frontend draws images with `<img>`, which does not run scripts, but a server-side PDF renderer or a direct visit to the file would.
- Run the same malware scan as KYB documents; serve an asset only when `scan_status` is `clean`.
- Serve from `/media/...` with an unguessable, hash-based name and `X-Content-Type-Options: nosniff`. The files are public by URL, as logos are, because customers' browsers and the invoice print need them.
- Quota: at most four live assets per company; unreferenced old assets are deleted by a periodic job after, say, 30 days.
- The request body can reach 24 MB (four 5 MB images plus overhead); the console's BFF allows that, so the API's and any proxy's limit must too.
- Log an audit event `invoice_design_updated` (who, version) and `invoice_design_reset`.

## PDF

**Now (built):** the console builds the invoice HTML from `get-invoice` and prints it in the browser. No API work.

**Later, if you need emailed or downloadable PDFs:** add

```
GET /api/provider/get-invoice-pdf/{id}
GET /api/reseller/get-invoice-pdf/{id}     # the customer's own invoices only
```

returning `application/pdf` with `Content-Disposition: attachment; filename="<number>.pdf"`.

Render with headless Chromium so the output matches the print preview. The simplest way to keep a single template is a small render service next to the Next.js app, which opens the same `invoiceHtml()` output and returns a PDF; the API calls it, stores the file, and serves it. Porting the template to WeasyPrint or similar means maintaining two layouts.

Generate the PDF when the invoice is issued and store it with the invoice. Regenerate only when its status changes (void). Cache key: invoice id + status + `design_version`. Rendering on every request is slow and lets a design change alter an issued document.

## Tests to write

- Save, read back, and partial save leave other fields alone.
- Each invalid value (colour, range, position, one of x/y) returns a field error and changes nothing.
- Replacing an image does not break an invoice issued earlier.
- Changing the design does not change an already issued invoice; a new invoice uses the new design.
- An owner of company A cannot read or write B's design; a customer cannot call the design endpoints.
- SVG with a script is rejected or cleaned; oversize and wrong-type files are rejected.
