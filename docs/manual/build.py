#!/usr/bin/env python3
"""Builds the MM Business Solution Admin Panel User Manual (HTML -> PDF via render.cjs)."""
import html, pathlib

OUT = pathlib.Path(__file__).with_name("manual.html")
VERSION, DATE = "1.0", "1 December 2026"

def e(s): return html.escape(s, quote=False)

chapters = []  # (id, number, title)

def chapter(num, cid, title, intro):
    chapters.append((cid, num, title))
    return f'''<section class="chapter" id="{cid}"><div class="ch-head"><span class="ch-num">{num:02d}</span><div><p class="ch-kicker">Chapter {num}</p><h1>{e(title)}</h1></div></div><p class="lead">{intro}</p>'''

def fig(img, caption, items, note=None):
    lis = "".join(f'<li><span class="dot">{i}</span><div><strong>{e(t)}</strong><span>{d}</span></div></li>' for i, (t, d) in enumerate(items, 1))
    n = f'<p class="fig-note">{note}</p>' if note else ""
    return f'''<figure><div class="shot"><img src="img/{img}.png" alt="{e(caption)}"></div><figcaption><span class="tag">Screen</span>{e(caption)}</figcaption></figure><ol class="legend">{lis}</ol>{n}'''

def steps(title, items):
    lis = "".join(f"<li>{s}</li>" for s in items)
    return f'<div class="steps"><h3>{e(title)}</h3><ol>{lis}</ol></div>'

def box(kind, title, body):
    icon = {"tip": "💡", "warn": "⚠️", "info": "ℹ️", "rule": "✅"}[kind]
    return f'<div class="box {kind}"><div class="box-ic">{icon}</div><div><strong>{e(title)}</strong><p>{body}</p></div></div>'

def table(head, rows, cls=""):
    th = "".join(f"<th>{h}</th>" for h in head)
    tr = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f'<table class="{cls}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'

body = []

# ---------- Chapter 1
body.append(chapter(1, "start", "Getting started", "The admin panel (also called the <b>CMS</b>, Content Management System) is where your team manages everything on <b>mmbsbd.com</b>: products, inquiries, website text, images, users and settings. You do not need any technical knowledge. Everything works in a normal web browser."))
body.append(table(["What you need", "Details"], [
    ["Web address", "<b>https://mmbsbd.com/admin</b>"],
    ["Browser", "A recent version of Google Chrome, Microsoft Edge, Firefox or Safari"],
    ["Account", "An e-mail address and password created for you by a Super Administrator"],
    ["Device", "A computer or laptop is best. Phones and tablets also work: tap <b>☰</b> at the top to open the menu"],
]))
body.append('<h2>1.1 Signing in</h2>')
body.append(fig("login", "Sign-in page — https://mmbsbd.com/admin/login", [
    ("Email", "Type the e-mail address of your admin account."),
    ("Password", "Type your password. Passwords are case-sensitive."),
    ("Sign in", "Click to open the admin panel. You arrive on the Dashboard."),
    ("Forgot password?", "Opens the password reset page if you cannot remember your password."),
]))
body.append(box("warn", "Account protection", "After <b>5 wrong passwords</b> the account is locked for <b>15 minutes</b> to stop attackers guessing. Wait 15 minutes, or use <i>Forgot password?</i>. For safety you are signed out automatically after <b>8 hours</b>."))
body.append('<h2>1.2 Resetting a forgotten password</h2>')
body.append(fig("forgot", "Reset your password", [
    ("Email", "Enter the e-mail address of your admin account."),
    ("Send reset link", "We e-mail you a secure link. It works once and expires after <b>30 minutes</b>. Open it and choose a new password."),
]))
body.append(box("tip", "Choosing a strong password", "Use at least <b>12 characters</b> with upper-case and lower-case letters, numbers and a symbol, e.g. <i>Toner#Mirpur2026</i>. Never share your password. Every person should have their own account."))
body.append('<h2>1.3 Signing out</h2><p>Click <b>Sign out</b> at the bottom of the left menu when you finish, especially on a shared computer. <b>View site</b> next to it opens the public website in a new tab so you can check your changes.</p>')
body.append("</section>")

