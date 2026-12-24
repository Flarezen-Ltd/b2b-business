#> A4 পাতার header (96 px) ও footer (100 px) এর সাইজ নির্দিষ্ট: সব invoice-এ এবং লম্বা invoice-এর প্রতিটি পাতায় একই। তাই API-তে এর কোনো সাইজ সংরক্ষণ করতে হবে না।

ইনভয়েস ডিজাইন: ব্যাকএন্ড ডিজাইন ও API

যাদের জন্য লেখা: যে ব্যাকএন্ড ডেভেলপাররা Django API-তে এটি যোগ করবেন।

রিসেলার কনসোল (Brand & domain → Invoice design) এই ফিল্ডগুলো এখনই পাঠায় ও রেন্ডার করে। এই ডকুমেন্টে বলা আছে API-কে কী দিতে হবে। API এটি না দেওয়া পর্যন্ত সেভ ব্যর্থ হবে এবং ইনভয়েস স্ট্যান্ডার্ড চেহারায় থাকবে।

(মূল ইংরেজি ডকুমেন্ট: [invoice-design-api.md](invoice-design-api.md)। ফিল্ডের নাম, এন্ডপয়েন্ট ও কোড ইংরেজিতেই রাখা হয়েছে।)

## সিদ্ধান্তসমূহ

1. **ডিজাইন হলো ডেটা, যা ব্যাকএন্ড প্রতিটি কোম্পানির জন্য সংরক্ষণ করে।** ইনভয়েসের লেআউট ফ্রন্টএন্ড টেমপ্লেটেই থাকে (`src/lib/utils/invoice-print.ts`)। ব্যাকএন্ড শুধু সেটিংস ও ছবি সংরক্ষণ করে এবং পরিবেশন করে।
2. **প্রতিটি ইস্যু হওয়া ইনভয়েস যে ডিজাইনে ইস্যু হয়েছিল তার একটি স্ন্যাপশট নিজের কাছে রাখে।** ট্যাক্স ইনভয়েস (Mushak-6.3) ইস্যু হওয়ার পর বদলানো চলবে না। ইস্যুকারীর নাম, ঠিকানা ও BIN ইতিমধ্যে ইনভয়েসে ফ্রিজ করা থাকে, ডিজাইনও একইভাবে ফ্রিজ হবে। ডিজাইন বদলালে তার পর থেকে ইস্যু হওয়া ইনভয়েসে প্রভাব পড়বে। (কনসোলের লেখায় এখন বলা আছে নতুন ডিজাইন পুরোনো ইনভয়েসেও প্রযোজ্য হবে। এটি চালু হলে লেখাটি "এখন থেকে ইস্যু হওয়া ইনভয়েসে" করতে হবে।)
3. **ছবি অপরিবর্তনীয় (immutable)।** প্রতিটি আপলোড কনটেন্ট-হ্যাশ নামের একটি নতুন অ্যাসেট হয়। ছবি বদলালে এমন কোনো ফাইল মুছে যাবে না যেটি কোনো স্ন্যাপশট এখনও ব্যবহার করছে। শুধু যেগুলোর কোনো রেফারেন্স নেই সেগুলোই পরিষ্কার করা হবে।
4. **PDF: এখন ব্রাউজারে প্রিন্ট, পরে সার্ভারে রেন্ডার।** কনসোল ব্রাউজারের মাধ্যমে প্রিন্ট করে ("Save as PDF"), এতে API থেকে কিছু লাগে না এবং এটি তৈরি হয়ে আছে। সার্ভার-সাইড PDF তখনই যোগ করুন যখন ইমেইল অ্যাটাচমেন্ট, API ডাউনলোড বা আর্কাইভ দরকার হবে (নিচে "PDF" দেখুন)।

## ডেটা মডেল

