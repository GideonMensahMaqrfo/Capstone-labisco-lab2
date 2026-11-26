# Labisco Bed & Windows Fashion – website, workflow and dashboard

Everything is in **one folder**, with no sub-folders: open `index.html` to view the site.

BCPC201 Capstone – Milestones 7, 8 and 9.

> ⚠ **Prices are SAMPLE figures.** Replace them with the owner's real prices in `config.js` (website) **and** at the top of `Code.gs` (workflow) before going live.

| File | What it is |
|---|---|
| `index.html` | Home page: categories, bedsheet designs and price table, curtains, how to order and pay, about, contact, privacy notice |
| `order.html` + `order.js` | Bedsheet order builder: design → set → size → quantity → total → one-tap WhatsApp order |
| `curtains.html` + `curtains.js` | **Curtain estimator**: window sizes + fabric + style → metres, cost breakdown, deposit → books a measuring visit on WhatsApp |
| `dashboard.html` + `dashboard.js` | **Interactive artefact (Milestone 9)**: owner's KPI dashboard fed by the Google Sheet |
| `config.js` | **The only file to edit**: phone numbers, prices, designs, sold-out items, MoMo number, Form and Sheet links |
| `Code.gs` | **Automated workflow (Milestone 7)**: Google Form → Orders sheet → alert → stock → 7 am jobs reminder → 8 pm summary |
| `styles.css`, `site.js`, pictures (`.jpg`, `.png`) | Design, shared header and footer, Labisco's logo, banner, bedsheet and curtain photos |

## Add photos and designs
- **Curtain photo:** save a photo of Labisco curtains as `curtains.jpg` in this folder. It appears on the home page automatically. To change a fabric photo, replace `curtain-velvet.jpg`, `curtain-blackout.jpg`, `curtain-jacquard.jpg` or `curtain-printed.jpg` with a new photo of the same name.
- **New bedsheet design:** add the photo to this folder (portrait, about 640 × 800), then add a line to `DESIGNS` in `config.js`.
- **Sold out:** add `'design-id:size'` to `SOLD_OUT`, e.g. `'pink-dots:7x7'`. That size is then crossed out on the order page.

## 1. Set up the workflow (Google Form + Sheet)
1. Go to sheets.google.com → new blank sheet → name it **Labisco Orders**.
2. **Extensions → Apps Script** → delete the sample code → paste all of `Code.gs` → **Save**.
3. Check `OWNER_EMAIL` and the prices at the top of the file.
4. Choose **createOrderForm** → **Run** → allow permissions. Copy the **customer link** from **View → Logs**.
5. Choose **setup** → **Run**. This creates the **Orders** and **Stock** tabs and the triggers.
6. Fill in the **Stock** tab: how many of each design / set / size are in the shop.
7. Test: run **testBedsheet** (total GH₵520) and **testCurtain** (total GH₵560). Check the rows and the e-mails.
8. Put the customer form link into `config.js` → `ORDER_FORM_URL`.

**Daily use**
- **New order e-mail:** reply to the customer on WhatsApp (link in the e-mail) → set **Status** to **Confirmed**. The reply time is recorded automatically.
- **Curtain jobs:** Confirmed → **Measured** (correct the Total if needed) → **Deposit paid** (type the amount in **Paid**; the Balance updates) → **Sewing** → **Ready** → **Installed**.
- **Bedsheets:** Confirmed → **Delivered**. If a customer never replies, choose **Missed**; if they cancel, **Cancelled**.
- **WhatsApp, phone and walk-in orders:** type them into the same form and choose the right **Order channel**.
- **7 am:** e-mail of jobs due today, tomorrow and overdue.
- **8 pm:** e-mail summary with sales, money received, customers who owe, and low stock.

## 2. Connect the dashboard
1. In the Google Sheet go to **File → Share → Publish to web**, choose the **Orders** tab and **CSV**, then click **Publish** and copy the link.
2. Paste the link into `config.js` → `SHEET_CSV_URL`.

Until then, the dashboard shows clearly labelled **sample data**.

**Privacy (Act 843):** anyone who has the published CSV link can open it, and it contains customer names. Keep the link private and only open the dashboard on the owner's phone. For stronger privacy, use Looker Studio with Google sign-in.

## 3. Put the website online with GitHub Pages (free)
1. Sign in at github.com. Click **+** → **New repository** → name it `labisco` → **Public** → **Create repository**.
2. On the new repository page, click **uploading an existing file**. Drag in **all the files in this folder** (the .html, .js, .css, .jpg and .png files). There are no sub-folders, so everything uploads in one go, then **Commit changes**.
3. Go to **Settings** → **Pages** → **Build and deployment**. Set **Source** to **Deploy from a branch**, set **Branch** to **main** and **/ (root)**, then click **Save**.
4. After 1–2 minutes the link appears at the top of the Pages screen: `https://<your-username>.github.io/labisco/`.
5. **To update** prices, designs or photos later, open the file on GitHub → ✏️ **Edit** → **Commit changes**. The site updates within a minute.

`Code.gs` does not need to be on GitHub; it is pasted into Google Sheets (section 1). Keep the published Sheet CSV link out of public repositories if you want customer names to stay private (Act 843).

Test the live site on at least three phones (Milestone 8 requirement).