# ---------- Chapter 2
body.append(chapter(2, "dashboard", "The Dashboard", "The Dashboard is the first page after signing in. It gives you a quick overview of the website and the latest customer inquiries."))
body.append(fig("dashboard", "Dashboard", [
    ("Main menu", "Every section of the admin panel, grouped into <b>Overview</b>, <b>Catalogue</b>, <b>Content</b> and <b>System</b>. The page you are on is highlighted in white. The red number next to <i>Inquiries</i> counts new, unread inquiries."),
    ("Summary cards", "Live totals of products, categories, brands, services and projects on the website. Click a card to open that section."),
    ("New inquiries", "How many inquiries are waiting for a reply. It is highlighted in red when there are new ones."),
    ("Recent inquiries", "The six latest inquiries with customer name, company and topic. Click one to open it, or <i>View all</i> to see the full list."),
    ("Recent activity", "The latest actions in the admin panel (sign-ins, edits, exports) and who did them."),
    ("Your account", "Your name and role, plus <b>View site</b> and <b>Sign out</b>."),
]))
body.append(box("info", "You only see what your role allows", "The menu shows only the sections your role may use. For example, an <i>Inquiry Manager</i> sees Dashboard and Inquiries only. See Chapter 9 for the full list of roles."))
body.append("</section>")

# ---------- Chapter 3
body.append(chapter(3, "inquiries", "Managing inquiries", "Every form a customer sends from the website (contact, product inquiry, networking project or corporate quotation) arrives here. A copy is also e-mailed to <b>info@mmbsbd.com</b>. This is the most important daily task: respond quickly and keep the status up to date."))
body.append('<h2>3.1 The inquiry list</h2>')
body.append(fig("inquiries", "Inquiries list", [
    ("Status tabs", "Show inquiries by stage: <i>New, In review, Quotation sent, In progress, Completed, Closed</i>. The number on each tab shows how many are in that stage."),
    ("Search box", "Find inquiries by customer name, e-mail, company or product. Press <b>Enter</b> or click <b>Filter</b>."),
    ("Type filter", "Show only one type: General, Product, Networking project or Corporate quote."),
    ("Export CSV", "Downloads the inquiries in the current view as a spreadsheet file that opens in Microsoft Excel or Google Sheets."),
    ("Inquiry row", "Date received, customer, type, what it is about and who it is assigned to. Click the row to open it."),
    ("Status badge", "The current stage of the inquiry. <span class='pill red'>New</span> means nobody has worked on it yet."),
]))
body.append('<h2>3.2 Working on an inquiry</h2>')
body.append(fig("inquiry-detail", "Inquiry details", [
    ("Customer details", "Company, e-mail, phone, the product and quantity requested. Networking and quotation requests also show location, number of network points or timeline."),
    ("Message", "Exactly what the customer wrote."),
    ("Reply buttons", "<b>Reply by email</b> opens your e-mail program with the customer's address filled in. <b>Call</b> and <b>WhatsApp</b> appear when the customer gave a phone number."),
    ("Status", "Change the stage as work progresses. It saves automatically."),
    ("Assigned to", "Choose the team member responsible for this customer."),
    ("Add internal note", "Write notes for your colleagues, e.g. <i>“Quotation sent 2 Dec, follow up Thursday.”</i> Customers never see notes."),
    ("Internal notes", "The history of all notes with the author and time."),
]))
body.append(table(["Status", "When to use it"], [
    ["<span class='pill red'>New</span>", "Just arrived, not opened yet (set automatically)"],
    ["<span class='pill'>In review</span>", "Someone is checking the requirement, stock or price"],
    ["<span class='pill'>Quotation sent</span>", "A formal price quotation has been sent to the customer"],
    ["<span class='pill'>In progress</span>", "Order confirmed: supply, delivery or installation is underway"],
    ["<span class='pill green'>Completed</span>", "Work delivered and finished"],
    ["<span class='pill grey'>Closed</span>", "No further action (cancelled, duplicate or no reply)"],
], "status"))
body.append(steps("Daily routine for inquiries", [
    "Open <b>Inquiries</b> and click the <b>New</b> tab.",
    "Open each inquiry, assign it to a team member and set the status to <b>In review</b>.",
    "Reply to the customer by e-mail, phone or WhatsApp.",
    "Add an internal note with what was promised and when.",
    "Update the status when the quotation is sent and when the work is completed.",
]))
body.append(box("tip", "Weekly report", "Click a status tab (for example <i>Completed</i>) and then <b>Export CSV</b> to get a ready-made spreadsheet for your weekly sales meeting."))
body.append("</section>")