```
InvoiceDesign                      # প্রতি কোম্পানিতে একটি রো, লাইভ সেটিংস
  company            OneToOne
  version            int           # প্রতিটি সেভে +1
  header_color, footer_color, background_color   char(7) blank
  header_opacity     int           # 5-100, ডিফল্ট 100
  logo_position, extra_logo_position             enum left|center|right
  logo_x, logo_y, extra_logo_x, extra_logo_y     float null   # 0-100
  background_position                            enum top|center|bottom
  background_x, background_y                     float null   # 0-100
  background_opacity int           # 5-100, ডিফল্ট 15
  background_size    int           # 20-100, ডিফল্ট 100
  header_image, logo, extra_logo, background     FK InvoiceDesignAsset null
  updated_at, updated_by

InvoiceDesignAsset                 # অপরিবর্তনীয়
  company, kind (header|logo|extra_logo|background)
  file               # নাম = প্রসেস করা বাইটের sha256
  sha256, width, height, bytes, scan_status, created_at

Invoice
  design_snapshot    JSON          # ডিজাইনের সব ফিল্ড, ছবি asset id হিসেবে; ইনভয়েস ইস্যুর সময় কপি হয়
  design_version     int
```

সেভের ভ্যালিডেশন হবে সব-অথবা-কিছুই-না (একটি ট্রানজ্যাকশনে)। রং হয় `#RRGGBB` অথবা খালি। `x` ও `y` একসাথে সেট হবে অথবা দুটোই খালি। খালি পাঠালে ফিল্ডটি ডিফল্টে ফিরে যায়।

## এন্ডপয়েন্ট

শুধু owner ও admin (`update-branding`-এর মতো নিয়ম)। কাস্টমার কখনো ডিজাইন পড়ে বা লেখে না, ইনভয়েসের ভেতরেই পায়।

### `GET /api/provider/get-invoice-design`

লাইভ ডিজাইন এবং সীমাগুলো (limits) ফেরত দেয়, যাতে ফর্মে হার্ড-কোড করতে না হয়।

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

`multipart/form-data`, আংশিক আপডেট: শুধু যা বদলেছে তা পাঠান। ফিল্ডের নাম উপরের কী-গুলোই। ফাইল ফিল্ডে ফাইল দিলে ছবি বদলায়, খালি দিলে মুছে যায়। রেসপন্স GET-এর মতোই। কিছু বদলালেই কেবল `version` বাড়ে।

এরর সাধারণ envelope-এ আসবে, ফিল্ডের নাম কী হিসেবে:

```json
{ "success": false, "message": "Invalid input.", "errors": { "invoice_header_color": ["Use a colour like #2E3192."] } }
```

### `POST /api/provider/reset-invoice-design`

স্ট্যান্ডার্ড চেহারায় ফেরত: সব ফিল্ড খালি করে এবং ছবির লিংক সরিয়ে দেয়। আগের ইনভয়েসে কিছু হয় না।

### `GET /api/provider/get-invoice/{id}` ও `GET /api/reseller/get-invoice/{id}`

`data.branding`-এর গঠন একই থাকে এবং একই ফ্ল্যাট ফিল্ডগুলো যোগ হয়। এগুলোর মান আসবে **`invoice.design_snapshot`** থেকে, লাইভ ডিজাইন থেকে নয়:

```json
"branding": {
  "name": "ABCD Cloud", "logo": "/media/…", "brand_color": "#0066ff",
  "invoice_header": null, "invoice_header_color": "#0066ff", "invoice_footer_color": "#2e3191",
  "…": "বাকি সব invoice_* ফিল্ড"
}
```

এটি চালুর আগে ইস্যু হওয়া ইনভয়েসের স্ন্যাপশট নেই। সেগুলোতে কোনো `invoice_*` ফিল্ড ফেরত দেবেন না (ফ্রন্টএন্ড তখন স্ট্যান্ডার্ড লেআউট আঁকে)। প্ল্যাটফর্মের (MetroVPS) ইনভয়েস একটি নির্দিষ্ট প্ল্যাটফর্ম ডিজাইন ব্যবহার করে।

### `update-branding` থেকে সরে আসা (ঐচ্ছিক)

