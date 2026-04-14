# Milk Crop Shopify Theme — Installation Guide

## Overview
This is a custom Shopify theme built to exactly match the Milk Crop website design — dark green + gold color scheme, animated hero slider, product sections, reviews, founder story, lab reports, and WhatsApp integration.

---

## Step 1: Upload the Theme

1. Log in to your Shopify Admin
2. Go to **Online Store → Themes**
3. Click **Add theme → Upload zip file**
4. Upload `milkcrop-shopify-theme.zip`
5. Click **Publish** or **Customize** once uploaded

---

## Step 2: Set Up Navigation Menus

Go to **Online Store → Navigation** and create these menus:

### Main Menu (handle must be `main-menu`)
Add these links in this order:
| Title | Link |
|---|---|
| Home | `/` |
| Shop | `/collections/all` |
| Our Story | `/#why-milkcrop` |
| Lab Reports | `/pages/lab-reports` |
| Track Order | `/pages/track-order` |
| FAQ | `/#faq` |

> **Important**: The menu handle MUST be `main-menu` (lowercase, with hyphen). This is set automatically when you name it "Main Menu".

---

## Step 3: Create Required Pages

Go to **Online Store → Pages** and create these pages:

| Page Title | Handle (URL slug) | Template to assign |
|---|---|---|
| Lab Reports | `lab-reports` | `page.lab-reports` |
| Track Order | `track-order` | `page.track-order` |

**How to set the template:**
- When editing a page, look for "Theme template" on the right sidebar
- Select `page.lab-reports` for Lab Reports, and `page.track-order` for Track Order

**Policy pages** (optional — created automatically if you add policies in Shopify admin):
- Shipping Policy → `/policies/shipping-policy`
- Refund Policy → `/policies/refund-policy`
- Privacy Policy → `/policies/privacy-policy`

---

## Step 4: Configure Theme Settings

In the **Customize** editor, click ⚙️ Theme Settings (bottom-left) and fill in:

### Contact & Social
- **WhatsApp Number**: `918096669552` (no + sign, include country code)
- **WhatsApp Message**: `Hi, I'd like to order Milk Crop Ghee`
- **Contact Email**: `contact@milkcrop.in`
- **Store Address**: `Mothiganapur, India`
- **Instagram URL**: `https://www.instagram.com/milkcrop.in`
- **Facebook URL**: `https://www.facebook.com/share/1AA4wSZFR7/`

### Branding
- **Logo**: Upload your Milk Crop logo (circular, 200×200px recommended)

---

## Step 5: Add Products

Go to **Products → Add product** and create:

### A2 Cow Ghee
- **Title**: `A2 Cow Ghee`
- **Vendor**: `Milk Crop Farm`
- **Product type**: `Ghee`
- **Tags**: `bestseller`, `featured`
- **Variants** (with prices and compare-at prices):
  - 100ml — ₹349 (compare: ₹560)
  - 250ml — ₹875 (compare: ₹1,299)
  - 500ml — ₹1,750 (compare: ₹2,799)
  - 1000ml — ₹3,500 (compare: ₹5,100)
- Upload product images (square, min 800×800px)

### A2 Buffalo Ghee
- **Title**: `A2 Buffalo Ghee`
- **Vendor**: `Milk Crop Farm`
- **Product type**: `Ghee`
- **Tags**: `featured`
- **Variants**:
  - 250ml — ₹799 (compare: ₹999)
  - 500ml — ₹1,499 (compare: ₹1,849)
  - 1000ml — ₹2,799 (compare: ₹3,499)

---

## Step 6: Customize Homepage Sections

In **Customize**, click on each section to edit:

### Hero Slideshow
- 3 slides are pre-configured using bundled theme images
- To use your own images: click a slide block and use the **Slide Image** image picker
- Edit text, colors, and CTA button links as needed
- Prev/Next arrows and dot navigation are fully functional

### Featured Categories
- Shows A2 Cow Ghee and A2 Buffalo Ghee with pricing — edit inline

### Featured Products
- Automatically shows your Shopify products once added
- Until products are added, displays placeholder cards matching the website design
- Select a specific collection or leave blank to show all products

### Customer Photos
- Upload real customer photos in the Customize editor

### Instagram Feed
- Upload screenshots of your Instagram posts

### Testimonials
- Add real customer reviews — 6 are pre-filled as samples

---

## Step 7: Lab Reports (Optional)

In the **Lab Reports** page editor (Online Store → Pages → Lab Reports), you can add content:
- Paste PDF links
- Embed images of lab report certificates
- Add formatted text

The page shows "Reports Coming Soon" by default until content is added.

---

## Hero Slider — How It Works

The hero slider has 3 slides pre-configured. It features:
- **Auto-play** every 5.5 seconds with a progress bar
- **Left/Right arrow buttons** for manual navigation (both directions work)
- **Dot navigation** at the bottom
- **Touch/swipe** support on mobile
- **Pause on hover** (desktop)

To add slides: In Customize, click the Hero Slideshow section, then click **Add block → Slide**.

---

## WhatsApp Integration

A floating WhatsApp button appears on every page. Configure the number in Theme Settings.

The **Track Order** page generates a pre-filled WhatsApp message with the customer's order ID automatically.

---

## Colors Reference
| Color | Hex |
|---|---|
| Dark Green | `#1a4a30` |
| Gold | `#f5c842` |
| Gold Dark | `#d4920a` |
| Cream Background | `#faf8ee` |

---

## Troubleshooting

**Hero slider images not showing?**
→ In Customize → Hero Slideshow, click each slide block. If no image is uploaded via the image picker, the theme automatically uses the bundled asset image (e.g. `a2-ghee-farm-banner.png`).

**Lab Reports / Track Order pages showing 404?**
→ You need to create those pages in Shopify Admin (Online Store → Pages) with the exact handles `lab-reports` and `track-order`, and assign the correct templates as shown in Step 3.

**Navigation links not updating?**
→ Go to Online Store → Navigation and edit the `main-menu` menu. Changes there reflect automatically in the header and mobile nav.

**Products section showing placeholder cards?**
→ Add real products in Shopify Admin (Products → Add product). The placeholder cards disappear automatically once real products are available.

---

## Support
For customization help, contact: contact@milkcrop.in