# ---------- Chapter 4
body.append(chapter(4, "products", "Products", "The product catalogue shows what you supply. There is no online shop: customers send an inquiry from any product page and your team replies with a quotation."))
body.append('<h2>4.1 The product list</h2>')
body.append(fig("products", "Products list", [
    ("Add product", "Creates a new product."),
    ("Search products", "Find a product by name."),
    ("Product name", "Click the name to edit it. The small arrow icon opens the live product page on the website. <span class='pill amber'>Sample</span> marks example products from the initial setup: edit them with real details or delete them."),
    ("Published", "<b>Yes</b> means the product is visible on the website."),
    ("Featured", "<b>Yes</b> means it also appears in the <i>Featured products</i> section of the homepage."),
    ("Order and delete", "The ↑ ↓ arrows move a product up or down in the list (and on the website). The red bin deletes it after you confirm."),
]))
body.append('<h2>4.2 Editing a product: basic details</h2>')
body.append(fig("product-edit-1", "Product editor: basic details", [
    ("Product name", "The name customers see, e.g. <i>Canon NPG-88 Toner</i>. Required."),
    ("URL slug", "The web address of the page (mmbsbd.com/products/<b>canon-npg-88-toner</b>). Leave it blank and it is created from the name. Avoid changing it once published, because old links would stop working."),
    ("Category", "Where the product is listed. Required."),
    ("Brand", "The manufacturer. Used for brand filters and the brand logo."),
    ("Short description", "One or two sentences shown on product cards and in search results."),
    ("Publish panel", "<b>Published</b>: show on the website. <b>Featured on homepage</b>: show on the homepage. <b>New arrival</b>: adds a “New” label. Always click the red <b>Save changes</b> button when you finish."),
]))
body.append('<h2>4.3 Description, features and specifications</h2>')
body.append(fig("product-edit-2", "Product editor: description and specifications", [
    ("Detailed description", "The main text of the product page. Use the toolbar for <b>bold</b>, <i>italic</i>, headings (H2, H3), bullet lists, numbered lists, quotes, links and images. The ↶ button undoes the last change."),
    ("Key features", "Short selling points, <b>one per line</b>. Each line becomes a ✓ bullet on the website."),
    ("Technical specifications", "A table of facts, e.g. <i>Colour</i> → <i>Black, Cyan, Magenta, Yellow</i>. Click <b>Add specification</b> for a new row and the bin to remove one. <i>Group</i> (optional) puts related rows under a sub-heading."),
]))
body.append(box("rule", "Only publish verified information", "Enter specifications, prices and availability only when you have confirmed them with the manufacturer or distributor. If you are unsure, leave the field empty and let the customer ask for a quotation."))
body.append('<h2>4.4 Images, price and SEO</h2>')
body.append(fig("product-edit-3", "Product editor: images, availability and SEO", [
    ("Product images", "The first image is the <b>Main</b> picture. Use ↑ to move an image to the front, the bin to remove it, and the text box under each image to describe it (helps Google and visually-impaired visitors)."),
    ("Upload images", "Choose pictures from your computer (JPEG, PNG, WebP, GIF or AVIF, up to 8 MB). They are optimised automatically."),
    ("Add from library", "Re-use an image already in the Media library."),
    ("Availability", "<i>Not shown, In stock, Limited stock, Pre-order, Available on request</i> or <i>Out of stock</i>."),
    ("Price display", "<i>Request a Quote</i> (recommended), <i>Call for Price</i>, <i>Show price</i> (the Price (BDT) field is then displayed) or <i>Hide price</i>."),
    ("SEO title and meta description", "Optional text for Google search results: up to 70 and 170 characters. If left blank, the product name and short description are used."),
]))
body.append(steps("How to add a new product", [
    "Go to <b>Products</b> and click <b>Add product</b>.",
    "Enter the <b>Product name</b>, choose the <b>Category</b> and <b>Brand</b>, and write a short description.",
    "Add the detailed description, key features and specifications.",
    "Click <b>Upload images</b> and add at least one clear photo.",
    "Set <b>Availability</b> and <b>Price display</b>.",
    "Tick <b>Published</b> (and <b>Featured</b> if it should be on the homepage).",
    "Click <b>Save changes</b>, then use the arrow icon in the list to check the live page.",
]))
body.append("</section>")