ফ্রন্টএন্ড এখন `update-branding`-এ পোস্ট করে এবং `get-brand` থেকে পড়ে। API যদি উপরের এন্ডপয়েন্টগুলো নেয়, তবে কনসোলের পরিবর্তন ছোট (একটি endpoint ফাইল, একটি query)। তৈরি করার আগে জানিয়ে দিন, যাতে দুই পক্ষ একই এন্ডপয়েন্ট ব্যবহার করে। দুটোই সাপোর্ট করবেন না।

## ফিল্ডসমূহ

| ফিল্ড                                           | টাইপ                | ডিফল্ট           | নোট                                                                             |
| ---------------------------------------------- | ------------------- | --------------- | ------------------------------------------------------------------------------- |
| `invoice_header`                               | ছবি                 | নেই             | রঙিন বারের জায়গায় পুরো-প্রস্থের ব্যানার। হেডারের উচ্চতায় ক্রপ হয়।                     |
| `invoice_header_color`                         | `#RRGGBB`           | ব্র্যান্ড রং       |                                                                                 |
| `invoice_header_opacity`                       | int 5–100           | 100             | হেডার ছবির অস্বচ্ছতা (opacity)। 100-এর কম হলে ছবির ভেতর দিয়ে হেডারের রং দেখা যায়। |
| `invoice_footer_color`                         | `#RRGGBB`           | `#2e3191`       |                                                                                 |
| `invoice_background_color`                     | `#RRGGBB`           | সাদা            |                                                                                 |
| `invoice_logo`                                 | ছবি                 | পোর্টালের `logo` |                                                                                 |
| `invoice_logo_position`                        | left\|center\|right | left            |                                                                                 |
| `invoice_logo_x`, `invoice_logo_y`             | float 0–100         | null            | হেডারের %। দুটোই সেট থাকলে position-কে ওভাররাইড করে।                             |
| `invoice_extra_logo`                           | ছবি                 | নেই             | হেডারে দ্বিতীয় লোগো বা ব্যাজ।                                                     |
| `invoice_extra_logo_position`                  | left\|center\|right | right           |                                                                                 |
| `invoice_extra_logo_x`, `invoice_extra_logo_y` | float 0–100         | null            | উপরের মতো।                                                                      |
| `invoice_background`                           | ছবি                 | নেই             | পেজের হালকা ব্যাকগ্রাউন্ড।                                                         |
| `invoice_background_position`                  | top\|center\|bottom | center          |                                                                                 |
| `invoice_background_x`, `invoice_background_y` | float 0–100         | null            | পেজের %। দুটোই সেট থাকলে position-কে ওভাররাইড করে।                               |
| `invoice_background_opacity`                   | int 5–100           | 15              | ব্যাকগ্রাউন্ড ছবির অস্বচ্ছতা (opacity)।                                              |
| `invoice_background_size`                      | int 20–100          | 100             | পেজের প্রস্থের %।                                                                 |

ফ্রন্টএন্ড অবৈধ বা অজানা মান উপেক্ষা করে স্ট্যান্ডার্ড লেআউটে ফিরে যায়। তাই API কোনো ফিল্ড বাদ দিলে সেটি কখনো এরর নয়।

## ছবি হ্যান্ডলিং (নিরাপত্তা)