# ---------- Chapter 5
body.append(chapter(5, "catalogue", "Categories and brands", "Categories organise the catalogue menu and filters. Brands power the brand logos and the <i>Shop by brand</i> filters."))
body.append(fig("categories", "Categories", [
    ("Add category", "Create a new category or sub-category (name, description, image, icon and parent)."),
    ("Parent", "A category with a parent is a <b>sub-category</b>. For example <i>Toner &amp; Cartridges</i> sits under <i>Printers &amp; Scanners</i>. Products in a sub-category also appear under the parent."),
    ("Order", "Lower numbers appear first in menus."),
    ("Row actions", "↑ ↓ to reorder, the bin to delete. A category that still contains products cannot be deleted. Move the products first."),
]))
body.append(fig("brands", "Brands", [
    ("Add brand", "Create a brand with its name, logo and website."),
    ("Brand row", "Click a brand to edit it. <b>Active</b> brands are shown on the website. Use the arrows to change the order of the brand logos on the homepage."),
]))
body.append(box("rule", "Logos", "Upload official brand logos in their original proportions. Do not stretch them or replace them with typed text."))
body.append("</section>")

# ---------- Chapter 6
body.append(chapter(6, "content", "Website content", "These sections control the text and pictures of the public website. Content editors use them most."))
body.append('<h2>6.1 Homepage</h2>')
body.append(fig("homepage", "Homepage editor", [
    ("Shortcuts", "Quick links to the other sections that appear on the homepage: featured products, categories, services, brand logos, testimonials and banners."),
    ("Hero section", "The large opening message: tagline, headline, supporting text and the two buttons (each with its text and the page it links to, e.g. <i>/products</i>)."),
    ("Save", "Each block has its own <b>Save</b> button. Click it before moving to the next block."),
], "Further down the same page: <b>Company introduction</b> (heading, text and key pillars) and <b>Statistics</b>. Only enter figures you can prove, such as years in business. Nothing is shown when the list is empty."))
body.append('<h2>6.2 Services, projects, testimonials, news, pages and banners</h2><p>All these sections work the same way: a list with an <b>Add</b> button, click a title to edit it, ↑ ↓ to reorder and the bin to delete.</p>')
body.append(fig("services", "Services list (same layout for Projects, Testimonials, Pages and Banners)", [
    ("Add service", "Create a new item."),
    ("Title", "Click to edit. The arrow icon opens the live page."),
    ("Row actions", "Reorder with ↑ ↓ or delete with the bin."),
]))
body.append(fig("posts", "News & Insights (articles)", [
    ("Add article", "Write a new article: title, category, cover image, excerpt and body text."),
    ("Article row", "Click to edit. Set <b>Status</b> to <i>Draft</i> while writing and <i>Published</i> when ready to go live."),
]))
body.append(table(["Section", "What it controls", "Good to know"], [
    ["Services", "The <i>Solutions</i> pages (networking, CCTV, printing…)", "Features are entered one per line"],
    ["Projects", "Case studies on the <i>Projects</i> page", "Enter a client name <b>only with the client's permission</b>"],
    ["Testimonials", "Customer quotes on the homepage", "<b>Real client feedback only</b>, never invented quotes"],
    ["News & Insights", "Articles and guides", "Drafts are not visible to the public"],
    ["Pages", "Privacy policy, terms and other simple pages", "Changing the slug changes the page address"],
    ["Banners", "Announcement strips on the Homepage, Products or Solutions page", "Untick <b>Active</b> to hide a banner without deleting it"],
]))
body.append("</section>")

# ---------- Chapter 7
body.append(chapter(7, "media", "Media library", "The Media library stores every image you upload, so you can re-use pictures across products, services, projects and pages."))
body.append(fig("media", "Media library", [
    ("Upload area", "Drag images from your computer onto this box, or click it to choose files. JPEG, PNG, WebP, GIF or AVIF up to 8 MB each. Images are converted to fast-loading WebP and hidden camera data (such as GPS location) is removed automatically."),
], "Uploaded images appear below the box. Each image has a <b>URL</b> button that copies its web address, and a bin to delete it."))
body.append(box("tip", "Best results", "Use bright, sharp photos on a plain background, at least <b>1200 pixels</b> wide. Name files clearly before uploading, e.g. <i>canon-npg-88-toner.jpg</i>."))
body.append("</section>")

# ---------- Chapter 8
body.append(chapter(8, "settings", "Site settings", "Company-wide information used across the whole website: contact details, e-mail notifications, social links, search engine settings, the chat assistant and the About page."))
body.append(fig("settings-1", "Site settings: contact information", [
    ("Contact information", "Company name, e-mail, phone, WhatsApp number (international format, e.g. 8801866208620), business hours, Google Maps embed link and office address. These appear in the header, footer, contact page and Google information."),
    ("Save", "Saves this block. Changes appear on the website immediately."),
]))
body.append(fig("settings-2", "Site settings: e-mail notifications and social media", [
    ("E-mail notifications", "Shows where inquiry e-mails are sent (the Contact e-mail above) and the sending address. A green <i>SMTP configured</i> label means e-mail sending is set up on the server."),
    ("Send test e-mail", "Sends a test message so you can confirm notifications arrive. Check the inbox and spam folder of info@mmbsbd.com."),
    ("Social media", "Your Facebook, LinkedIn and YouTube page addresses. They appear in the website footer and help Google and AI assistants link your profiles to the business."),
]))
body.append(box("info", "Action recommended", "The social media fields are currently empty. Add the full addresses of your official pages (e.g. <i>https://www.facebook.com/yourpage</i>) and click <b>Save</b>."))
body.append(fig("settings-3", "Site settings: SEO and integrations", [
    ("Default SEO", "The site title and description shown in Google results when a page has no SEO text of its own, plus the default image used when the site is shared on social media."),
    ("Integrations & chatbot", "Google Analytics 4 ID (format G-XXXXXXX), Google Search Console verification code, and the website assistant (chatbot) on/off switch and greeting message."),
], "The last block, <b>About page</b>, edits the heading, introduction, mission and vision shown on the About page."))
body.append("</section>")

# ---------- Chapter 9
body.append(chapter(9, "users", "Users and roles", "Give every staff member their own account with only the access they need. Only a <b>Super Administrator</b> can open this section."))
body.append(fig("users", "Users & roles", [
    ("Add user", "Create an account for a new team member."),
    ("User row", "Name, e-mail, role, last sign-in and status (Active or Disabled)."),
    ("Edit / Disable", "Change a user's details, role or password. <b>Disable</b> blocks sign-in immediately without deleting the account, e.g. when an employee leaves."),
    ("Role permissions", "Shows exactly what each role is allowed to do."),
]))
body.append(fig("user-add", "Adding a new user", [
    ("Name", "The person's full name."),
    ("Email", "Their work e-mail address. They sign in with it."),
    ("Role", "What they may do (see the table below)."),
    ("Password", "A temporary password of at least 12 characters with upper-case, lower-case, numbers and symbols. Give it to the person privately and ask them to change it. Changing a password signs the user out everywhere."),
    ("Save", "Creates the account."),
]))
Y, N = "<span class='yes'>✔</span>", "<span class='no'>—</span>"
body.append(table(["Area", "Super Admin", "Admin", "Content Editor", "Product Manager", "Inquiry Manager"], [
    ["Dashboard", Y, Y, Y, Y, Y],
    ["View inquiries", Y, Y, N, Y, Y],
    ["Manage &amp; export inquiries", Y, Y, N, N, Y],
    ["Products, categories, brands", Y, Y, N, Y, N],
    ["Homepage, services, projects, testimonials, news, pages, banners", Y, Y, Y, N, N],
    ["Media library", Y, Y, Y, Y, N],
    ["Site settings", Y, Y, N, N, N],
    ["Activity log", Y, Y, N, N, N],
    ["Users &amp; roles", Y, N, N, N, N],
], "matrix"))
body.append("</section>")

# ---------- Chapter 10
body.append(chapter(10, "activity", "Activity log", "A security record of the latest 300 actions: sign-ins, failed sign-in attempts, content changes, deletions and exports, with the person and time."))
body.append(fig("activity", "Activity log", [
    ("Log entry", "When it happened, who did it, the action (e.g. <i>login</i>, <i>update</i>, <i>delete</i>, <i>export</i>) and what was affected."),
], "Check the log if something changed unexpectedly, or if you see several <i>login_failed</i> entries, which may mean someone is trying to guess a password."))
body.append("</section>")

# ---------- Chapter 11
body.append(chapter(11, "help", "Troubleshooting and quick reference", "Answers to the most common questions."))
body.append(table(["Problem", "What to do"], [
    ["“Invalid email or password”", "Check Caps Lock and the e-mail spelling. After 5 attempts wait 15 minutes, or use <b>Forgot password?</b>."],
    ["I was signed out", "Sessions end after 8 hours, or when your password is changed. Sign in again."],
    ["My change is not on the website", "Make sure you clicked <b>Save</b> and that the item is <b>Published</b> / <b>Active</b>. Refresh the website page (Ctrl + F5)."],
    ["A section is missing from my menu", "Your role does not include it. Ask a Super Administrator."],
    ["Inquiry e-mails are not arriving", "Settings → E-mail notifications → <b>Send test e-mail</b>. Check the spam folder. If the label says <i>SMTP not configured</i>, contact technical support."],
    ["An image will not upload", "Use JPEG, PNG, WebP, GIF or AVIF under 8 MB."],
    ["I cannot delete a category", "It still contains products. Move them to another category first. (Its sub-categories become top-level categories.)"],
], "help"))
body.append('<h2>Quick reference</h2>')
body.append(table(["I want to…", "Go to"], [
    ["Reply to a customer", "Inquiries → open the inquiry → Reply by email / Call / WhatsApp"],
    ["Add or edit a product", "Products → Add product, or click the product name"],
    ["Show a product on the homepage", "Products → edit → tick <b>Featured on homepage</b> → Save changes"],
    ["Change phone, e-mail or address", "Site settings → Contact information → Save"],
    ["Change the homepage headline", "Homepage → Hero section → Save"],
    ["Write a news article", "News &amp; Insights → Add article → Status: Published"],
    ["Give a colleague access", "Users &amp; roles → Add user"],
    ["Download inquiries to Excel", "Inquiries → Export CSV"],
], "quick"))
body.append("</section>")