- png, jpg, jpeg, webp, gif, svg গ্রহণ করুন, প্রতিটি সর্বোচ্চ 5 MB। এক্সটেনশন নয়, আসল কনটেন্ট-টাইপ পরীক্ষা করুন।
- raster ছবি আবার এনকোড করুন (EXIF এবং শেষে জুড়ে দেওয়া কিছু থাকলে বাদ যায়) এবং মাপের সীমা দিন, যেমন লম্বা দিকে 4000 px।
- **SVG স্যানিটাইজ করুন** (`<script>`, event handler, `foreignObject`, বাইরের রেফারেন্স সরান) অথবা বাতিল করুন। ফ্রন্টএন্ড ছবি `<img>` দিয়ে আঁকে, যা স্ক্রিপ্ট চালায় না। কিন্তু সার্ভার-সাইড PDF রেন্ডারার বা ফাইলে সরাসরি গেলে চালাতে পারে।
- KYB ডকুমেন্টের মতো একই malware স্ক্যান চালান। `scan_status` `clean` হলেই কেবল অ্যাসেট পরিবেশন করুন।
- `/media/...` থেকে অনুমান-অযোগ্য, হ্যাশ-ভিত্তিক নামে পরিবেশন করুন, সঙ্গে `X-Content-Type-Options: nosniff`। লোগোর মতোই ফাইলগুলো URL জানলে পাবলিক, কারণ কাস্টমারের ব্রাউজার ও ইনভয়েস প্রিন্ট এগুলো লোড করে।
- কোটা: প্রতি কোম্পানিতে সর্বোচ্চ চারটি লাইভ অ্যাসেট। রেফারেন্সবিহীন পুরোনো অ্যাসেট একটি পর্যায়ক্রমিক জব, ধরুন ৩০ দিন পর, মুছে ফেলবে।
- রিকোয়েস্ট বডি 24 MB পর্যন্ত হতে পারে (চারটি 5 MB ছবি ও ওভারহেড)। কনসোলের BFF এটি অনুমতি দেয়, তাই API এবং মাঝের যেকোনো প্রক্সির সীমাও এর সমান বা বেশি হতে হবে।
- অডিট ইভেন্ট লগ করুন: `invoice_design_updated` (কে, version) ও `invoice_design_reset`।

## PDF

**এখন (তৈরি আছে):** কনসোল `get-invoice` থেকে ইনভয়েস HTML বানায় এবং ব্রাউজারে প্রিন্ট করে। API-তে কোনো কাজ নেই।

**পরে, যদি ইমেইল বা ডাউনলোডযোগ্য PDF লাগে:** যোগ করুন

```
GET /api/provider/get-invoice-pdf/{id}
GET /api/reseller/get-invoice-pdf/{id}     # শুধু কাস্টমারের নিজের ইনভয়েস
```

এটি `application/pdf` ফেরত দেবে, সঙ্গে `Content-Disposition: attachment; filename="<number>.pdf"`।

প্রিন্ট প্রিভিউর সাথে আউটপুট মেলাতে headless Chromium দিয়ে রেন্ডার করুন। একটি টেমপ্লেট রাখার সবচেয়ে সহজ উপায় হলো Next.js অ্যাপের পাশে একটি ছোট রেন্ডার সার্ভিস, যা একই `invoiceHtml()` আউটপুট খুলে PDF ফেরত দেয়। API সেটি ডাকে, ফাইল সংরক্ষণ করে এবং পরিবেশন করে। WeasyPrint বা এমন কিছুতে টেমপ্লেট পোর্ট করলে দুটি লেআউট মেইনটেইন করতে হবে।

ইনভয়েস ইস্যুর সময় PDF তৈরি করে ইনভয়েসের সাথে রাখুন। শুধু স্ট্যাটাস বদলালে (void) আবার তৈরি করুন। ক্যাশ কী: ইনভয়েস id + status + `design_version`। প্রতি রিকোয়েস্টে রেন্ডার করা ধীর, আর এতে ডিজাইন বদলালে ইস্যু হওয়া ডকুমেন্টও বদলে যেতে পারে।

## যে টেস্টগুলো লিখতে হবে

- সেভ করে আবার পড়া, এবং আংশিক সেভে অন্য ফিল্ড অক্ষত থাকা।
- প্রতিটি অবৈধ মান (রং, সীমা, position, x/y-এর একটি) ফিল্ড এরর দেয় এবং কিছুই বদলায় না।
- ছবি বদলালে আগে ইস্যু হওয়া ইনভয়েস ভাঙে না।
- ডিজাইন বদলালে ইতিমধ্যে ইস্যু হওয়া ইনভয়েস বদলায় না, নতুন ইনভয়েস নতুন ডিজাইন ব্যবহার করে।
- কোম্পানি A-র owner B-র ডিজাইন পড়তে বা লিখতে পারে না, কাস্টমার ডিজাইন এন্ডপয়েন্ট ডাকতে পারে না।
- স্ক্রিপ্টসহ SVG বাতিল বা পরিষ্কার হয়, অতিরিক্ত বড় ও ভুল টাইপের ফাইল বাতিল হয়।