toc = "".join(f'<li><a href="#{cid}"><span class="toc-n">{n:02d}</span><span class="toc-t">{e(t)}</span></a></li>' for cid, n, t in chapters)

page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>MM Business Solution — Admin Panel User Manual v{VERSION}</title>
<style>
@page {{ size: A4; margin: 18mm 16mm 22mm; }}
@page :first {{ margin: 0; }}
:root {{ --g:#2E9E44; --g2:#7BC043; --ink:#0B1B2B; --slate:#4A5A6A; --line:#DCE5DD; --mist:#F3F8F3; --blue:#0865C5; --red:#E5202E; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin:0; font-family: "Inter", "DejaVu Sans", sans-serif; font-size: 19px; line-height: 1.55; color: var(--ink); }}
h1, h2, h3 {{ font-family: "Inter Display", "Inter", sans-serif; letter-spacing: -.01em; color: var(--ink); }}
h2 {{ font-size: 28px; margin: 34px 0 14px; padding-left: 14px; border-left: 6px solid var(--g); break-after: avoid; }}
h3 {{ font-size: 22px; margin: 0 0 10px; }}
p {{ margin: 0 0 14px; }}
b, strong {{ font-weight: 700; }}
a {{ color: inherit; text-decoration: none; }}
/* cover */
.cover {{ height: 297mm; position: relative; overflow: hidden; background: #fff; break-after: page; display: flex; flex-direction: column; }}
.cover .band {{ position:absolute; inset:auto 0 0 0; height: 118mm; background: linear-gradient(135deg, #1F7A35 0%, var(--g) 45%, var(--g2) 100%); clip-path: polygon(0 28%, 100% 0, 100% 100%, 0 100%); }}
.cover .leaf {{ position:absolute; right:-40mm; top: 40mm; width: 150mm; height: 150mm; border-radius: 50%; background: radial-gradient(circle at 30% 30%, rgba(123,192,67,.18), rgba(46,158,68,.04) 70%); }}
.cover .top {{ padding: 22mm 20mm 0; display:flex; justify-content: space-between; align-items: center; position: relative; }}
.cover .top img.lv {{ height: 17mm; }}
.cover .top .ver {{ font-size: 18px; font-weight: 700; color: var(--g); border: 2px solid var(--g); border-radius: 999px; padding: 6px 16px; }}
.cover .mid {{ padding: 30mm 20mm 0; position: relative; }}
.cover .kicker {{ font-size: 20px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; color: var(--g); margin-bottom: 10px; }}
.cover h1 {{ font-size: 64px; line-height: 1.04; margin: 0 0 18px; font-weight: 800; }}
.cover h1 span {{ color: var(--g); }}
.cover .sub {{ font-size: 24px; color: var(--slate); max-width: 150mm; }}
.cover .for {{ margin-top: 16mm; display:flex; align-items:center; gap: 18px; }}
.cover .for img {{ height: 24mm; background:#fff; border-radius: 14px; padding: 8px 12px; box-shadow: 0 6px 24px rgba(0,0,0,.08); }}
.cover .for div {{ font-size: 19px; color: var(--slate); }}
.cover .for div b {{ display:block; color: var(--ink); font-size: 22px; }}
.cover .foot {{ position: absolute; left: 20mm; right: 20mm; bottom: 16mm; color: #fff; display:flex; justify-content: space-between; align-items: flex-end; font-size: 18px; }}
.cover .foot b {{ font-size: 24px; display:block; }}
/* front matter */
.front {{ break-after: page; }}
.doc-info {{ width:100%; border-collapse: collapse; margin: 8px 0 26px; }}
.doc-info td {{ padding: 12px 16px; border-bottom: 1px solid var(--line); font-size: 19px; }}
.doc-info td:first-child {{ width: 36%; color: var(--slate); font-weight: 600; }}
.how {{ display:grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
.how div {{ background: var(--mist); border-radius: 16px; padding: 18px 20px; font-size: 18px; }}
.how .dot {{ margin-right: 8px; }}
.toc {{ list-style: none; padding: 0; margin: 10px 0 0; columns: 1; }}
.toc li a {{ display:flex; align-items:center; gap: 18px; padding: 13px 4px; border-bottom: 1px dashed var(--line); font-size: 21px; font-weight: 600; }}
.toc-n {{ font-family: "Inter Display"; font-weight: 800; color: #fff; background: var(--g); width: 44px; height: 44px; border-radius: 12px; display:grid; place-items:center; font-size: 19px; flex: none; }}
.page-title {{ font-size: 40px; margin: 0 0 18px; font-weight: 800; }}
/* chapters */
.chapter {{ break-before: page; }}
.ch-head {{ display:flex; align-items:center; gap: 22px; background: linear-gradient(120deg, #1F7A35, var(--g) 55%, var(--g2)); color:#fff; border-radius: 22px; padding: 22px 28px; margin-bottom: 22px; }}
.ch-num {{ font-family: "Inter Display"; font-weight: 800; font-size: 60px; line-height: 1; opacity: .9; }}
.ch-kicker {{ margin:0; font-size: 18px; letter-spacing: .14em; text-transform: uppercase; opacity: .85; font-weight: 700; }}
.ch-head h1 {{ color:#fff; margin: 2px 0 0; font-size: 38px; font-weight: 800; }}
.lead {{ font-size: 21px; color: var(--slate); }}
figure {{ margin: 18px 0 12px; break-inside: avoid; }}
.shot {{ border-radius: 14px; overflow: hidden; border: 1px solid var(--line); box-shadow: 0 10px 30px rgba(11,27,43,.10); background:#fff; }}
.shot img {{ display:block; width:100%; }}
figcaption {{ margin-top: 10px; font-size: 18px; color: var(--slate); display:flex; align-items:center; gap: 10px; }}
.tag {{ background: var(--ink); color:#fff; font-weight:700; font-size: 18px; border-radius: 6px; padding: 1px 10px; }}
.legend {{ list-style:none; padding:0; margin: 6px 0 18px; display:grid; gap: 10px; }}
.legend li {{ display:flex; gap: 14px; align-items: flex-start; background: var(--mist); border-radius: 14px; padding: 12px 16px; break-inside: avoid; }}
.legend li strong {{ display:block; font-size: 19px; }}
.legend li span:not(.dot):not(.pill) {{ font-size: 18px; color: #2C3B4A; }}
.dot {{ flex:none; width: 34px; height: 34px; border-radius: 50%; background: var(--g); color:#fff; font-weight: 800; font-size: 18px; display:inline-grid; place-items:center; box-shadow: 0 0 0 3px #fff, 0 0 0 5px rgba(46,158,68,.35); }}
.fig-note {{ font-size: 18px; color: var(--slate); border-left: 4px solid var(--line); padding-left: 14px; }}
.box {{ display:flex; gap: 16px; border-radius: 16px; padding: 16px 20px; margin: 16px 0; break-inside: avoid; border: 2px solid; }}
.box p {{ margin: 4px 0 0; font-size: 18px; }}
.box-ic {{ font-size: 28px; line-height: 1.2; }}
.box.tip {{ background:#F1FAF0; border-color:#BFE3C2; }}
.box.warn {{ background:#FFF6E8; border-color:#F4D29A; }}
.box.info {{ background:#EEF5FD; border-color:#B9D5F3; }}
.box.rule {{ background:#F4F1FB; border-color:#D3C8F0; }}
.steps {{ background:#fff; border: 2px solid var(--g); border-radius: 18px; padding: 18px 22px 8px; margin: 18px 0; break-inside: avoid; }}
.steps h3 {{ color: var(--g); }}
.steps ol {{ counter-reset: s; list-style: none; padding: 0; margin: 0; }}
.steps li {{ counter-increment: s; position: relative; padding: 0 0 12px 50px; font-size: 19px; }}
.steps li::before {{ content: counter(s); position:absolute; left:0; top: -2px; width: 34px; height: 34px; border-radius: 10px; background: var(--g); color:#fff; font-weight:800; display:grid; place-items:center; font-size: 18px; }}
table {{ width:100%; border-collapse: separate; border-spacing: 0; margin: 16px 0 20px; font-size: 18px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; break-inside: auto; }}
thead th {{ background: var(--ink); color:#fff; text-align:left; padding: 12px 14px; font-weight: 700; font-size: 18px; }}
tbody td {{ padding: 11px 14px; border-top: 1px solid var(--line); vertical-align: top; }}
tbody tr:nth-child(even) td {{ background: #F8FBF8; }}
tr {{ break-inside: avoid; }}
table.matrix td:not(:first-child), table.matrix th:not(:first-child) {{ text-align:center; }}
table.matrix th {{ font-size: 18px; }}
.yes {{ color: var(--g); font-weight: 800; font-size: 20px; }}
.no {{ color: #9AA8B4; }}
.pill {{ display:inline-block; border-radius: 999px; padding: 0 12px; font-weight: 700; font-size: 18px; background:#E8EEF4; color: var(--ink); white-space: nowrap; }}
.pill.red {{ background:#FDE8EA; color: var(--red); }}
.pill.green {{ background:#E3F5E6; color:#1F7A35; }}
.pill.grey {{ background:#ECEFF2; color:#5B6B7A; }}
.pill.amber {{ background:#FFF1D6; color:#A86A00; }}
.back {{ break-before: page; height: 250mm; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }}
.back img {{ height: 22mm; margin-bottom: 16mm; }}
.back h2 {{ border: 0; padding: 0; font-size: 34px; margin: 0 0 12px; }}
.back p {{ color: var(--slate); font-size: 20px; max-width: 140mm; }}
.back .rule {{ width: 60mm; height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--g), var(--g2)); margin: 10mm 0; }}
</style></head><body>

<div class="cover">
  <div class="leaf"></div><div class="band"></div>
  <div class="top"><img class="lv" src="img/linkvision-logo.png" alt="LinkVision Software Solution"><span class="ver">Version {VERSION} · Initial release</span></div>
  <div class="mid">
    <p class="kicker">User Manual</p>
    <h1>Admin Panel<br><span>User Guide</span></h1>
    <p class="sub">A step-by-step guide to managing the MM Business Solution website: inquiries, products, content, settings and users.</p>
    <div class="for"><img src="img/mm-logo.png" alt="MM Business Solution"><div>Prepared for<b>MM Business Solution</b>mmbsbd.com/admin</div></div>
  </div>
  <div class="foot"><div><b>LinkVision Software Solution</b>Designed &amp; documented by LinkVision</div><div>{DATE}</div></div>
</div>

<div class="front">
  <h1 class="page-title">About this manual</h1>
  <table class="doc-info">
    <tr><td>Document</td><td>Admin Panel User Manual</td></tr>
    <tr><td>System</td><td>MM Business Solution website CMS: https://mmbsbd.com/admin</td></tr>
    <tr><td>Version</td><td>{VERSION} (initial version)</td></tr>
    <tr><td>Date</td><td>{DATE}</td></tr>
    <tr><td>Prepared by</td><td>LinkVision Software Solution</td></tr>
    <tr><td>Intended readers</td><td>All MM Business Solution staff who use the admin panel</td></tr>
  </table>
  <h2>How to read the screenshots</h2>
  <div class="how">
    <div><span class="dot">1</span> Each screenshot has <b>green numbered markers</b> around the important buttons and fields.</div>
    <div><span class="dot">2</span> The list under the screenshot explains each number <b>in the same order</b>.</div>
    <div>✅ <b>Step-by-step boxes</b> show complete tasks from start to finish.</div>
    <div>💡 <b>Coloured notes</b> give tips, warnings and important rules.</div>
  </div>
  <p style="margin-top:18px;color:var(--slate);font-size:18px">The screenshots use sample inquiries for illustration. Names, e-mail addresses and phone numbers shown in them are examples only.</p>
</div>

<div class="front">
  <h1 class="page-title">Contents</h1>
  <ol class="toc">{toc}</ol>
</div>

{''.join(body)}

<div class="back">
  <img src="img/linkvision-logo.png" alt="LinkVision Software Solution">
  <h2>Thank you</h2>
  <p>This manual was prepared by <b>LinkVision Software Solution</b> for <b>MM Business Solution</b>.</p>
  <div class="rule"></div>
  <p>Admin Panel User Manual · Version {VERSION} · {DATE}</p>
</div>
</body></html>'''

OUT.write_text(page, encoding="utf-8")
print("wrote", OUT)
