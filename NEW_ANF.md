# ANF TECH Online Bookstore – Complete Project Plan

> Single-file edition of the full plan, built 2026-11-26 from `docs/*.md` and `database/*.sql`.
> Stack: React 19 · Vite · JavaScript · Tailwind CSS · React Router · Axios · `motion` | Java 21 · Spring Boot 4.x · Spring Security (HttpSession) · Maven | **MySQL**.
> Projects: `anftech-frontend/` and `anftech-backend/` (separate folders).

## Contents

- [Overview](#overview)
- [01 – Requirements Analysis & Open Questions](#01--requirements-analysis--open-questions)
- [02 – Software Requirements Specification (SRS)](#02--software-requirements-specification-srs)
- [03 – Sitemaps & User Journeys](#03--sitemaps--user-journeys)
- [04 – System Architecture](#04--system-architecture)
- [05 – Database Design (MySQL)](#05--database-design-mysql)
- [06 – REST API Specification](#06--rest-api-specification)
- [07 – Folder Structures](#07--folder-structures)
- [08 – UI/UX Design Guidelines](#08--uiux-design-guidelines)
- [09 – Development Roadmap & Sprints](#09--development-roadmap--sprints)
- [10 – Testing Strategy & Deployment](#10--testing-strategy--deployment)
- [11 – Risks & Technical Challenges](#11--risks--technical-challenges)
- [Appendix A – database/schema.sql](#appendix-a--databaseschemasql)
- [Appendix B – database/sample-data.sql](#appendix-b--databasesample-datasql)


---

## Overview

**Status:** Plan agreed. All 30 open-question defaults were accepted on 26 Nov 2026 (see the decision log in [01](#01--requirements-analysis--open-questions)). Waiting for the go-ahead to start Sprint 0. No application code has been written yet.
**Date:** 26 Nov 2026
**Stack (fixed):** React 19 · Vite · JavaScript · Tailwind CSS · React Router · Axios | Java 21 · Spring Boot · Spring Security (HttpSession) · Maven · REST | **MySQL**

### How to review this plan

1. Start with the decision log at the top of **[01 – Requirements analysis & open questions](#01--requirements-analysis--open-questions)**. It records what was agreed: all defaults, separate frontend/backend projects, animation, Spring Boot 4.x and the switch from PostgreSQL to **MySQL**.
2. Then read the section you're working on. Every later section already reflects those decisions.

| # | Document | Covers task(s) |
|---|----------|----------------|
| 01 | [Requirements analysis & open questions](#01--requirements-analysis--open-questions) | 1, 2 |
| 02 | [Software Requirements Specification (SRS)](#02--software-requirements-specification-srs) | 3 |
| 03 | [Sitemaps & user journeys](#03--sitemaps--user-journeys) | 4, 5, 6 |
| 04 | [System architecture](#04--system-architecture) | 7 |
| 05 | [Database design (ERD, tables, keys, normalization)](#05--database-design-mysql) | 8, 9 |
| –  | [`database/schema.sql`](#appendix-a--databaseschemasql) · [`database/sample-data.sql`](#appendix-b--databasesample-datasql) | 9 |
| 06 | [REST API specification](#06--rest-api-specification) | 10 |
| 07 | [Frontend & backend folder structures](#07--folder-structures) | 11 |
| 08 | [UI/UX design guidelines](#08--uiux-design-guidelines) | 12 |
| 09 | [Development roadmap & sprints](#09--development-roadmap--sprints) | 13, 14 |
| 10 | [Testing strategy & deployment](#10--testing-strategy--deployment) | (section 14 of brief) |
| 11 | [Risks & technical challenges](#11--risks--technical-challenges) | 15 |

### The plan in one page

- **Two separate projects:** `anftech-frontend/` (one React app containing the public customer site and the protected admin dashboard, with separate layouts and lazy-loaded route trees) and `anftech-backend/` (Spring Boot REST API backed by MySQL). They connect only over the REST API.
- **UI/UX:** clean, premium design in the ANF TECH palette, with purposeful animation (page transitions, card hover lift, add-to-cart feedback with mini-cart drawer, scroll reveals) and mobile-first conveniences (bottom navigation, search suggestions, "continue where you left off"). Reduced-motion users are respected.
- **Catalogue model:** `Language → Grade → Subject → Term → Unit → Product`. A *subject offering* (language + grade + subject) is the single record the admin uses to say "this subject is available for this grade in this medium". Units hang off an offering + term. Products point to an offering, optionally a term, optionally a unit. The database itself enforces that a product's unit belongs to the same offering and term.
- **Ordering:** cart → customer details form → backend creates an order (`PENDING`, reference such as `ANF-2026-000124`) using **server-side prices and stock** → customer is sent to `wa.me/<number from settings>` with a pre-filled message. The admin then moves the order through `Pending → Contacted → Confirmed → Processing → Ready for Delivery → Delivered` (or `Cancelled`). Every status change is logged.
- **Stock:** checked when the order is placed and deducted when the admin marks it **Confirmed** (restored if it's cancelled later). Every stock movement is written to `inventory_transactions`.
- **Accounts:** optional for customers. One `users` table with roles `CUSTOMER`, `STAFF`, `SUPER_ADMIN`. Session cookie auth with CSRF protection.
- **Everything customer-facing is admin-managed:** taxonomy, products, images, homepage hero, featured items, contact details, WhatsApp number, social links, About text.
- **Delivery:** 11 sprints (Sprint 0 setup → Sprint 10 hardening), about 16–17 weeks for one developer (estimate only, to be revised once team size and deadline are known).

---

## 01 – Requirements Analysis & Open Questions

> **Decision log – 26 Nov 2026:** the client accepted **all proposed defaults** for Q1–Q30 below. They are now the agreed requirements for v1.
> One correction made by the planner on the same day: the Q26 default was changed from Spring Boot 3.5.x to **the latest Spring Boot 4.x release**, because Spring Boot 3.5's free (OSS) support ended in June 2026.
> **Further decisions – 26 Nov 2026:**
> - Frontend and backend are **two separate project folders** (`anftech-frontend/`, `anftech-backend/`), replacing the Q28 monorepo default. See [07 §0](#0-project-layout-two-separate-projects).
> - The UI gets **tasteful, purposeful animation** and extra UX conveniences (mobile bottom nav, mini-cart, search suggestions). This adds the frontend library **`motion`**. See [08 §10–11](#10-motion--interaction-design).
> - **Database changed from PostgreSQL to MySQL (client decision, 26 Nov 2026).** The original brief asked for PostgreSQL; the project now uses **MySQL 9.7 LTS** (8.4 LTS also supported) in every environment. Tables, relationships and business rules are unchanged. Schema, SQL scripts, setup, testing, deployment and risks have all been updated. See [05 §0](#0-mysql-specific-design-notes).
>
> Still needed from the client (not decisions, just inputs): logo files (Q25), and optionally the Gen-Z Clothing project folder (Q26) and business details (Q29).

### 1. What the brief asks for

| Area | Summary of the requirement | Analysis |
|------|---------------------------|----------|
| Business | Sri Lankan e-commerce site for educational books and papers, branded ANF TECH | Small business, non-technical owner, so admin usability matters as much as the customer UI |
| Catalogue | Browse by Language → Grade → Subject → Term → Unit → Books/Papers | This is a 5-level hierarchy. It needs a careful data model (section 3) and a UX that doesn't feel like 6 clicks to reach a product |
| Products | Books and several paper types (model, past, revision, other) | Needs a **product type** concept with a Book/Paper category so the dashboard can count each separately |
| Cart | Add, change quantity, remove, see subtotals and total; works for guests | Guests have no account, so the cart has to live in the browser for them. Prices must be re-checked on the server |
| Ordering | No payment gateway. Order summary is sent via WhatsApp Click-to-Chat | WhatsApp redirection **is not** confirmation, so a real order record, a reference number, a status workflow and stock rules are required |
| Auth | Optional customer accounts; secure admin area; RBAC | Session-based auth (HttpSession) with CSRF protection; roles in DB |
| Admin | Full CRUD for taxonomy, products, images, inventory, orders, customers, admins, settings; dashboard with charts | About 15 admin screens. Bulk-assignment tools are needed or data entry becomes painful (3 languages × 13 grades × N subjects × 3 terms) |
| Content | All customer-side content managed from admin | Settings store for business details, WhatsApp number, social links, homepage hero, About text |
| Database | MySQL (changed from PostgreSQL on 26 Nov 2026), normalized, PK/FK/indexes, scalable | See [05-database-design.md](#05--database-design-mysql) |
| Non-functional | Responsive, modern, minimal, secure, maintainable | Tamil and Sinhala text must render well, so fonts need checking (section 4) |

### 2. Key design conclusions (proposed, need your OK)

1. **Subject offering** = (language, grade, subject). This one record implements "assign subjects to languages and grades" and drives which grades and subjects customers see.
2. **Units** belong to an offering + term (e.g. *Tamil Medium · Grade 10 · Mathematics · 1st Term · Unit 03*).
3. **Products** belong to exactly one offering, optionally one term, and optionally one unit. A unit can only be set if a term is set, and the unit must match that offering and term. The database enforces this with a composite foreign key.
4. **Order lines store a snapshot** of the product name and unit price, so later price edits never change past orders.
5. **Stock is changed only through inventory transactions** (restock, adjustment, order deduction, order restore), which gives an audit trail.
6. **Guest cart = browser `localStorage`. Registered-user cart = `carts`/`cart_items` tables**, merged at login. The server re-prices and re-checks stock at checkout either way.
7. **Single `users` table with roles** instead of a separate `admin_users` table. Spring Security works naturally with one principal type; admin endpoints are protected by role. A separate admin table isn't justified at this scale.
8. **Soft delete for products** (`deleted_at`) because products are referenced by orders and inventory history. For taxonomy items (language, grade, subject, term, unit), deleting is **blocked while in use**, and the UI suggests "Deactivate" instead.

### 3. Ambiguities found in the brief

| # | Ambiguity | Why it matters |
|---|-----------|----------------|
| A1 | Many real products are **not term-specific**: past papers, full-year textbooks/workbooks, Grade 5 Scholarship papers, O/L & A/L exam papers | The flow Subject → Term → Products would hide them |
| A2 | **A/L (Grades 12–13) uses streams** (Science, Commerce, Arts, Technology) and different subjects | May need an extra level, or subjects listed directly under the grade |
| A3 | Can one product belong to **more than one medium or grade**? (e.g. a bilingual book, a revision book for Grades 10 & 11) | Determines whether products link to one offering or many |
| A4 | Are any products **digital (PDF downloads)**? | Digital products need secure file delivery and no stock |
| A5 | When is **stock reduced**: when the order is placed, or when the admin confirms it? | A WhatsApp order may never be completed |
| A6 | **Delivery charges**: shown on the website or agreed on WhatsApp? | Affects the order total and the WhatsApp message |
| A7 | "Order Details" (customer page 9): checkout form, confirmation page, or order tracking? | I assumed checkout form + confirmation page |
| A8 | **Best-selling / Popular categories**: calculated automatically or chosen by admin? | Affects data model and admin UI |
| A9 | **Website UI language**: English-only UI, or Tamil/Sinhala UI too? | Full i18n is a large extra scope |
| A10 | Should admins be able to **edit an order** after the WhatsApp discussion, or **create orders manually** for customers who order by phone or WhatsApp directly? | Common in practice, but not in the brief |
| A11 | Should the admin record **payment status** (e.g. Unpaid/Paid, COD/Bank transfer) even though payment happens outside the site? | The brief says payment is discussed outside but doesn't say whether it's tracked |

### 4. Open questions (please answer; defaults are shown)

> Reply with the question number and either **"default"** or your answer. Questions marked **(blocking)** must be settled before the sprint shown.

#### Catalogue & products
| # | Question | Proposed default |
|---|----------|------------------|
| Q1 **(blocking – Sprint 2)** | Can a product have **no term** (full-year books, past papers, exam papers)? | **Yes.** Term is optional. The Term Selection page shows a 4th card, **"All Terms / General"**, for term-less items |
| Q2 **(blocking – Sprint 2)** | A/L streams: add a "Stream" level for Grades 12–13? | **No.** Admin creates subjects such as *Combined Mathematics*, *Accounting* directly under Grade 12/13. A stream level can be added later |
| Q3 | Grade 5 Scholarship & O/L/A/L exam papers: how are they classified? | As a **subject** under the grade (e.g. *Scholarship Exam* under Grade 05) with product type *Past Paper* / *Model Paper* |
| Q4 **(blocking – Sprint 2)** | One product = one medium + grade + subject? | **Yes.** Each medium version is a separate product with its own stock |
| Q5 | Any digital/PDF products? | **No**, physical only in v1 |
| Q6 | Extra product fields: ISBN, edition, year, page count, product code/SKU, discounted price? | **None** beyond the brief (name, author, publisher, descriptions, price, stock, images). Tell me which ones you want |
| Q7 | Who manages **product types** (Book, Model Paper, Past Paper, Revision Paper, Workbook, Other)? | Seeded list, **editable by Super Admin** on a small screen |
| Q8 | Homepage sections | **Featured** = admin tick-box; **New Arrivals** = newest active products; **Best-Selling** = calculated from confirmed/delivered orders (falls back to featured when there are no sales yet); **Popular Categories** = subjects the admin marks as "popular" |
| Q9 | UI language | **English UI only.** Language, subject and product names can be entered in Tamil/Sinhala script. Full trilingual UI can be a later phase |

#### Orders, stock & delivery
| # | Question | Proposed default |
|---|----------|------------------|
| Q10 **(blocking – Sprint 6)** | Checkout fields | Full name*, mobile number*, WhatsApp number (if different), address line 1*, address line 2, city*, district* (25-district dropdown), email (optional), note to shop (optional) |
| Q11 **(blocking – Sprint 6)** | Delivery charges | **Not calculated on the site.** The order summary and WhatsApp message say "Delivery charges will be confirmed via WhatsApp" |
| Q12 **(blocking – Sprint 6)** | Stock rules | Order **cannot be placed** if quantity > stock. Stock is **deducted when the admin sets the status to Confirmed** and restored if a confirmed order is later Cancelled. Out-of-stock items show "Out of stock" and can't be added to the cart |
| Q13 | Order reference format | `ANF-<year>-<6-digit sequence>`, e.g. `ANF-2026-000124` |
| Q14 | Admin edits order lines after WhatsApp chat / creates manual orders | **Not in v1.** Admin cancels and the customer re-orders, or the admin notes the change in the order's admin note. Can be added as Phase 11 |
| Q15 | Record payment status/method on the order? | **Not in v1** (outside the brief). Easy to add: `payment_status`, `payment_method` columns |
| Q16 | Order tracking for guests (enter order no. + phone to see status)? | **Not in v1** |
| Q17 | Auto-expire orders left in *Pending* (customer never sent the WhatsApp message)? | **No automation.** Dashboard highlights Pending orders older than 3 days so admin can cancel them |
| Q18 | Max quantity per product per order? | 99 (prevents typos like 1000) |

#### Accounts & admin
| # | Question | Proposed default |
|---|----------|------------------|
| Q19 **(blocking – Sprint 1)** | Customer login identifier: email or mobile number? | **Email + password** (mobile stored for orders) |
| Q20 | Password reset by email needs an email service (e.g. Gmail SMTP / Brevo free tier). Available? | **v1: no self-service reset.** Admin can reset a customer's password; email reset added once SMTP is available |
| Q21 | Registered-customer features in v1 | Profile, saved default address (pre-fills checkout), **My Orders** history with status, cart saved across devices |
| Q22 **(blocking – Sprint 1)** | Admin roles | **SUPER_ADMIN**: everything. **STAFF**: catalogue, products, inventory, orders, customers (read-only); **no** admin-user management, **no** settings |
| Q23 | Customer management actions | View list, details, order history, and **activate/deactivate** account |

#### Content, branding & infrastructure
| # | Question | Proposed default |
|---|----------|------------------|
| Q24 | Contact Us page | Business details, WhatsApp button, phone/email links, embedded Google Map. **No contact form** in v1 (it would need a messages inbox in admin) |
| Q25 **(blocking – Sprint 0)** | Logo files | The supplied logo is a 3D oval on a white background. I need a **transparent PNG (≥1000 px) or SVG**, ideally also a **flat/horizontal** version for the header and a square icon for the favicon |
| Q26 **(blocking – Sprint 0)** | Gen-Z Clothing project | Please share its folder path so I match its **Spring Boot version, Tailwind version, auth/session code, folder layout and naming**. Otherwise I default to **the latest Spring Boot 4.x** (3.5.x no longer receives free security patches) + Tailwind CSS v4 + React Router v7 |
| Q27 **(blocking – Sprint 0)** | Supporting libraries (no stack change, but please approve): **Flyway** (DB migrations), **spring-boot-starter-validation**, **springdoc-openapi** (Swagger UI for API testing), **Recharts** (dashboard charts), **Vitest + React Testing Library**, **JUnit 5 + Mockito + Spring Boot Test**, **Testcontainers** (needs Docker) | Approve all; Lombok only if Gen-Z used it |
| Q28 | Repository layout | ~~One monorepo~~ **Decided:** two separate project folders `anftech-frontend/` and `anftech-backend/` under one parent folder |
| Q29 | Business details for seeding (WhatsApp number, phone, email, address, social links, About text) | Can be filled in later via Settings; placeholders used in development |
| Q30 | Hosting budget, domain (e.g. `anftech.lk`), expected catalogue size, traffic, deadline, team size | Assumed: < 2,000 products, < 500 orders/month, one developer, budget around USD 5–15/month |

### 5. Assumptions used in this plan (until answered)

- All defaults above.
- Currency is **LKR**, shown as `Rs. 1,250.00`. Timezone is **Asia/Colombo**.
- Phone numbers are validated as Sri Lankan numbers (`07XXXXXXXX`, `+947XXXXXXXX`) and stored normalised as `+947XXXXXXXX`.
- WhatsApp number is stored in international format without `+` (e.g. `94771234567`), as `wa.me` requires.
- Single shop/location, single currency, no tax calculation.
- MySQL 9.7 LTS (or 8.4 LTS), InnoDB tables, `utf8mb4` character set. **MySQL Server must be installed locally before Sprint 0** (MySQL Installer for Windows, or Docker if you prefer).

---

## 02 – Software Requirements Specification (SRS)

**Product:** ANF TECH Online Bookstore · **Version:** 0.1 (draft) · **Basis:** client brief + defaults in [01](#01--requirements-analysis--open-questions)

### 1. Introduction

#### 1.1 Purpose
This SRS defines the functional and non-functional requirements of the ANF TECH Online Bookstore, a web platform for selling educational books and papers to Sri Lankan students, parents and teachers, with ordering completed over WhatsApp.

#### 1.2 Scope
In scope (v1):
- Customer website: browse by medium, grade, subject, term and unit; search, filter and sort; product details; cart; checkout via WhatsApp; optional accounts.
- Admin dashboard: taxonomy, products, images, inventory, orders, customers, admin users, website settings, dashboard statistics.

Out of scope (v1): online payments, delivery-fee calculation, courier integration, digital downloads, trilingual UI, email notifications, mobile apps, discounts/coupons, reviews/ratings.

#### 1.3 Definitions
| Term | Meaning |
|------|---------|
| Medium / Language | Language of instruction: Tamil, Sinhala, English |
| Subject offering | A subject made available for a specific medium + grade |
| Unit | A syllabus unit within a subject offering and term |
| Product | A sellable item: a Book or a Paper (model, past, revision, …) |
| Product type | Classification of a product; each type has a category: BOOK, PAPER or OTHER |
| Order | A customer's request created on the website and continued on WhatsApp |
| Guest | A visitor who is not logged in |

#### 1.4 References
Client brief (ANF TECH – Complete Project Planning & System Requirements), ANF TECH logo.

### 2. Overall description

#### 2.1 Product perspective
A three-tier web system: React SPA → Spring Boot REST API → MySQL. WhatsApp (wa.me Click-to-Chat) is an external hand-off, not an integration. There is no API key and no message sending by the server.

#### 2.2 User classes
| User | Description | Access |
|------|-------------|--------|
| Guest | Any visitor | Browse, search, cart, place order |
| Registered customer | Signed-up visitor | Guest rights + profile, saved address, order history, saved cart |
| Staff (admin) | Shop employee | Catalogue, products, inventory, orders, view customers |
| Super Admin | Shop owner | Everything, including admin users and website settings |

#### 2.3 Operating environment
Modern browsers (Chrome, Edge, Safari, Firefox; last 2 versions; Android Chrome and iOS Safari). Server: Java 21 runtime, MySQL 8.4 LTS or newer (9.7 LTS recommended).

#### 2.4 Constraints
- Fixed stack (see [README](#overview)); MySQL only (InnoDB, utf8mb4).
- No payment gateway in v1.
- Authentication via server-side HttpSession (cookie), not JWT.
- Branding must follow the ANF TECH palette.

### 3. Functional requirements

Priority: **M** = must (v1), **S** = should (v1 if time allows), **C** = could (later).

#### 3.1 Customer website – navigation & content
| ID | Requirement | P |
|----|-------------|---|
| FR-C-01 | Header shows logo, nav (Home, Browse Books, About Us, Contact Us), search bar, cart icon with item count, Login/Signup (or account menu) | M |
| FR-C-02 | Homepage shows hero (admin-editable), Featured, Popular Categories, New Arrivals, Best-Selling, footer | M |
| FR-C-03 | Footer shows logo, contact details, social links, quick links (all from settings) | M |
| FR-C-04 | About Us and Contact Us content come from settings; Contact page has WhatsApp button and map embed | M |

#### 3.2 Customer website – browsing
| ID | Requirement | P |
|----|-------------|---|
| FR-C-10 | Language selection page lists **active** languages as cards | M |
| FR-C-11 | Grade selection lists active grades that have ≥1 active subject offering in the chosen language | M |
| FR-C-12 | Subject selection lists active offerings for the chosen language + grade | M |
| FR-C-13 | Term selection lists active terms plus "All Terms / General" when term-less products exist (Q1) | M |
| FR-C-14 | Materials page lists products for the chosen offering + term, grouped by unit (in unit order), with an "Other materials" group for products without a unit | M |
| FR-C-15 | Materials page can filter by product type (Books, Model Papers, Past Papers, Revision Papers, …), availability, price range, and sort by newest, price ↑/↓, name | M |
| FR-C-16 | A breadcrumb / step indicator shows the current path and allows jumping back to any step | M |
| FR-C-17 | Global search (name, author, publisher, subject) with results page supporting the same filters plus medium/grade/subject filters | M |
| FR-C-18 | Each step uses SEO-friendly URLs (e.g. `/browse/tamil/grade-10/mathematics/term-1`) so pages can be bookmarked and shared | M |
| FR-C-19 | Inactive or deleted items never appear to customers | M |

#### 3.3 Product listing & details
| ID | Requirement | P |
|----|-------------|---|
| FR-C-20 | Product card: cover image, name, author (if any), price, short description, availability badge, View Details, Add to Cart (disabled when out of stock) | M |
| FR-C-21 | Product details: large cover, image gallery, name, author, publisher, description, language, grade, subject, term, unit, type, price, stock status, quantity selector (1 … min(stock, 99)), Add to Cart | M |
| FR-C-22 | Product data comes from the API; nothing is hard-coded | M |
| FR-C-23 | Product details shows "Related materials" (same offering & term) | S |

#### 3.4 Cart
| ID | Requirement | P |
|----|-------------|---|
| FR-C-30 | Add product with quantity; adding an existing product increases its quantity | M |
| FR-C-31 | Increase, decrease (min 1), remove item; clear cart | M |
| FR-C-32 | Show image, name, unit price, quantity, line subtotal, grand total | M |
| FR-C-33 | Guest cart persists in the browser across page reloads | M |
| FR-C-34 | Logged-in cart persists on the server; the guest cart is merged into it at login | M |
| FR-C-35 | Before checkout, the cart is validated against the server: price changes, stock shortages and unavailable items are shown to the customer | M |
| FR-C-36 | Continue Shopping and Proceed to Order actions | M |

#### 3.5 Ordering via WhatsApp
| ID | Requirement | P |
|----|-------------|---|
| FR-C-40 | Checkout form collects customer details (Q10); logged-in users get it pre-filled from their profile/default address | M |
| FR-C-41 | Server validates all fields, re-prices every line from the database, rejects quantities above stock, and creates the order with status PENDING and a unique reference (Q13) | M |
| FR-C-42 | Server returns the order summary and a WhatsApp Click-to-Chat URL using the WhatsApp number from settings | M |
| FR-C-43 | WhatsApp message contains: order reference, customer name, contact number, delivery address, each product (name, qty, unit price, line total), total, and the delivery-charge note | M |
| FR-C-44 | Order confirmation page shows the summary, an "Open WhatsApp" button (and auto-redirect), and a note that the order is confirmed only after the shop replies | M |
| FR-C-45 | The cart is cleared once the order is created | M |
| FR-C-46 | Order creation is rate-limited per IP to stop spam | M |

#### 3.6 Customer accounts (optional)
| ID | Requirement | P |
|----|-------------|---|
| FR-C-50 | Sign up (name, email, mobile, password), login, logout | M |
| FR-C-51 | Browsing and ordering never require login | M |
| FR-C-52 | Profile: edit name, mobile, default address; change password | M |
| FR-C-53 | My Orders: list and details with current status | M |
| FR-C-54 | Self-service password reset by email | C (Q20) |

#### 3.7 Admin – access & dashboard
| ID | Requirement | P |
|----|-------------|---|
| FR-A-01 | Separate admin login at `/admin/login`; only STAFF/SUPER_ADMIN can sign in there | M |
| FR-A-02 | All `/admin` pages and `/api/admin/**` endpoints require an admin role; role-specific pages hidden and blocked server-side | M |
| FR-A-03 | Dashboard cards: total products, total books, total papers, total orders, pending orders, completed (delivered) orders, total registered customers, low-stock products | M |
| FR-A-04 | Dashboard charts: orders per day (last 30 days), orders by status, top 5 products by quantity sold | M |
| FR-A-05 | Dashboard lists: 10 most recent orders, low-stock products, pending orders older than 3 days | M |

#### 3.8 Admin – catalogue management
| ID | Requirement | P |
|----|-------------|---|
| FR-A-10 | Languages: add, edit (name, native name, description, image, order), delete (blocked when in use), activate/deactivate | M |
| FR-A-11 | Grades: add, edit, delete (blocked when in use), activate/deactivate; Grades 01–13 seeded | M |
| FR-A-12 | Subjects: add, edit, delete (blocked when in use), activate/deactivate, mark as popular | M |
| FR-A-13 | Subject assignment: assign subjects to language + grade; **bulk assign** (one language, many grades × many subjects); optional local-script name per assignment; activate/deactivate; remove (blocked when products/units exist) | M |
| FR-A-14 | Terms: rename, reorder, activate/deactivate the three seeded terms | M |
| FR-A-15 | Units: add, edit, delete (blocked when in use), activate/deactivate; choose Language → Grade → Subject → Term via cascading dropdowns; unit number unique within offering + term | M |
| FR-A-16 | Product types: view; Super Admin can add/edit/deactivate | S (Q7) |

#### 3.9 Admin – products & inventory
| ID | Requirement | P |
|----|-------------|---|
| FR-A-20 | Product list with search, filters (medium, grade, subject, term, type, status, stock status) and pagination | M |
| FR-A-21 | Add/Edit product form: type, language → grade → subject → term (optional) → unit (optional) cascading dropdowns, name, author, publisher, short description, description, price, initial stock (add only), low-stock threshold, active, featured | M |
| FR-A-22 | Upload cover image and additional images (JPG/PNG/WebP, ≤ 5 MB each, max 8 per product); set cover, reorder, delete | M |
| FR-A-23 | Delete product = soft delete (hidden everywhere, history kept) after confirmation | M |
| FR-A-24 | Activate/deactivate and feature/unfeature from the list | M |
| FR-A-25 | Inventory page: search and filter by stock status (in stock, low, out); shows stock and threshold | M |
| FR-A-26 | Stock adjustments: restock (+n) or set/adjust with a mandatory reason; each change is logged with user and time | M |
| FR-A-27 | Per-product stock history | M |
| FR-A-28 | Low-stock = stock ≤ threshold and > 0; out-of-stock = 0 | M |

#### 3.10 Admin – orders & customers
| ID | Requirement | P |
|----|-------------|---|
| FR-A-30 | Order list: search (order no., name, phone), filter by status and date range, sort, paginate | M |
| FR-A-31 | Order details: customer info, items, totals, customer note, admin note, status timeline | M |
| FR-A-32 | Change status following allowed transitions (see [05 §7](#7-order-status-rules)), with optional note; history recorded | M |
| FR-A-33 | Confirming an order deducts stock (fails with a clear message if stock is insufficient); cancelling a confirmed order restores stock | M |
| FR-A-34 | "Chat on WhatsApp" button on order details opens a chat with the customer's number | S |
| FR-A-35 | Customer list (registered), details, order history, activate/deactivate | M |

#### 3.11 Admin – users & settings
| ID | Requirement | P |
|----|-------------|---|
| FR-A-40 | Super Admin: list, add, edit, activate/deactivate admin users, set role, reset password | M |
| FR-A-41 | Cannot deactivate yourself or the last active Super Admin | M |
| FR-A-42 | Settings: business name, WhatsApp number, contact phone, email, address, map embed URL, social links (Facebook, Instagram, TikTok, YouTube), About content, homepage hero (title, subtitle, image, button text), SEO description, default low-stock threshold | M |
| FR-A-43 | Settings changes take effect on the customer site without redeploying | M |

### 4. Non-functional requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-01 | Performance | Catalogue API responses < 500 ms at p95 with 2,000 products; images served resized/compressed; list endpoints paginated (default 20, max 100) |
| NFR-02 | Performance | Homepage Largest Contentful Paint < 2.5 s on 4G mobile |
| NFR-03 | Security | BCrypt password hashing; HttpOnly, Secure (prod), SameSite=Lax session cookie; CSRF tokens on state-changing requests; session fixation protection; admin session idle timeout 30 min |
| NFR-04 | Security | Server-side validation on every input; prices, totals and stock computed only on the server |
| NFR-05 | Security | Login lockout after 5 failed attempts per account for 15 min; rate limits on login, signup and order creation |
| NFR-06 | Security | Uploaded files: type checked by content, size limited, renamed to random names, stored outside the source tree |
| NFR-07 | Reliability | All multi-row writes (orders, stock) in DB transactions; optimistic locking on products and orders |
| NFR-08 | Usability | Responsive at 360 px, 768 px, 1024 px, 1280 px+; WCAG 2.1 AA contrast; keyboard-accessible; loading, empty and error states on every data view |
| NFR-09 | Usability (admin) | Plain-language labels, confirmation dialogs for destructive actions, inline help text, success/error toasts |
| NFR-10 | Localisation | Correct rendering of Tamil and Sinhala text (Noto Sans Tamil / Noto Sans Sinhala) |
| NFR-11 | Maintainability | Layered backend (controller → service → repository); DTOs, never entities, in API responses; DB changes via versioned migrations |
| NFR-12 | Observability | Structured server logs; admin actions on orders and stock are audited in DB |
| NFR-13 | Backup | Daily automated MySQL backup (`mysqldump`) kept 14 days (production) |
| NFR-14 | SEO | Unique page titles/meta descriptions, readable URLs, sitemap.xml and robots.txt (basic; SPA limits noted in [11](#11--risks--technical-challenges)) |

### 5. Business rules

| ID | Rule |
|----|------|
| BR-01 | A product must be linked to exactly one subject offering (medium + grade + subject) |
| BR-02 | A product may have a unit only if it has a term, and the unit must belong to the same offering and term |
| BR-03 | Price ≥ 0, stored with 2 decimals (LKR) |
| BR-04 | Stock is an integer ≥ 0 and changes only through inventory transactions |
| BR-05 | An order line's price is copied from the product at order time and never changes |
| BR-06 | Order status changes follow the allowed transition map; DELIVERED and CANCELLED are final |
| BR-07 | Stock is deducted when an order moves to CONFIRMED, restored if a stock-deducted order is CANCELLED |
| BR-08 | Taxonomy records in use cannot be deleted, only deactivated |
| BR-09 | Deactivating a parent (e.g. a language) hides all its children from customers without changing them |
| BR-10 | A WhatsApp redirect does not confirm an order; only the admin's status change does |

---

## 03 – Sitemaps & User Journeys

### 1. Customer website sitemap

```
/                                   Home
├── /browse                         Step 1 – Choose medium (Tamil / Sinhala / English)
│   └── /browse/:language           Step 2 – Choose grade
│       └── /browse/:language/:grade                     Step 3 – Choose subject
│           └── /browse/:language/:grade/:subject        Step 4 – Choose term (+ "All Terms / General")
│               └── /browse/:language/:grade/:subject/:term   Step 5 – Units, books & papers
│                       ?type=model-paper&unit=3&sort=price-asc&inStock=true
├── /search?q=…                     Search results (filters: medium, grade, subject, type, price, stock)
├── /products/:slug                 Product details
├── /cart                           Shopping cart
├── /checkout                       Order details form + order summary
├── /order/:orderNumber/confirmed   Order placed → WhatsApp hand-off
├── /login                          Customer login
├── /signup                         Customer signup
├── /account                        (logged in) Profile & default address
│   └── /account/orders             My orders
│       └── /account/orders/:orderNumber   Order details
├── /about                          About Us
├── /contact                        Contact Us
└── *                               404 Not found
```

Example: `/browse/tamil/grade-10/mathematics/term-1` and `/browse/tamil/grade-10/mathematics/general` (term-less items).

### 2. Admin dashboard sitemap

```
/admin/login                        Admin login (public)
/admin                              Dashboard
├── Catalogue
│   ├── /admin/languages            Languages
│   ├── /admin/grades               Grades
│   ├── /admin/subjects             Subjects  (tab: "Subject list" | "Assign to medium & grade")
│   ├── /admin/terms                Terms
│   ├── /admin/units                Units
│   └── /admin/product-types        Product types (Super Admin)
├── Products
│   ├── /admin/products             Product list
│   ├── /admin/products/new         Add product
│   └── /admin/products/:id/edit    Edit product (+ images)
├── /admin/inventory                Inventory (stock levels, adjustments, history drawer)
├── Orders
│   ├── /admin/orders               Order list
│   └── /admin/orders/:id           Order details & status timeline
├── Customers
│   ├── /admin/customers            Customer list
│   └── /admin/customers/:id        Customer details & order history
├── /admin/admins                   Admin users (Super Admin only)
├── /admin/settings                 Website settings (Super Admin only)
│     tabs: Business & Contact | WhatsApp & Orders | Social Links | Homepage | About Us | SEO
└── /admin/profile                  My admin profile / change password
```

Sidebar groups (top → bottom): Dashboard · Orders · Products · Inventory · Catalogue ▸ · Customers · Admin Users · Settings. Orders are placed near the top because they are the owner's daily task.

### 3. User journeys

#### J1 – Guest finds a product and orders via WhatsApp (primary journey)

```
Home ──► "Browse Books" (or a language card on Home)
  └─► Choose medium: Tamil Medium
       └─► Choose grade: Grade 10
            └─► Choose subject: Mathematics
                 └─► Choose term: 1st Term
                      └─► Materials page
                           ├─ Unit 01 ─ [Product cards]
                           ├─ Unit 02 ─ [Product cards]
                           └─ Other materials ─ [Product cards]
                              filter: "Model Papers"  sort: "Price low → high"
                                └─► Product details ─► qty 2 ─► Add to Cart  (toast + cart badge updates)
                                     └─► Continue shopping … add more
                                          └─► Cart ─► review, change qty ─► "Proceed to Order"
                                               └─► (server validates cart; shows changes if any)
                                                    └─► Checkout form: name, mobile, address, district…
                                                         └─► "Place Order & Continue on WhatsApp"
                                                              ├─ Server creates order ANF-2026-000124 (PENDING)
                                                              └─► Confirmation page
                                                                   ├─ order summary + reference
                                                                   └─► WhatsApp opens with pre-filled message
                                                                        └─► Customer presses Send
                                                                             └─► Shop replies, agrees payment & delivery
```

What the customer sees at each step: breadcrumb `Tamil Medium › Grade 10 › Mathematics › 1st Term`, a back link, and the step indicator `① Medium ② Grade ③ Subject ④ Term ⑤ Materials`.

#### J2 – Returning customer uses search
Header search "grade 10 maths past paper" → Search results → filter Medium = Tamil → Product → Add to Cart → Cart → Checkout.

#### J3 – Registered customer
Login → (guest cart merged) → checkout form pre-filled from default address → Place order → WhatsApp → later: Account › My Orders shows status "Confirmed" → "Ready for Delivery" → "Delivered".

#### J4 – Cart problems at checkout
Customer had an item in the cart for a week; price changed and stock dropped. On "Proceed to Order" the server returns warnings → cart shows "Price updated from Rs. 400 to Rs. 450" and "Only 3 left – quantity reduced to 3" → customer accepts → checkout.

#### J5 – Admin processes a WhatsApp order (primary admin journey)

```
WhatsApp message arrives with "Order Ref: ANF-2026-000124"
  └─► Admin › Orders › search "000124" ─► Order details (status: Pending)
       └─► Status → Contacted  (note: "Asked for bank transfer, delivery Rs. 400")
            └─► Payment received on WhatsApp ─► Status → Confirmed
                 │   (system deducts stock; fails clearly if stock is now short)
                 └─► Processing ─► Ready for Delivery ─► Delivered
                      (each change timestamped with admin name in the timeline)
   Alternative: customer drops out ─► Status → Cancelled (stock restored if it was deducted)
```

#### J6 – Admin adds a new product
Products › Add Product → Type: Model Paper → Medium: Tamil → Grade: Grade 10 → Subject: Mathematics (only assigned subjects appear) → Term: 1st Term → Unit: Unit 01 (optional; only units for that subject/term appear) → name, author, publisher, descriptions, price, initial stock → Save → upload cover + extra images → set Active → product visible on the site.

#### J7 – Admin sets up a new grade's catalogue (first-time setup)
Subjects › "Assign to medium & grade" → Medium: Sinhala → tick Grades 06–09 → tick Mathematics, Science, English, Sinhala, History → **Assign** (creates 20 offerings in one action) → Units › add units per subject and term → Products › add products.

#### J8 – Admin restocks
Inventory → filter "Low stock" → row "Grade 10 Science Term 1 Papers (Tamil) – stock 2 / threshold 5" → Adjust stock → Restock +50, reason "New print batch" → stock 52 → history entry recorded.

#### J9 – Owner updates WhatsApp number
Settings › WhatsApp & Orders → enter 94771234567 → Save → "Send test message" opens wa.me in a new tab to verify → all new orders use the new number.

---

## 04 – System Architecture

### 1. High-level architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           USERS (browser / mobile)                        │
│        Customers (guest / registered)              Admins (Staff / Owner) │
└───────────────┬───────────────────────────────────────────┬──────────────┘
                │ HTTPS                                      │ HTTPS
                ▼                                            ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  REACT 19 SPA  (Vite build · Tailwind CSS · React Router · Axios)         │
│  ┌───────────────────────────┐   ┌─────────────────────────────────────┐  │
│  │ CustomerLayout routes     │   │ AdminLayout routes  (/admin/*)      │  │
│  │ Home, Browse, Product,    │   │ guarded by <AdminRoute> (role check │  │
│  │ Cart (localStorage/API),  │   │ for UX only – real check is server) │  │
│  │ Checkout, Account …       │   │                                     │  │
│  └───────────────────────────┘   └─────────────────────────────────────┘  │
│  Axios client: withCredentials=true, sends X-XSRF-TOKEN header           │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ REST/JSON  /api/**   (+ /uploads/** for images)
                │ Cookie: JSESSIONID (HttpOnly) · XSRF-TOKEN
                ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  SPRING BOOT (Java 21, Maven)                                             │
│  Spring Security filter chain                                             │
│   CORS → CSRF (cookie token) → Session auth → URL rules by role           │
│   /api/admin/**  → STAFF | SUPER_ADMIN (some → SUPER_ADMIN only)          │
│   /api/account/**, /api/cart/** → CUSTOMER                                │
│   everything else under /api → public (GET) / public POST /api/orders     │
│ ┌───────────────┐  ┌────────────────────┐  ┌───────────────────────────┐  │
│ │ Controllers   │→ │ Services           │→ │ Repositories (Spring Data │  │
│ │ (DTO in/out,  │  │ (business rules,   │  │ JPA / Hibernate)          │  │
│ │ @Valid)       │  │ @Transactional)    │  │                           │  │
│ └───────────────┘  └────────────────────┘  └─────────────┬─────────────┘  │
│  GlobalExceptionHandler · FileStorageService · WhatsAppMessageBuilder      │
│  Flyway migrations run on start-up                       │                │
└──────────────────────────────────────────┬───────────────┼────────────────┘
                                           │ files         │ JDBC (HikariCP)
                                           ▼               ▼
                              ┌─────────────────────┐ ┌──────────────────────┐
                              │ Image storage       │ │ MySQL 9.7 LTS        │
                              │ dev: ./uploads      │ │ anftech_bookstore DB │
                              │ prod: server disk   │ │ (+ spring_session    │
                              │ or S3-compatible    │ │  tables in prod)     │
                              └─────────────────────┘ └──────────────────────┘

External hand-off (no integration):  Browser ──► https://wa.me/<number>?text=<order message>
```

### 2. Why this shape

| Decision | Reason |
|----------|--------|
| One React app with two layouts (customer + admin) | Shared components, theme and API client; one build and deployment. Admin code is split into lazy-loaded chunks so customers don't download it. Security doesn't depend on the split; the server enforces roles |
| Same-origin in every environment | Dev: Vite proxy forwards `/api` and `/uploads` to `localhost:8080`. Prod: Nginx serves the SPA and proxies `/api`. Session cookies then "just work" with no third-party-cookie problems; CORS is configured only as a fallback |
| HttpSession + CSRF cookie token | Required by the brief. `CookieCsrfTokenRepository` sets an `XSRF-TOKEN` cookie that Axios automatically echoes as `X-XSRF-TOKEN` |
| Layered backend (controller/service/repository) | Matches the brief's folder requirements and is easy to follow while learning step by step |
| Flyway migrations | Reproducible schema across laptops and production; the SQL in `database/` becomes `V1__…sql` |
| Files on disk behind a `FileStorageService` interface | Cheapest option; can be swapped for S3-compatible storage without touching business code |

### 3. Key request flows

#### 3.1 Login (customer or admin)

```
Browser                         Spring Boot                          MySQL
  │ GET /api/auth/csrf ───────────►│ sets XSRF-TOKEN cookie             │
  │ POST /api/auth/login ─────────►│ AuthenticationManager              │
  │  {email,password} +X-XSRF      │  └─ UserDetailsService ───────────►│ SELECT user+role
  │                                │  BCrypt verify, check active/locked│
  │                                │  change session id (fixation)      │
  │                                │  save SecurityContext in HttpSession│
  │◄─ 200 {user} + Set-Cookie JSESSIONID (HttpOnly, SameSite=Lax)       │
  │ GET /api/auth/me (on app load) ►│ reads session → 200 user / 401     │
```
The admin login endpoint (`/api/admin/auth/login`) is the same, but rejects accounts without an admin role (and doesn't reveal why).

#### 3.2 Place order → WhatsApp

```
Browser                               OrderService (@Transactional)                 DB
  │ POST /api/orders                     │                                           │
  │ {customer, items:[{productId,qty}]}  │ validate DTO (@Valid)                     │
  │──────────────────────────────────────►│ load products (active, not deleted) ─────►│
  │                                      │ for each line: price := product.price     │
  │                                      │   qty ≤ stock? qty ≤ 99?                   │
  │                                      │ orderNumber := ANF-YYYY-nextSeq() ────────►│
  │                                      │ INSERT orders, order_items,               │
  │                                      │        order_status_history(PENDING) ─────►│
  │                                      │ build WhatsApp text from settings ────────►│
  │◄── 201 {orderNumber, items, total, whatsappUrl}                                  │
  │ clear cart; navigate to /order/:no/confirmed                                     │
  │ show "Open WhatsApp" button + auto-redirect after ~2 s                           │
  │──► https://wa.me/9477XXXXXXX?text=…   (customer taps Send)                       │
```
Why the server builds the message: the WhatsApp number and template live in settings, the prices are authoritative, and the same text can be shown on the confirmation page and reused by the admin.

Why a button plus a short redirect instead of `window.open()`: browsers block pop-ups opened after an async call, and mobile browsers hand `wa.me` links to the WhatsApp app reliably only when the user taps them or the page navigates in the same tab.

#### 3.3 Admin confirms an order (stock deduction)

```
PATCH /api/admin/orders/{id}/status {status:"CONFIRMED", note}
 └─ OrderService.changeStatus (@Transactional)
     ├─ check transition allowed (PENDING|CONTACTED → CONFIRMED)
     ├─ lock products rows: SELECT … FOR UPDATE  (ordered by id to avoid deadlocks)
     ├─ every line: stock ≥ qty, else 409 INSUFFICIENT_STOCK (lists the short items)
     ├─ UPDATE products SET stock_quantity = stock_quantity - qty
     ├─ INSERT inventory_transactions (ORDER_DEDUCTION, order_id)
     ├─ orders.stock_deducted = true, confirmed_at = now()
     └─ INSERT order_status_history (from, to, note, changed_by)
```

### 4. Cross-cutting concerns

| Concern | Approach |
|---------|----------|
| Validation | Bean Validation on request DTOs + service-level business rules; frontend mirrors rules for instant feedback |
| Errors | One `@RestControllerAdvice` → consistent JSON error body ([06 §1.4](#14-error-format)) |
| Transactions | `@Transactional` on service methods that write; read-only transactions for queries |
| Concurrency | `@Version` optimistic locking on `products` and `orders`; pessimistic row locks during stock deduction |
| Images | Validated by magic bytes, max 5 MB, saved with random UUID names under `uploads/products/{productId}/`, served at `/uploads/**` with long cache headers. Optional: generate a 600 px thumbnail on upload |
| Caching | Public settings and taxonomy cached in memory (Spring Cache, simple in-memory provider) and evicted on admin update |
| Logging | SLF4J/Logback; no passwords or full addresses in logs |
| Config | `application.yml` + profiles `dev` / `prod`; secrets (DB password, initial admin) from environment variables |
| Time | Store `DATETIME(6)` in **UTC** (JDBC `connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true` + `spring.jpa.properties.hibernate.jdbc.time_zone=UTC`; Java `Instant`); format in Asia/Colombo on the frontend |

### 5. Environments

| Env | Frontend | Backend | Database |
|-----|----------|---------|----------|
| Local dev | `npm run dev` on :5173 (proxy to :8080) | `mvn spring-boot:run` (profile `dev`) on :8080 | Local MySQL 9.7 LTS on :3306 (or Docker) – DB `anftech_bookstore` |
| Production (proposed) | Static build served by Nginx | Executable JAR as a systemd service behind Nginx | MySQL on the same VPS (or a managed MySQL service) |

Deployment options are compared in [10-testing-and-deployment.md](#10--testing-strategy--deployment).

---

## 05 – Database Design (MySQL)

Full DDL: [`database/schema.sql`](#appendix-a--databaseschemasql) · Seed & sample data: [`database/sample-data.sql`](#appendix-b--databasesample-datasql)

### 0. MySQL-specific design notes

The database was changed from PostgreSQL to **MySQL** on 26 Nov 2026 (client decision). The tables, relationships and business rules are unchanged; only these implementation details differ.

| Topic | MySQL approach |
|-------|----------------|
| Version & engine | **MySQL 9.7 LTS** (8.4 LTS also works). InnoDB for every table (transactions, row locks, foreign keys) |
| Character set | `utf8mb4` with `utf8mb4_0900_ai_ci` (MySQL 8+ default): stores Tamil, Sinhala and emoji. Comparisons are case-insensitive, so `UNIQUE(email)` is already case-insensitive |
| Primary keys | `BIGINT AUTO_INCREMENT` (Java `Long`, `GenerationType.IDENTITY`) |
| Timestamps | MySQL has no time-zone-aware type, so `DATETIME(6)` is stored in **UTC**. JDBC URL `…?connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true` plus `spring.jpa.properties.hibernate.jdbc.time_zone=UTC`. `updated_at` also has `ON UPDATE CURRENT_TIMESTAMP(6)` |
| Money | `DECIMAL(10,2)` / `DECIMAL(12,2)` ↔ Java `BigDecimal` |
| Status / type columns | `VARCHAR` + `CHECK` (enforced since MySQL 8.0.16) ↔ Java enums (`EnumType.STRING`) |
| Order numbers | No sequences in MySQL, so a `number_sequences` table is used: `UPDATE number_sequences SET seq_value = LAST_INSERT_ID(seq_value + 1) WHERE name = 'ORDER_NUMBER'` then `SELECT LAST_INSERT_ID()`, inside the order transaction. Atomic, and no gaps, because a failed order rolls the counter back too |
| One cover image per product / one default address per customer | MySQL has no partial (filtered) unique indexes, so these two rules are enforced in the service layer inside one transaction (clear the old flag, set the new one) |
| Partial indexes | Replaced by ordinary composite indexes that include `is_active` / `deleted_at` |
| Search | `FULLTEXT` index on `name, author, publisher` **WITH PARSER ngram** (works for Tamil, Sinhala and English), queried with `MATCH … AGAINST (… IN BOOLEAN MODE)`; `LIKE '%…%'` fallback for one-character terms |
| Generated column | `order_items.line_total DECIMAL(12,2) AS (unit_price * quantity) STORED`. Mapped read-only in JPA (`insertable = false, updatable = false`) |
| Composite FK | `products (unit_id, subject_offering_id, term_id) → units (id, subject_offering_id, term_id)`; InnoDB skips the check when `unit_id` is NULL, exactly as intended |
| FK indexes | InnoDB creates an index for every foreign key automatically |
| Spring Boot | Driver `com.mysql:mysql-connector-j`; Flyway `flyway-core` + `flyway-mysql`; Hibernate selects `MySQLDialect` automatically; `spring.jpa.hibernate.ddl-auto=validate` |
| Tools | MySQL Workbench (or DBeaver); backups with `mysqldump --single-transaction` |

### 1. Changes from the suggested entity list

| Suggested | Decision | Reason |
|-----------|----------|--------|
| users, roles | **Kept** (`users.role_id → roles`) | One role per user is enough for Customer / Staff / Super Admin |
| admin_users | **Dropped** | Admins are `users` with an admin role. One authentication path, one password policy, simpler Spring Security config |
| languages, grades, subjects, terms, units | **Kept** | — |
| — | **Added `subject_offerings`** | Implements "assign subjects to languages and grades" as one row per (language, grade, subject). Units and products reference it, so an invalid combination can't be stored |
| products | **Kept**, linked to `subject_offerings` + optional `terms` + optional `units` | Avoids storing language/grade/subject three times; the database guarantees consistency |
| — | **Added `product_types`** | Book, Workbook, Model/Past/Revision Paper, Other; each has a category (BOOK/PAPER/OTHER) for the dashboard counts |
| product_images | **Kept** | Cover + additional images, one cover per product (enforced in the service layer) |
| carts, cart_items | **Kept, for registered users only** | Guests use `localStorage`; avoids creating sessions/rows for every anonymous visitor |
| orders, order_items | **Kept** | Order lines snapshot name and price |
| — | **Added `order_status_history`** | Audit trail and the order timeline in admin |
| inventory_transactions | **Kept (justified)** | Every stock change is explainable: who, when, why, which order |
| website_settings | **Kept, as key/value** | New settings (e.g. a new social network) need no schema change |
| — | **Added `customer_addresses`** | Saved default address for registered customers (Q21) |

### 2. ER diagram

```mermaid
erDiagram
    roles ||--o{ users : "has"
    users ||--o{ customer_addresses : "saves"
    users ||--o| carts : "owns"
    carts ||--o{ cart_items : "contains"
    products ||--o{ cart_items : "in"

    languages ||--o{ subject_offerings : "offers"
    grades    ||--o{ subject_offerings : "offers"
    subjects  ||--o{ subject_offerings : "offered as"
    subject_offerings ||--o{ units : "has"
    terms ||--o{ units : "groups"
    subject_offerings ||--o{ products : "classifies"
    terms ||--o{ products : "optional"
    units ||--o{ products : "optional"
    product_types ||--o{ products : "types"
    products ||--o{ product_images : "has"

    users ||--o{ orders : "places (optional)"
    orders ||--|{ order_items : "contains"
    products ||--o{ order_items : "ordered as"
    orders ||--o{ order_status_history : "logs"
    users ||--o{ order_status_history : "changed by"

    products ||--o{ inventory_transactions : "stock moves"
    orders ||--o{ inventory_transactions : "caused by"
    users ||--o{ inventory_transactions : "recorded by"
    users ||--o{ website_settings : "updated by"
```

Simplified hierarchy view:

```
languages ─┐
grades ────┼──► subject_offerings ──► units ◄── terms
subjects ──┘          │                 │         │
                      ▼                 ▼         ▼
                 products  (offering 1, term 0..1, unit 0..1) ◄── product_types
                   │   │
       product_images  └──► order_items ◄── orders ──► order_status_history
                            cart_items ◄── carts ◄── users ──► roles
                 inventory_transactions (product, order?, user?)
```

### 3. Table structures

`PK` primary key · `FK` foreign key · `UQ` unique · `NN` not null. All tables also have `created_at`/`updated_at DATETIME(6)` (UTC) unless noted.

#### roles
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| code | VARCHAR(30) | NN, UQ (CUSTOMER, STAFF, SUPER_ADMIN) |
| name | VARCHAR(60) | NN |
| description | VARCHAR(255) | |

#### users
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| role_id | BIGINT | NN, FK → roles |
| full_name | VARCHAR(120) | NN |
| email | VARCHAR(160) | NN, UQ (case-insensitive via collation) |
| phone | VARCHAR(20) | +947XXXXXXXX |
| password_hash | VARCHAR(100) | NN (BCrypt) |
| is_active | BOOLEAN | NN, default true |
| failed_login_attempts | INT | NN, default 0 |
| locked_until | DATETIME(6) | lockout |
| last_login_at | DATETIME(6) | |

#### customer_addresses
id PK · user_id FK → users (CASCADE) · recipient_name, phone, address_line1, address_line2, city, district · is_default (max one per user, enforced in the service layer).

#### languages / grades / subjects / terms
| Column | Type | Notes |
|--------|------|-------|
| id | BIGINT AUTO_INCREMENT | PK |
| name | VARCHAR | NN, UQ |
| slug | VARCHAR | NN, UQ, used in URLs |
| native_name | VARCHAR(60) | languages only |
| description, image_path | VARCHAR | languages, grades (desc), subjects |
| is_popular | BOOLEAN | subjects only (homepage) |
| display_order | INT | sort order set by admin |
| is_active | BOOLEAN | hide without deleting |

#### subject_offerings
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| language_id | BIGINT | NN, FK → languages (RESTRICT) |
| grade_id | BIGINT | NN, FK → grades (RESTRICT) |
| subject_id | BIGINT | NN, FK → subjects (RESTRICT) |
| local_name | VARCHAR(100) | e.g. கணிதம் |
| display_order, is_active | | |
| | | UQ (language_id, grade_id, subject_id) |

#### units
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| subject_offering_id | BIGINT | NN, FK → subject_offerings |
| term_id | BIGINT | NN, FK → terms |
| unit_number | SMALLINT | NN, > 0 |
| title | VARCHAR(150) | NN |
| description | VARCHAR(500) | |
| display_order, is_active | | |
| | | UQ (subject_offering_id, term_id, unit_number); UQ (id, subject_offering_id, term_id) for the composite FK |

#### product_types
id PK · code UQ · name UQ · slug UQ · category CHECK IN (BOOK, PAPER, OTHER) · display_order · is_active.

#### products
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| product_type_id | BIGINT | NN, FK → product_types |
| subject_offering_id | BIGINT | NN, FK → subject_offerings |
| term_id | BIGINT | FK → terms, nullable (= All Terms / General) |
| unit_id | BIGINT | nullable; composite FK (unit_id, subject_offering_id, term_id) → units |
| name | VARCHAR(200) | NN |
| slug | VARCHAR(220) | NN, UQ |
| author, publisher | VARCHAR(150) | |
| short_description | VARCHAR(300) | product card |
| description | TEXT | details page |
| price | DECIMAL(10,2) | NN, ≥ 0 |
| stock_quantity | INT | NN, ≥ 0 |
| low_stock_threshold | INT | NN, default 5 |
| is_active, is_featured | BOOLEAN | |
| version | BIGINT | optimistic lock |
| created_by | BIGINT | FK → users (SET NULL) |
| deleted_at | DATETIME(6) | soft delete |
| | | CHECK (unit_id IS NULL OR term_id IS NOT NULL) |

#### product_images
id PK · product_id FK (CASCADE) · file_path NN · alt_text · is_cover (one per product, enforced in the service layer) · display_order · created_at.

#### carts / cart_items
carts: id PK · user_id NN UQ FK → users (CASCADE).
cart_items: id PK · cart_id FK (CASCADE) · product_id FK · quantity 1–99 · UQ (cart_id, product_id). **No price column**: carts always show the current price.

#### orders
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PK |
| order_number | VARCHAR(30) | NN, UQ (`ANF-2026-000124`, from the `number_sequences` table) |
| user_id | BIGINT | FK → users, NULL for guests (SET NULL) |
| customer_name, customer_phone, customer_whatsapp, customer_email | VARCHAR | name & phone NN |
| address_line1, address_line2, city, district | VARCHAR | line1, city, district NN |
| customer_note | VARCHAR(500) | |
| status | VARCHAR(30) | NN, CHECK in 7 statuses, default PENDING |
| total_amount | DECIMAL(12,2) | NN, ≥ 0 |
| stock_deducted | BOOLEAN | NN, default false |
| admin_note | TEXT | |
| version | BIGINT | optimistic lock |
| confirmed_at, delivered_at, cancelled_at | DATETIME(6) | milestones |

#### order_items
id PK · order_id FK (CASCADE) · product_id FK (RESTRICT) · product_name (snapshot) · unit_price (snapshot) · quantity 1–99 · `line_total` **generated column** = unit_price × quantity · UQ (order_id, product_id).

#### order_status_history
id PK · order_id FK (CASCADE) · from_status (NULL for first row) · to_status NN · note · changed_by FK → users (NULL = customer/system) · changed_at.

#### inventory_transactions
id PK · product_id FK (RESTRICT) · transaction_type CHECK (INITIAL_STOCK, RESTOCK, ADJUSTMENT, ORDER_DEDUCTION, ORDER_RESTORE) · quantity_change ≠ 0 · quantity_after ≥ 0 · order_id FK (SET NULL) · note · created_by FK → users · created_at.

#### website_settings
setting_key PK (e.g. `contact.whatsapp_number`) · setting_value TEXT · value_type CHECK · group_name · is_public · updated_at · updated_by FK → users.

### 4. Primary & foreign key relationships

| Child (FK) | Parent | Cardinality | On delete | Why |
|------------|--------|-------------|-----------|-----|
| users.role_id | roles | N:1 | RESTRICT | Roles are fixed |
| customer_addresses.user_id | users | N:1 | CASCADE | Address belongs to the user |
| subject_offerings.language_id / grade_id / subject_id | languages / grades / subjects | N:1 each | RESTRICT | Can't delete a language that's in use; deactivate instead |
| units.subject_offering_id | subject_offerings | N:1 | RESTRICT | |
| units.term_id | terms | N:1 | RESTRICT | |
| products.subject_offering_id | subject_offerings | N:1 | RESTRICT | |
| products.term_id | terms | N:0..1 | RESTRICT | |
| products.(unit_id, subject_offering_id, term_id) | units.(id, subject_offering_id, term_id) | N:0..1 | RESTRICT | **Guarantees unit matches the product's offering and term** |
| products.product_type_id | product_types | N:1 | RESTRICT | |
| product_images.product_id | products | N:1 | CASCADE | |
| carts.user_id | users | 1:0..1 | CASCADE | |
| cart_items.cart_id / product_id | carts / products | N:1 | CASCADE | |
| orders.user_id | users | N:0..1 | SET NULL | Order history survives account deletion |
| order_items.order_id | orders | N:1 | CASCADE | |
| order_items.product_id | products | N:1 | RESTRICT | Products are soft-deleted, never hard-deleted once ordered |
| order_status_history.order_id / changed_by | orders / users | N:1 | CASCADE / SET NULL | |
| inventory_transactions.product_id / order_id / created_by | products / orders / users | N:1 | RESTRICT / SET NULL / SET NULL | |

### 5. Normalization

- **1NF:** every column is atomic (no comma-separated lists; images and order lines are separate rows). Each table has a primary key.
- **2NF:** no table with a composite primary key has partial dependencies. All tables use a surrogate key; natural composite keys (e.g. language + grade + subject) are enforced with UNIQUE constraints.
- **3NF:** no non-key column depends on another non-key column. Examples:
  - Product → language/grade/subject is not stored on `products`; it's reached via `subject_offering_id`.
  - Product category (Book/Paper) lives on `product_types`, not `products`.
  - Role name lives on `roles`, not `users`.
- **Deliberate, controlled exceptions** (historical facts, not redundancy):
  - `order_items.product_name`, `unit_price`: snapshots, so price edits don't rewrite past orders.
  - `orders` customer and address columns: what the customer typed for *that* order, which may differ from their profile.
  - `orders.total_amount`: derivable from lines, stored for fast lists/dashboards. Written once in the same transaction as the lines and never edited independently.
  - `order_items.line_total`: a MySQL stored generated column, so it can never disagree with price × qty.
  - `products.stock_quantity`: the current balance, while `inventory_transactions` holds the movements. Both are updated in one transaction, and `quantity_after` lets us reconcile.

### 6. Indexes (beyond PKs and UNIQUE constraints)

| Index | Supports |
|-------|----------|
| `ix_products_browse (subject_offering_id, term_id, unit_id, is_active, deleted_at)` | Materials page |
| `ix_products_new (is_active, deleted_at, created_at)`, `ix_products_featured (is_featured, is_active, deleted_at, created_at)` | Homepage sections |
| `ix_products_stock (deleted_at, stock_quantity)` | Low-stock/out-of-stock lists |
| `FULLTEXT ft_products_search (name, author, publisher) WITH PARSER ngram` | Product search and suggestions (`MATCH … AGAINST`) |
| `ix_orders_status_created`, `ix_orders_created` | Admin order list filters, dashboard |
| `ix_orders_phone`, `ix_orders_user` | Search by phone, My Orders |
| `ix_order_items_product` | Best-sellers, "is product ordered?" check |
| `ix_inventory_tx_product` | Stock history |
| Automatic InnoDB indexes on every foreign-key column | Joins and RESTRICT checks |

### 7. Order status rules

```
PENDING ──► CONTACTED ──► CONFIRMED ──► PROCESSING ──► READY_FOR_DELIVERY ──► DELIVERED
   │            │             │              │                 │
   └────────────┴─────────────┴──────────────┴─────────────────┴──────► CANCELLED
```
- Forward skips are allowed (e.g. PENDING → CONFIRMED), backward moves are not.
- DELIVERED and CANCELLED are final.
- Entering CONFIRMED (or any later status reached by skipping it) deducts stock once (`stock_deducted = true`).
- CANCELLED with `stock_deducted = true` restores stock (`ORDER_RESTORE`).

### 8. Sample data

[`sample-data.sql`](#appendix-b--databasesample-datasql) has two parts:
- **Part A (all environments):** 3 roles, 3 languages (with native names), Grades 01–13, 3 terms, 6 product types, settings keys with placeholder values.
- **Part B (development only):** 6 subjects, 28 subject offerings (Grades 10–11, all mediums), 3 units (18 in total) per Grade 10 Maths/Science offering in 1st Term, 7 sample products (including a term-less past-paper pack and an out-of-stock item), initial inventory transactions, one sample PENDING order with history.

The first Super Admin is created at start-up from environment variables, so no password hash is committed.

### 9. Scalability notes

- Expected volumes (thousands of products, tens of thousands of orders) are small for MySQL; the indexes above are sufficient.
- Future additions fit without restructuring: a `streams` level (between grade and subject, or as an attribute of offerings), `payment_status` on orders, `delivery_fee` on orders, digital products (a `product_files` table), multilingual names (`*_translations` tables), product attributes (ISBN etc.) as columns.

---

## 06 – REST API Specification

### 1. Conventions

#### 1.1 Base, format, access levels
- Base path `/api`. JSON (`application/json; charset=UTF-8`), except image uploads (`multipart/form-data`).
- Field names camelCase. Money is a JSON number with 2 decimals (`450.00`, Java `BigDecimal`). Timestamps ISO-8601 with offset.
- Access levels used below:

| Code | Meaning |
|------|---------|
| **PUB** | Anyone (guest) |
| **CUS** | Logged-in user with role CUSTOMER |
| **ADM** | STAFF or SUPER_ADMIN |
| **SA** | SUPER_ADMIN only |

#### 1.2 Authentication & CSRF
- Session cookie `JSESSIONID` (HttpOnly, SameSite=Lax, Secure in prod). Axios uses `withCredentials: true`.
- CSRF: `GET /api/auth/csrf` sets cookie `XSRF-TOKEN`; Axios sends it back as header `X-XSRF-TOKEN` on POST/PUT/PATCH/DELETE. Missing/invalid → `403 CSRF_INVALID`.
- Unauthenticated → `401 UNAUTHENTICATED`; wrong role → `403 FORBIDDEN`.

#### 1.3 Pagination, sorting
Query: `page` (0-based, default 0), `size` (default 20, max 100), `sort` (e.g. `createdAt,desc`).
```json
{ "content": [ … ], "page": 0, "size": 20, "totalElements": 134, "totalPages": 7 }
```

#### 1.4 Error format
```json
{
  "timestamp": "2026-11-26T10:15:30+05:30",
  "status": 400,
  "code": "VALIDATION_FAILED",
  "message": "Please correct the highlighted fields.",
  "path": "/api/orders",
  "fieldErrors": [ { "field": "customer.phone", "message": "Enter a valid Sri Lankan mobile number." } ]
}
```
| HTTP | code | When |
|------|------|------|
| 400 | VALIDATION_FAILED | Bean Validation / malformed JSON |
| 401 | UNAUTHENTICATED, BAD_CREDENTIALS | Not logged in / wrong email or password |
| 403 | FORBIDDEN, CSRF_INVALID, ACCOUNT_DISABLED | Role, CSRF, deactivated account |
| 404 | NOT_FOUND | Missing or inactive (for public endpoints) |
| 409 | DUPLICATE, IN_USE, INSUFFICIENT_STOCK, STALE_DATA | Unique clash, delete blocked, stock short, optimistic-lock conflict |
| 413 | FILE_TOO_LARGE | Upload > 5 MB |
| 415 | UNSUPPORTED_FILE_TYPE | Not JPG/PNG/WebP |
| 422 | INVALID_STATUS_TRANSITION, BUSINESS_RULE | e.g. DELIVERED → PENDING; unit not in offering |
| 423 | ACCOUNT_LOCKED | Too many failed logins |
| 429 | TOO_MANY_REQUESTS | Rate limit |
| 500 | INTERNAL_ERROR | Unexpected (no stack trace returned) |

#### 1.5 Common validation rules
| Field | Rule |
|-------|------|
| name (taxonomy) | required, trimmed, 2–100 chars, unique (case-insensitive) |
| slug | auto-generated from name if blank; `^[a-z0-9]+(-[a-z0-9]+)*$`, unique |
| displayOrder | integer 0–9999 |
| email | valid format, ≤ 160 |
| phone | Sri Lankan: `^(?:\+94|0)?7\d{8}$` (mobile); stored as `+947XXXXXXXX` |
| password | 8–64 chars, ≥1 letter and ≥1 digit |
| price | 0.00–999,999.99, max 2 decimals |
| stock / threshold | integer 0–100,000 |
| quantity | integer 1–99 |
| district | one of Sri Lanka's 25 districts |
| text | descriptions ≤ 5,000 chars; HTML is stripped (plain text + line breaks only) |

---

### 2. Authentication

| Method & path | Access | Request | Response |
|---------------|--------|---------|----------|
| GET `/api/auth/csrf` | PUB | – | 204 + `XSRF-TOKEN` cookie |
| POST `/api/auth/register` | PUB | `{fullName, email, phone, password, confirmPassword}` | 201 `UserDto`, logged in |
| POST `/api/auth/login` | PUB | `{email, password}` | 200 `UserDto` |
| POST `/api/admin/auth/login` | PUB | `{email, password}` | 200 `UserDto` (admin roles only, else 401 BAD_CREDENTIALS) |
| POST `/api/auth/logout` | any logged-in user | – | 204, session invalidated |
| GET `/api/auth/me` | any logged-in user | – | 200 `UserDto` / 401 |

`UserDto`: `{ "id": 7, "fullName": "…", "email": "…", "phone": "+94771234567", "role": "CUSTOMER" }`

Rate limits: login 10/min per IP; register 5/hour per IP. Lockout after 5 failures for 15 min.

### 3. Public catalogue

| Method & path | Access | Query / notes | Response |
|---------------|--------|---------------|----------|
| GET `/api/languages` | PUB | active only, by displayOrder | `[{id, name, nativeName, slug, description, imageUrl}]` |
| GET `/api/grades` | PUB | `language=<slug>` (optional). With language: only grades having ≥1 active offering | `[{id, name, slug}]` |
| GET `/api/subjects` | PUB | `language=<slug>&grade=<slug>` (required) | `[{offeringId, subjectId, name, localName, slug, imageUrl, productCount}]` |
| GET `/api/terms` | PUB | `language, grade, subject` (optional). With them: adds `productCount` and a `general` entry when term-less products exist | `[{id, name, slug, productCount}]`, `generalCount` |
| GET `/api/units` | PUB | `language, grade, subject, term` (required) | `[{id, unitNumber, title, description}]` |
| GET `/api/product-types` | PUB | active | `[{id, name, slug, category}]` |
| GET `/api/browse/materials` | PUB | `language, grade, subject, term` (`term=general` for term-less) + `type, inStock, minPrice, maxPrice, sort` | grouped list, see 3.1 |
| GET `/api/products` | PUB | `q, language, grade, subject, term, unit, type, category, inStock, minPrice, maxPrice, featured, sort (newest|price_asc|price_desc|name), page, size` | `Page<ProductCardDto>` |
| GET `/api/products/{slug}` | PUB | active & not deleted, else 404 | `ProductDetailDto` |
| GET `/api/products/{slug}/related` | PUB | same offering & term, max 8 | `[ProductCardDto]` |
| GET `/api/products/suggest` | PUB | `q` (≥ 2 chars), max 6 results; for as-you-type search | `[{slug, name, coverImageUrl, price, languageName, gradeName}]` |
| GET `/api/home` | PUB | one call for the homepage | see 3.3 |
| GET `/api/settings/public` | PUB | public settings as a map | `{ "business.name": "ANF TECH", … }` |

#### 3.1 `GET /api/browse/materials?language=tamil&grade=grade-10&subject=mathematics&term=term-1&type=model-paper`
```json
{
  "breadcrumb": { "language": {"name":"Tamil Medium","slug":"tamil"}, "grade": {"name":"Grade 10","slug":"grade-10"},
                  "subject": {"name":"Mathematics","localName":"கணிதம்","slug":"mathematics"}, "term": {"name":"1st Term","slug":"term-1"} },
  "units": [
    { "id": 1, "unitNumber": 1, "title": "Unit 01", "products": [ /* ProductCardDto */ ] },
    { "id": 2, "unitNumber": 2, "title": "Unit 02", "products": [] }
  ],
  "otherMaterials": [ /* products with no unit */ ],
  "totalProducts": 3
}
```
Units with no matching products are returned with an empty list so the UI can show "Coming soon" (or hide them, a UI choice).

#### 3.2 DTOs
`ProductCardDto`
```json
{ "id": 12, "slug": "g10-maths-t1-u01-practice-papers-tamil", "name": "…", "author": "…",
  "price": 350.00, "shortDescription": "…", "coverImageUrl": "/uploads/products/12/ab12.webp",
  "type": {"name": "Model Paper", "category": "PAPER"},
  "availability": "IN_STOCK", "stockQuantity": 40 }
```
`availability` ∈ `IN_STOCK | LOW_STOCK | OUT_OF_STOCK`. Exact `stockQuantity` is shown only when it's low (the frontend uses it as the max quantity).

`ProductDetailDto` = card fields + `publisher, description, images[{url, altText, isCover}], language{name,slug}, grade{…}, subject{…}, term{…}|null, unit{unitNumber,title}|null, maxOrderQuantity`.

#### 3.3 `GET /api/home`
```json
{
  "hero": { "title": "…", "subtitle": "…", "imageUrl": "…", "buttonText": "Browse Books" },
  "languages": [ … ],
  "featured": [ ProductCardDto ×8 ],
  "newArrivals": [ ProductCardDto ×8 ],
  "bestSellers": [ ProductCardDto ×8 ],
  "popularSubjects": [ {"id":1,"name":"Mathematics","slug":"mathematics","imageUrl":null} ]
}
```
Best sellers = top quantities in orders with status CONFIRMED…DELIVERED in the last 90 days; falls back to featured when empty.

### 4. Cart

Guests: cart in `localStorage` (`[{productId, quantity}]`), with only validation calling the server.

| Method & path | Access | Request | Response |
|---------------|--------|---------|----------|
| POST `/api/cart/validate` | PUB | `{items:[{productId, quantity}]}` | `CartDto` with `warnings` |
| GET `/api/cart` | CUS | – | `CartDto` |
| POST `/api/cart/items` | CUS | `{productId, quantity}` (adds to existing line) | 200 `CartDto` |
| PUT `/api/cart/items/{itemId}` | CUS | `{quantity}` | 200 `CartDto` |
| DELETE `/api/cart/items/{itemId}` | CUS | – | 200 `CartDto` |
| DELETE `/api/cart` | CUS | – | 204 |
| POST `/api/cart/merge` | CUS | `{items:[{productId, quantity}]}` (guest cart after login) | 200 `CartDto` (quantities summed, capped by stock and 99) |

`CartDto`
```json
{
  "items": [ { "itemId": 5, "productId": 12, "slug": "…", "name": "…", "coverImageUrl": "…",
               "unitPrice": 350.00, "quantity": 2, "lineTotal": 700.00, "availability": "IN_STOCK", "maxQuantity": 40 } ],
  "itemCount": 2,
  "total": 700.00,
  "warnings": [ { "productId": 9, "type": "PRICE_CHANGED", "message": "Price changed from Rs. 400.00 to Rs. 450.00" },
                { "productId": 3, "type": "QUANTITY_REDUCED", "message": "Only 3 left – quantity set to 3" },
                { "productId": 4, "type": "UNAVAILABLE", "message": "This item is no longer available and was removed" } ]
}
```
Errors: product inactive/deleted → 404 on add; quantity > stock → 409 INSUFFICIENT_STOCK.

### 5. Orders (customer side)

#### 5.1 `POST /api/orders` (PUB, rate-limited 5 per 10 min per IP)
Request:
```json
{
  "customer": {
    "fullName": "Kumar Selvam", "phone": "0771234567", "whatsappNumber": null, "email": null,
    "addressLine1": "No. 12, Temple Road", "addressLine2": null, "city": "Batticaloa", "district": "Batticaloa"
  },
  "note": "Please call after 5 pm",
  "items": [ { "productId": 12, "quantity": 2 }, { "productId": 15, "quantity": 1 } ]
}
```
Validation: 1–50 distinct items, no duplicate productIds, every product active & not deleted, quantity ≤ stock and ≤ 99; prices are **not** accepted from the client. If logged in, the order is linked to the user and `saveAsDefaultAddress` (optional boolean) updates their address.

Response `201`:
```json
{
  "orderNumber": "ANF-2026-000124", "status": "PENDING", "createdAt": "2026-11-26T10:20:00+05:30",
  "customer": { … },
  "items": [ { "productName": "…", "unitPrice": 350.00, "quantity": 2, "lineTotal": 700.00 } ],
  "totalAmount": 1300.00,
  "deliveryNote": "Delivery charges and payment will be confirmed via WhatsApp.",
  "whatsapp": { "url": "https://wa.me/9477XXXXXXX?text=…", "message": "…" }
}
```
Errors: 409 INSUFFICIENT_STOCK (`details: [{productId, available}]`), 404 product unavailable, 503 `WHATSAPP_NOT_CONFIGURED` if no WhatsApp number in settings (order still saved; the page shows phone instead).

WhatsApp message template (built server-side, URL-encoded):
```
*New Order – ANF TECH*
Order Ref: ANF-2026-000124

*Customer*
Name: Kumar Selvam
Phone: +94771234567
Address: No. 12, Temple Road, Batticaloa, Batticaloa District

*Items*
1. Grade 10 Mathematics – Unit 01 Practice Papers (Tamil Medium)
   2 × Rs. 350.00 = Rs. 700.00
2. …

*Total: Rs. 1,300.00*
Note: Please call after 5 pm
Delivery charges and payment will be confirmed via WhatsApp.
```

#### 5.2 Order confirmation page
No extra endpoint in v1. The confirmation page shows the `POST /api/orders` response, which is kept in `sessionStorage` so a page refresh still works. Guest orders are deliberately **not** readable by order number alone (that would let anyone enumerate other customers' addresses). Registered customers can always reopen orders via `/api/account/orders`.

#### 5.3 Account (registered customers)
| Method & path | Access | Request / response |
|---------------|--------|--------------------|
| GET `/api/account/profile` | CUS | `{fullName, email, phone, defaultAddress}` |
| PUT `/api/account/profile` | CUS | `{fullName, phone}` |
| PUT `/api/account/address` | CUS | address fields → default address |
| PUT `/api/account/password` | CUS | `{currentPassword, newPassword, confirmPassword}` → 204 |
| GET `/api/account/orders` | CUS | `Page<{orderNumber, createdAt, status, totalAmount, itemCount}>` |
| GET `/api/account/orders/{orderNumber}` | CUS | own orders only (else 404) – items + status history (without admin notes) |

---

### 6. Admin API (`/api/admin/**`)

#### 6.1 Dashboard
| Method & path | Access | Response |
|---------------|--------|----------|
| GET `/api/admin/dashboard/summary` | ADM | `{totalProducts, totalBooks, totalPapers, totalOrders, pendingOrders, completedOrders, totalCustomers, lowStockProducts, outOfStockProducts}` |
| GET `/api/admin/dashboard/charts?days=30` | ADM | `{ordersPerDay:[{date, count, amount}], ordersByStatus:[{status, count}], topProducts:[{productId, name, quantity}]}` |
| GET `/api/admin/dashboard/recent-orders?limit=10` | ADM | list |
| GET `/api/admin/dashboard/attention` | ADM | `{stalePendingOrders:[…], lowStock:[…]}` |

#### 6.2 Taxonomy (same pattern for each resource)

| Resource | List (ADM) | Create (ADM) | Update (ADM) | Status (ADM) | Delete (ADM) |
|----------|-----------|--------------|--------------|--------------|--------------|
| Languages | GET `/api/admin/languages` | POST | PUT `/{id}` | PATCH `/{id}/status` | DELETE `/{id}` |
| Grades | GET `/api/admin/grades` | POST | PUT `/{id}` | PATCH `/{id}/status` | DELETE `/{id}` |
| Subjects | GET `/api/admin/subjects?q=` | POST | PUT `/{id}` | PATCH `/{id}/status` | DELETE `/{id}` |
| Terms | GET `/api/admin/terms` | – | PUT `/{id}` | PATCH `/{id}/status` | – |
| Units | GET `/api/admin/units?languageId&gradeId&subjectId&termId` | POST | PUT `/{id}` | PATCH `/{id}/status` | DELETE `/{id}` |
| Product types | GET `/api/admin/product-types` | POST (SA) | PUT `/{id}` (SA) | PATCH (SA) | – |

- List items include `usageCount` (offerings/products using it) so the UI can disable Delete and explain why.
- `PATCH …/status` body `{ "active": false }`.
- DELETE in use → `409 IN_USE` "This grade is used by 12 subjects. Deactivate it instead."
- Reorder: PUT `/api/admin/{resource}/order` body `[{id, displayOrder}]`.

Request bodies:
```json
// Language
{ "name": "Tamil Medium", "nativeName": "தமிழ் மொழிமூலம்", "slug": "tamil", "description": null, "displayOrder": 1, "active": true }
// Grade
{ "name": "Grade 10", "slug": "grade-10", "description": null, "displayOrder": 10, "active": true }
// Subject
{ "name": "Mathematics", "slug": "mathematics", "description": null, "popular": true, "displayOrder": 1, "active": true }
// Term (update only)
{ "name": "1st Term", "displayOrder": 1, "active": true }
// Unit
{ "languageId": 1, "gradeId": 10, "subjectId": 1, "termId": 1, "unitNumber": 3, "title": "Unit 03 – …", "description": null, "displayOrder": 3, "active": true }
```
Unit: backend resolves the offering from language/grade/subject, and returns 422 if the subject isn't assigned to that language + grade. 409 if the unit number already exists.

Image for language/subject: POST `/api/admin/{languages|subjects}/{id}/image` (multipart `file`).

#### 6.3 Subject assignments (offerings)
| Method & path | Access | Request / response |
|---------------|--------|--------------------|
| GET `/api/admin/subject-offerings?languageId&gradeId&subjectId` | ADM | `[{id, language, grade, subject, localName, displayOrder, active, unitCount, productCount}]` |
| POST `/api/admin/subject-offerings` | ADM | `{languageId, gradeId, subjectId, localName, displayOrder}` → 201 |
| POST `/api/admin/subject-offerings/bulk` | ADM | `{languageId, gradeIds:[…], subjectIds:[…]}` → `{created: 18, skippedExisting: 2}` |
| PUT `/api/admin/subject-offerings/{id}` | ADM | `{localName, displayOrder}` |
| PATCH `/api/admin/subject-offerings/{id}/status` | ADM | `{active}` |
| DELETE `/api/admin/subject-offerings/{id}` | ADM | 409 IN_USE if units/products exist |

#### 6.4 Products
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/products` | ADM | `q, languageId, gradeId, subjectId, termId, unitId, typeId, active, featured, stockStatus (IN|LOW|OUT), page, size, sort` – includes inactive |
| GET `/api/admin/products/{id}` | ADM | full detail incl. ids for the form, images |
| POST `/api/admin/products` | ADM | create (below) → 201 `{id, slug}` |
| PUT `/api/admin/products/{id}` | ADM | same body **without** `initialStock`; requires `version` (409 STALE_DATA if someone else saved first) |
| PATCH `/api/admin/products/{id}/status` | ADM | `{active}` |
| PATCH `/api/admin/products/{id}/featured` | ADM | `{featured}` |
| DELETE `/api/admin/products/{id}` | ADM | soft delete; removes it from carts → 204 |
| POST `/api/admin/products/{id}/images` | ADM | multipart `files[]` (≤ 8 total, ≤ 5 MB each, JPG/PNG/WebP); first image becomes cover if none → `[ImageDto]` |
| PUT `/api/admin/products/{id}/images/{imageId}/cover` | ADM | set as cover |
| PUT `/api/admin/products/{id}/images/order` | ADM | `[{imageId, displayOrder}]` |
| PATCH `/api/admin/products/{id}/images/{imageId}` | ADM | `{altText}` |
| DELETE `/api/admin/products/{id}/images/{imageId}` | ADM | deletes file + row; if cover, next image becomes cover |

Create body:
```json
{
  "productTypeId": 3,
  "languageId": 1, "gradeId": 10, "subjectId": 1,
  "termId": 1, "unitId": 1,
  "name": "Grade 10 Mathematics – Unit 01 Practice Papers (Tamil Medium)",
  "slug": null,
  "author": "…", "publisher": "…",
  "shortDescription": "…", "description": "…",
  "price": 350.00, "initialStock": 40, "lowStockThreshold": 5,
  "active": true, "featured": false
}
```
Rules: offering must exist (422); `unitId` requires `termId`, and the unit must belong to that offering + term (422); name 3–200; slug auto-generated and made unique (`-2`, `-3`…). `initialStock > 0` writes an INITIAL_STOCK transaction.

#### 6.5 Inventory
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/inventory` | ADM | `q, stockStatus, languageId, gradeId, subjectId, typeId, page` → `[{productId, name, stockQuantity, lowStockThreshold, status, updatedAt}]` |
| POST `/api/admin/inventory/{productId}/adjustments` | ADM | `{type: "RESTOCK"|"ADJUSTMENT", quantityChange: 50, note: "New print batch"}` – note required for ADJUSTMENT; result must be ≥ 0 (422) → 200 `{stockQuantity}` |
| PATCH `/api/admin/inventory/{productId}/threshold` | ADM | `{lowStockThreshold}` |
| GET `/api/admin/inventory/{productId}/transactions` | ADM | `Page<{type, quantityChange, quantityAfter, orderNumber, note, createdBy, createdAt}>` |

#### 6.6 Orders
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/orders` | ADM | `q` (order no., name, phone), `status` (multi), `from`, `to` (dates, Asia/Colombo), `page`, `sort` |
| GET `/api/admin/orders/{id}` | ADM | full order, items, customer, user link, `stockDeducted`, history, `customerWhatsappUrl` |
| PATCH `/api/admin/orders/{id}/status` | ADM | `{status: "CONFIRMED", note: "Paid by bank transfer", version: 3}` → 200 order. Errors: 422 INVALID_STATUS_TRANSITION, 409 INSUFFICIENT_STOCK (`details`), 409 STALE_DATA |
| PATCH `/api/admin/orders/{id}/admin-note` | ADM | `{adminNote}` |
| GET `/api/admin/orders/{id}/whatsapp-message` | ADM | regenerates the order text (to resend/copy) |

#### 6.7 Customers
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/customers` | ADM | `q, active, page` → `[{id, fullName, email, phone, orderCount, totalSpent, createdAt, active}]` |
| GET `/api/admin/customers/{id}` | ADM | profile + default address |
| GET `/api/admin/customers/{id}/orders` | ADM | `Page<order summary>` |
| PATCH `/api/admin/customers/{id}/status` | SA | `{active}`; deactivating invalidates their sessions |
| POST `/api/admin/customers/{id}/reset-password` | SA | `{newPassword}` (Q20 interim) |

#### 6.8 Admin users
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/users` | SA | admins only |
| POST `/api/admin/users` | SA | `{fullName, email, phone, role: "STAFF"|"SUPER_ADMIN", password}` |
| PUT `/api/admin/users/{id}` | SA | `{fullName, phone, role}` |
| PATCH `/api/admin/users/{id}/status` | SA | cannot deactivate self or last active SA (422) |
| POST `/api/admin/users/{id}/reset-password` | SA | `{newPassword}` |
| GET/PUT `/api/admin/me` · PUT `/api/admin/me/password` | ADM | own profile/password |

#### 6.9 Settings
| Method & path | Access | Notes |
|---------------|--------|-------|
| GET `/api/admin/settings` | SA | `[{key, value, type, group, public}]` |
| PUT `/api/admin/settings` | SA | `{ "contact.whatsapp_number": "94771234567", … }`; each key validated by type (PHONE → `^94\d{9}$` for WhatsApp, URL → http(s), EMAIL…); unknown keys → 400 |
| POST `/api/admin/settings/images/{key}` | SA | multipart for IMAGE settings (e.g. `home.hero_image`) |

#### 6.10 Static files
`GET /uploads/**`, PUB. Served by Spring (dev) or Nginx (prod), `Cache-Control: public, max-age=31536000, immutable` (file names are random UUIDs, so they never change).

---

### 7. Access matrix (summary)

| Area | Guest | Customer | Staff | Super Admin |
|------|:-----:|:--------:|:-----:|:-----------:|
| Catalogue read, search, home, settings/public | ✅ | ✅ | ✅ | ✅ |
| Cart validate, place order | ✅ | ✅ | ✅ | ✅ |
| Server cart, account, my orders | – | ✅ | – | – |
| Dashboard, taxonomy, products, inventory, orders | – | – | ✅ | ✅ |
| Customers (view) | – | – | ✅ | ✅ |
| Customers (deactivate/reset), product types (edit) | – | – | – | ✅ |
| Admin users, settings | – | – | – | ✅ |

Enforced in `SecurityConfig` (URL patterns) **and** `@PreAuthorize` on admin service methods (defence in depth).

---

## 07 – Folder Structures

### 0. Project layout: two separate projects

Agreed 26 Nov 2026: the frontend and the backend are **two independent projects in separate folders**. Each has its own build tool, dependencies, configuration and run command, and either can become its own Git repository. They communicate only over HTTP (REST/JSON).

```
ANF-TECH/                           ← parent folder
├── anftech-frontend/               React 19 + Vite app      → npm install · npm run dev        (port 5173)
├── anftech-backend/                Spring Boot API (Maven)  → mvnw spring-boot:run             (port 8080)
├── database/                       schema.sql, sample-data.sql (reference copies – Flyway
│                                   migrations inside anftech-backend are the source of truth)
├── docs/                           plan sections, decision log, Postman/Swagger exports
├── ANF-TECH-PROJECT-PLAN.md        the complete plan in one file
└── README.md                       how to run both projects locally
```

Version control: one Git repository at `ANF-TECH/` for now (simplest for one developer). Because the two projects share no files, they can be split into `anftech-frontend` and `anftech-backend` repositories at any time without code changes.

| Why separate projects | Detail |
|-----------------------|--------|
| Independent build & deploy | Change the UI without rebuilding Java, and the reverse |
| Clear contract | The only coupling is the REST API ([06](#06--rest-api-specification)). The backend is testable alone via Swagger/Postman, and the frontend can be developed against mocked services |
| Clean tooling | npm/Vite and Maven/Java never mix; open `anftech-frontend` in VS Code and `anftech-backend` in IntelliJ IDEA |
| Room to grow | Separate repositories, CI pipelines or developers later, with no restructuring |

How they connect:
- **Development:** the Vite dev server proxies `/api` and `/uploads` to `http://localhost:8080`. The browser sees one origin, so the session cookie and CSRF token work without CORS workarounds.
- **Production:** Nginx serves `anftech-frontend/dist` and proxies `/api` to the backend JAR on the same domain. The backend also keeps a CORS allow-list (`app.cors.allowed-origins`) in case the frontend is ever hosted on another origin.
- **Configuration:** frontend reads `VITE_API_BASE_URL` from `.env.*` files; backend reads `application-{dev,prod}.yml` plus environment variables. No secrets ever live in the frontend.

### 0.1 Architecture principles

**Frontend**
- Pages are thin: they compose components and call hooks. Hooks call services, and only services use Axios.
- One design system: tokens in `index.css` (`@theme`) and `utils/motion.js`, primitives in `components/ui`, feature components grouped by area.
- Route-level code splitting: each page is lazy-loaded, and the admin bundle is never downloaded by customers.
- Error boundary per layout. Every request renders loading, empty and error states.
- State: server data through `useApi`-style hooks, so no global store is needed. React Context only for auth, cart, settings and toasts.
- Accessibility and reduced-motion support are built into the primitives, not added later.

**Backend**
- Layered: controller → service → repository. Entities never leave the service layer; DTOs at the edges.
- Business rules live in services and small policy classes (`OrderStatusPolicy`, stock rules), unit-tested without starting Spring.
- Transactions in services; database constraints are the last line of defence.
- Secure by default: every endpoint is denied unless a security rule allows it.
- Schema changes only through Flyway migrations (`spring.jpa.hibernate.ddl-auto=validate`).

### 1. Frontend (`anftech-frontend/`)

```
anftech-frontend/
├── index.html
├── package.json
├── vite.config.js              # React plugin, Tailwind plugin, dev proxy /api & /uploads → :8080
├── eslint.config.js
├── .env.development            # VITE_API_BASE_URL=/api
├── .env.production
├── public/
│   ├── favicon.ico / favicon.svg
│   └── robots.txt
└── src/
    ├── main.jsx                # ReactDOM root, providers
    ├── App.jsx                 # <AppRouter/>
    ├── index.css               # @import "tailwindcss"; @theme brand tokens; fonts
    │
    ├── assets/
    │   ├── images/             # logo-full.png, logo-mark.svg, placeholders (no-cover.svg)
    │   └── icons/
    │
    ├── components/             # reusable, no page logic
    │   ├── ui/                 # Button, IconButton, Input, Select, Textarea, Checkbox, Toggle,
    │   │                       # Badge, Card, Modal, ConfirmDialog, Drawer, Tabs, Tooltip,
    │   │                       # Spinner, Skeleton, EmptyState, ErrorState, Pagination, Toast
    │   ├── layout/             # Header, Footer, MobileBottomNav, AdminSidebar, AdminTopbar,
    │   │                       # Container, PageHeader, ScrollToTop
    │   ├── motion/             # PageTransition, Reveal (on scroll), Stagger, AnimatedNumber,
    │   │                       # CheckmarkDraw – thin wrappers over the `motion` library
    │   ├── catalog/            # SelectionCard, SelectionGrid, BrowseStepper, Breadcrumbs,
    │   │                       # ProductCard, ProductGrid, ProductGallery, FilterBar,
    │   │                       # SortSelect, AvailabilityBadge, UnitSection, SearchBar
    │   ├── cart/               # CartItemRow, CartSummary, QuantitySelector, CartWarnings,
    │   │                       # MiniCartDrawer (slides in after "Add to cart")
    │   ├── order/              # CheckoutForm, OrderSummary, WhatsAppButton, OrderStatusBadge,
    │   │                       # OrderTimeline
    │   └── admin/              # DataTable, TableToolbar, StatCard, ChartCard, FormField,
    │                           # CascadingCatalogSelect (language→grade→subject→term→unit),
    │                           # ImageUploader, StatusToggle, StockAdjustModal, BulkAssignForm
    │
    ├── layouts/
    │   ├── CustomerLayout.jsx  # Header + <Outlet/> + Footer
    │   ├── AdminLayout.jsx     # Sidebar + Topbar + <Outlet/>
    │   └── AuthLayout.jsx      # centred card (login/signup/admin login)
    │
    ├── pages/
    │   ├── customer/
    │   │   ├── HomePage.jsx
    │   │   ├── browse/         # LanguageSelectPage, GradeSelectPage, SubjectSelectPage,
    │   │   │                   # TermSelectPage, MaterialsPage
    │   │   ├── SearchPage.jsx
    │   │   ├── ProductDetailsPage.jsx
    │   │   ├── CartPage.jsx
    │   │   ├── CheckoutPage.jsx
    │   │   ├── OrderConfirmationPage.jsx
    │   │   ├── auth/           # LoginPage, SignupPage
    │   │   ├── account/        # AccountPage, MyOrdersPage, MyOrderDetailsPage
    │   │   ├── AboutPage.jsx
    │   │   ├── ContactPage.jsx
    │   │   └── NotFoundPage.jsx
    │   └── admin/
    │       ├── AdminLoginPage.jsx
    │       ├── DashboardPage.jsx
    │       ├── catalog/        # LanguagesPage, GradesPage, SubjectsPage (+ assignments tab),
    │       │                   # TermsPage, UnitsPage, ProductTypesPage
    │       ├── products/       # ProductsPage, ProductFormPage (add & edit)
    │       ├── InventoryPage.jsx
    │       ├── orders/         # OrdersPage, OrderDetailsPage
    │       ├── customers/      # CustomersPage, CustomerDetailsPage
    │       ├── AdminUsersPage.jsx
    │       ├── SettingsPage.jsx
    │       └── AdminProfilePage.jsx
    │
    ├── routes/
    │   ├── AppRouter.jsx       # createBrowserRouter; admin routes lazy-loaded
    │   ├── paths.js            # route constants & builders (browsePath(lang, grade, …))
    │   ├── RequireCustomer.jsx # redirects to /login?next=…
    │   └── RequireAdmin.jsx    # redirects to /admin/login; role-aware (SA-only pages)
    │
    ├── services/               # all HTTP lives here – pages never call axios directly
    │   ├── apiClient.js        # axios.create({baseURL, withCredentials, xsrf…}), error normaliser
    │   ├── authService.js
    │   ├── catalogService.js   # languages, grades, subjects, terms, units, materials
    │   ├── productService.js
    │   ├── cartService.js
    │   ├── orderService.js
    │   ├── accountService.js
    │   ├── settingsService.js
    │   └── admin/              # dashboardService, taxonomyService, offeringService,
    │                           # adminProductService, inventoryService, adminOrderService,
    │                           # customerService, adminUserService, adminSettingsService
    │
    ├── context/
    │   ├── AuthContext.jsx     # current user, login/logout, loads /auth/me on start
    │   ├── CartContext.jsx     # guest (localStorage) vs server cart behind one API
    │   ├── SettingsContext.jsx # public settings (WhatsApp no., contacts, socials)
    │   └── ToastContext.jsx
    │
    ├── hooks/
    │   ├── useAuth.js · useCart.js · useSettings.js · useToast.js
    │   ├── useApi.js           # {data, loading, error, reload} wrapper for service calls
    │   ├── useDebounce.js      # search inputs
    │   ├── useQueryParams.js   # filters ↔ URL
    │   └── useConfirm.js       # promise-based ConfirmDialog
    │
    └── utils/
        ├── currency.js         # formatLKR(1300) → "Rs. 1,300.00"
        ├── date.js             # Asia/Colombo formatting
        ├── validators.js       # phone, email, required – mirrors backend rules
        ├── constants.js        # ORDER_STATUSES + labels/colours, DISTRICTS, STOCK_STATUS
        ├── motion.js           # duration & easing tokens, shared animation variants
        ├── storage.js          # safe localStorage/sessionStorage helpers
        └── image.js            # image URL builder + placeholder fallback
```

Rules: pages compose components and call services through hooks; components don't fetch; no hard-coded catalogue data (only fixed enums like order statuses and districts live in `constants.js`).

### 2. Backend (`anftech-backend/`)

Base package: `com.anftech.bookstore`

```
anftech-backend/
├── mvnw, mvnw.cmd, .mvn/        # Maven Wrapper – no global Maven install needed
├── pom.xml                      # spring-boot-starter-web, -security, -data-jpa, -validation,
│                                # mysql-connector-j, flyway-core + flyway-mysql,
│                                # springdoc-openapi (dev), spring-boot-starter-test, testcontainers
├── src/main/java/com/anftech/bookstore/
│   ├── AnfTechBookstoreApplication.java
│   │
│   ├── config/
│   │   ├── AppProperties.java          # @ConfigurationProperties("app") – upload dir, limits, CORS origins
│   │   ├── WebMvcConfig.java           # /uploads/** resource handler, CORS fallback
│   │   ├── JacksonConfig.java          # BigDecimal, dates
│   │   ├── CacheConfig.java            # settings/taxonomy caches
│   │   ├── OpenApiConfig.java          # Swagger UI (dev only)
│   │   └── AdminBootstrap.java         # creates first SUPER_ADMIN from env if none exists
│   │
│   ├── security/
│   │   ├── SecurityConfig.java         # filter chain, URL rules, CSRF cookie repo, session mgmt
│   │   ├── AppUserDetailsService.java
│   │   ├── AppUserPrincipal.java
│   │   ├── RestAuthenticationEntryPoint.java   # JSON 401
│   │   ├── RestAccessDeniedHandler.java        # JSON 403
│   │   ├── LoginAttemptService.java            # lockout
│   │   ├── RateLimitFilter.java                # simple per-IP limits for login/register/orders
│   │   └── CurrentUser.java                    # helper to read the logged-in user
│   │
│   ├── controller/
│   │   ├── pub/                        # AuthController, CatalogController, ProductController,
│   │   │                               # HomeController, CartValidationController,
│   │   │                               # OrderController, PublicSettingsController
│   │   ├── account/                    # AccountController, CartController
│   │   └── admin/                      # AdminAuthController, DashboardController,
│   │                                   # LanguageAdminController, GradeAdminController,
│   │                                   # SubjectAdminController, SubjectOfferingAdminController,
│   │                                   # TermAdminController, UnitAdminController,
│   │                                   # ProductTypeAdminController, ProductAdminController,
│   │                                   # ProductImageAdminController, InventoryAdminController,
│   │                                   # OrderAdminController, CustomerAdminController,
│   │                                   # AdminUserController, SettingsAdminController
│   │
│   ├── service/                        # business logic, @Transactional
│   │   ├── AuthService, UserService, AccountService
│   │   ├── LanguageService, GradeService, SubjectService, SubjectOfferingService,
│   │   ├── TermService, UnitService, ProductTypeService
│   │   ├── CatalogQueryService          # public browse/materials/home queries
│   │   ├── ProductService, ProductImageService, InventoryService
│   │   ├── CartService, OrderService, OrderStatusPolicy, OrderNumberGenerator,
│   │   ├── WhatsAppMessageBuilder
│   │   ├── DashboardService, CustomerService, AdminUserService, SettingsService
│   │   ├── storage/ FileStorageService (interface), LocalFileStorageService
│   │   └── SlugService
│   │
│   ├── repository/                     # Spring Data JPA interfaces (+ Specifications for filters)
│   │   ├── UserRepository, RoleRepository, CustomerAddressRepository
│   │   ├── LanguageRepository, GradeRepository, SubjectRepository, SubjectOfferingRepository,
│   │   ├── TermRepository, UnitRepository, ProductTypeRepository
│   │   ├── ProductRepository, ProductImageRepository, ProductSpecifications
│   │   ├── CartRepository, CartItemRepository
│   │   ├── OrderRepository, OrderItemRepository, OrderStatusHistoryRepository, OrderSpecifications
│   │   ├── InventoryTransactionRepository
│   │   └── WebsiteSettingRepository
│   │
│   ├── entity/                         # JPA entities (one per table) + enums
│   │   ├── BaseEntity.java             # id, createdAt, updatedAt
│   │   ├── User, Role, CustomerAddress, Language, Grade, Subject, SubjectOffering, Term,
│   │   ├── Unit, ProductType, Product, ProductImage, Cart, CartItem, Order, OrderItem,
│   │   ├── OrderStatusHistory, InventoryTransaction, WebsiteSetting
│   │   └── enums/ RoleCode, OrderStatus, InventoryTransactionType, ProductCategory,
│   │              SettingKey, SettingValueType, StockStatus
│   │
│   ├── dto/
│   │   ├── request/                    # LoginRequest, RegisterRequest, ProductRequest,
│   │   │                               # PlaceOrderRequest, StockAdjustmentRequest, …
│   │   ├── response/                   # UserDto, ProductCardDto, ProductDetailDto, CartDto,
│   │   │                               # OrderDto, DashboardSummaryDto, …
│   │   └── common/                     # PageResponse<T>, ApiError, FieldErrorDto, StatusRequest
│   │
│   ├── mapper/                         # entity ↔ DTO (plain Java static mappers)
│   │
│   ├── exception/
│   │   ├── GlobalExceptionHandler.java # @RestControllerAdvice → ApiError
│   │   ├── ResourceNotFoundException, DuplicateResourceException, ResourceInUseException,
│   │   ├── InsufficientStockException, InvalidStatusTransitionException,
│   │   ├── BusinessRuleException, FileStorageException
│   │
│   ├── validator/
│   │   ├── SriLankanPhone.java + SriLankanPhoneValidator.java
│   │   ├── District.java + DistrictValidator.java
│   │   ├── ImageFileValidator.java     # magic bytes, size, type
│   │   └── PasswordPolicy.java
│   │
│   └── util/                           # PhoneUtils (normalise), MoneyUtils, TextSanitizer
│
├── src/main/resources/
│   ├── application.yml                 # common
│   ├── application-dev.yml             # local DB, show SQL, Swagger on, dev data
│   ├── application-prod.yml            # secure cookies, Swagger off, Spring Session JDBC
│   └── db/
│       ├── migration/                  # V1__init_schema.sql, V2__reference_data.sql, V3__…
│       └── dev-data/                   # R__sample_data.sql (dev profile only)
│
├── src/test/java/com/anftech/bookstore/
│   ├── service/                        # unit tests (Mockito)
│   ├── controller/                     # @WebMvcTest + security tests
│   ├── repository/                     # @DataJpaTest + Testcontainers MySQL
│   └── integration/                    # @SpringBootTest end-to-end API flows
│
└── uploads/                            # dev image storage (git-ignored)
```

Rules: controllers only translate HTTP ↔ DTO and call one service method; services own transactions and business rules; repositories are never called from controllers; entities never leave the service layer.

---

## 08 – UI/UX Design Guidelines

### 1. Brand analysis (from the supplied logo)

The logo is an **oval badge**: a glossy royal/electric-blue rim around a **black** centre, with a white **"ANF"** wordmark, a white swoosh arc above it, and widely spaced **"TECH"** below. So the palette is blue + black + white, with high contrast and a technical feel.

Implications:
- The badge reads best on **black or very dark** backgrounds (the rim blends into them) and on **white** with a little breathing space.
- The 3D rim is detailed. Below ~40 px tall it loses legibility, so we need a **simplified flat mark** for the favicon and small sizes (Q25).
- The palette is cool and strong, so we let blue do the work and keep everything else neutral.

### 2. Colour system

#### 2.1 Brand tokens (Tailwind v4 `@theme` in `index.css`)

| Token | Hex | Use |
|-------|-----|-----|
| `--color-brand` | `#0C2C9E` Royal Blue | Primary buttons, links on white, active admin nav, headings accents |
| `--color-brand-bright` | `#1749E8` Electric Blue | Hover/pressed states, focus rings, active indicator on black header, highlights in footer |
| `--color-ink` | `#000000` Black | Header, footer, primary text |
| `--color-paper` | `#FFFFFF` White | Cards, inputs, page background |
| `--color-mist` | `#F7F7F7` Light Grey | Section/page background, table stripes |
| `--color-brand-50` | `#EEF2FE` (tint of Electric Blue) | Selected card background, info banners, active filter chips |

Neutral greys (derived, not new hues): `#E5E7EB` borders, `#6B7280` secondary text, `#374151` body text on grey.

#### 2.2 Functional colours (minimal, only where meaning needs colour)
Needed for stock and order status; always paired with a text label/icon, never colour alone.

| Meaning | Colour | Used for |
|---------|--------|----------|
| Success | `#15803D` | In stock, Delivered |
| Warning | `#B45309` | Low stock, Pending > 3 days |
| Danger | `#B91C1C` | Out of stock, Cancelled, delete buttons, errors |

Order status badges: Pending (grey), Contacted (brand-50/brand), Confirmed (brand), Processing (brand-bright), Ready for Delivery (warning), Delivered (success), Cancelled (danger).

#### 2.3 Contrast checks (WCAG 2.1)
| Pair | Ratio | Verdict |
|------|-------|---------|
| White on Royal Blue `#0C2C9E` | ≈ 11.2 : 1 | ✅ AAA, used for primary buttons |
| White on Electric Blue `#1749E8` | ≈ 6.7 : 1 | ✅ AA, used for hover state |
| Royal Blue text on White | ≈ 11.2 : 1 | ✅ |
| Electric Blue on Black | ≈ 3.2 : 1 | ⚠️ OK for large text and UI indicators **only** |
| Royal Blue on Black | ≈ 1.9 : 1 | ❌ never use blue text on the black header |

So in the black header, nav links are white, and the **active link uses an Electric Blue underline/indicator** with white text, not blue text.

#### 2.4 Usage ratio
About 70 % white/light grey, 20 % black (header, footer, text), 10 % blue (actions, highlights). No gradients except, optionally, a subtle royal→electric gradient in the hero to echo the logo's rim.

### 3. Typography

| Role | Font | Weight / size (mobile → desktop) |
|------|------|----------------------------------|
| Headings | **Poppins** (geometric, close to the logo's "ANF") | 600–700; H1 28→40 px, H2 22→30 px, H3 18→22 px |
| Body & UI | **Inter** | 400/500; 15–16 px, line-height 1.6 |
| Tamil text | **Noto Sans Tamil** | fallback in the font stack |
| Sinhala text | **Noto Sans Sinhala** | fallback in the font stack |
| Numbers (prices) | Inter, `tabular-nums` | 600 |

Font stack: `"Inter", "Noto Sans Tamil", "Noto Sans Sinhala", system-ui, sans-serif`. Tamil/Sinhala glyphs need ~10 % more line height, and their names are often longer, so cards must let titles wrap to 2–3 lines without breaking the layout.

### 4. Logo usage

| Place | Version | Size |
|-------|---------|------|
| Customer header (black) | Badge (transparent PNG/SVG) | 44–52 px tall desktop, 36–40 px mobile |
| Footer (black) | Badge | 64–72 px |
| Admin sidebar (black) | Badge + "Admin" label | 40 px |
| Login pages (white card) | Badge centred | 88–96 px |
| Favicon / app icon | Flat simplified mark | 32/180/512 px |

Clear space around the badge ≥ the height of the "T" in "TECH". Don't stretch, recolour, add shadows, or place it on busy photos.

### 5. Layout & spacing

- Max content width 1280 px; gutters 16 px (mobile) / 24 px (tablet) / 32 px (desktop).
- 4-px spacing scale; sections separated by 48–80 px vertically.
- Breakpoints (Tailwind defaults): `sm 640`, `md 768`, `lg 1024`, `xl 1280`.
- Grid columns for product cards: 2 (mobile) · 3 (md) · 4 (lg+). Selection cards: languages 1→3; grades 3→4→6 (13 grades fit as a compact grid); subjects 2→3→4.
- Corners: 12 px cards, 8 px inputs/buttons, full-round badges/pills. Shadows: `0 1px 3px rgba(0,0,0,.08)` resting, `0 8px 24px rgba(12,44,158,.12)` hover (blue-tinted).

### 6. Core components

| Component | Spec |
|-----------|------|
| **Button** | Primary (royal bg, white text, hover electric), Secondary (white bg, royal border/text), Ghost, Danger. Heights 40/48 px; min touch target 44 px; loading spinner replaces label, button disabled |
| **SelectionCard** | Used for medium/grade/subject/term. White card, icon or image, title (+ native name), count of items ("24 items"). Hover: lift + blue border. Keyboard-focusable |
| **BrowseStepper** | ① Medium ② Grade ③ Subject ④ Term ⑤ Materials; completed steps clickable; collapses to "Step 3 of 5 · Subject" on mobile |
| **ProductCard** | Cover (3:4 ratio, `object-cover`, placeholder if none) · type pill · name (2-line clamp) · author · short description (2-line clamp) · price · availability badge · "View details" link · "Add to cart" button (icon-only on mobile). Out of stock: greyed button "Out of stock" |
| **Availability badge** | ● In stock (green) · ● Only 3 left (amber) · ● Out of stock (red) |
| **QuantitySelector** | − [ n ] +, min 1, max = min(stock, 99), typing allowed |
| **Header (customer)** | Black bar: logo · nav (Home, Browse Books, About Us, Contact Us) · search · cart icon with blue count bubble · Login/Account. Mobile: logo · search icon · cart · hamburger (slide-in drawer) |
| **Footer** | Black: logo + short about, quick links, contact (phone, email, address), WhatsApp button, social icons in electric blue on hover, © line |
| **WhatsAppButton** | Royal blue primary with WhatsApp icon (keeps brand palette instead of WhatsApp green); label "Continue on WhatsApp" |
| **DataTable (admin)** | Search, filters, sortable headers, pagination, row actions menu; on mobile, rows become stacked cards |
| **Forms (admin)** | Label above field, helper text, inline errors in red under the field, required marker `*`, sticky Save bar on long forms |
| **ConfirmDialog** | Title, plain-language consequence ("This product will be hidden from customers. Past orders are kept."), Cancel + red/blue confirm |
| **Toast** | Top-right desktop, bottom mobile; success/error/info; auto-hide 4 s |

### 7. Page layouts (wireframes)

#### 7.1 Homepage
```
┌───────────────────────────────────────────────────────────────┐
│ [LOGO]  Home  Browse Books  About  Contact   [ search…  ] 🛒3 👤│  black
├───────────────────────────────────────────────────────────────┤
│  HERO (white/grey, optional subtle blue gradient)              │
│  "Educational books & papers for every grade"  [Browse Books]  │
│  Quick pick: [Medium ▾] [Grade ▾] [Go]           (hero image)  │
├───────────────────────────────────────────────────────────────┤
│  Choose your medium:  [Tamil Medium] [Sinhala Medium] [English]│
├───────────────────────────────────────────────────────────────┤
│  Featured            ‹ card card card card ›         View all → │
│  Popular Categories  [Maths] [Science] [English] [History]     │
│  New Arrivals        card card card card                       │
│  Best-Selling        card card card card                       │
├───────────────────────────────────────────────────────────────┤
│  Why ANF TECH (content from settings, optional)                │
├───────────────────────────────────────────────────────────────┤
│  FOOTER (black)  logo · links · contact · WhatsApp · socials   │
└───────────────────────────────────────────────────────────────┘
```
(The quick-pick dropdowns are a UX recommendation to shorten the 5-step journey; can be removed.)

#### 7.2 Browse steps (medium / grade / subject / term)
```
 Breadcrumb: Home › Browse › Tamil Medium › Grade 10
 Stepper:    ①✔ Medium  ②✔ Grade  ③● Subject  ④ Term  ⑤ Materials
 H1: "Choose a subject"        ← Back
 ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
 │  📐    │ │  🔬    │ │  🅰    │ │  📜    │
 │Maths   │ │Science │ │English │ │History │
 │கணிதம்  │ │        │ │        │ │        │
 │24 items│ │18 items│ │ 9 items│ │ 0 – soon│
 └────────┘ └────────┘ └────────┘ └────────┘
```

#### 7.3 Materials page (units, books & papers)
```
 Breadcrumb … › Mathematics › 1st Term
 H1 "Grade 10 Mathematics – 1st Term (Tamil Medium)"
 [All] [Books] [Model Papers] [Past Papers] [Revision Papers]   Sort ▾  ☐ In stock only
 ┌ Unit nav (desktop: left sticky list / mobile: horizontal chips) ┐
 │ Unit 01 · Unit 02 · Unit 03 · Other materials                    │
 └──────────────────────────────────────────────────────────────────┘
 ▸ Unit 01 – <title>                        (3 items)
   card card card
 ▸ Unit 02 – <title>                        (1 item)
   card
 ▸ Other materials                          (2 items)
   card card
```

#### 7.4 Product details
```
 Desktop: two columns            Mobile: stacked
 ┌──────────────┐  Model Paper (pill)
 │  large cover │  H1 Product name
 │              │  by Author · Publisher
 └──────────────┘  Rs. 350.00        ● In stock
 [th][th][th]      Tamil Medium · Grade 10 · Mathematics · 1st Term · Unit 01
                   [ − 1 + ]  [ Add to Cart ]
                   Description …
 Related materials: card card card card
```
Mobile: sticky bottom bar with price + Add to Cart.

#### 7.5 Cart → Checkout → Confirmation
```
 CART                                        │ Order summary
 [img] Name             Rs.350  [−2+]  Rs.700 🗑│ Items (3)    Rs.1,300
 [img] Name             Rs.600  [−1+]  Rs.600 🗑│ Delivery     confirmed on WhatsApp
 ← Continue shopping                         │ Total        Rs.1,300
                                             │ [ Proceed to Order ]
 CHECKOUT: form (2 columns desktop, 1 mobile) + summary card + [Place Order & Continue on WhatsApp]
 CONFIRMATION: ✔ "Order ANF-2026-000124 created" · summary · big [Continue on WhatsApp]
              "Your order is confirmed only after ANF TECH replies on WhatsApp."
```

#### 7.6 Admin shell & dashboard
```
┌──────────┬───────────────────────────────────────────────┐
│ [LOGO]   │ Dashboard                       🔔  Admin ▾   │
│ Dashboard├───────────────────────────────────────────────┤
│ Orders  5│ [Products 812][Books 230][Papers 582][Orders] │
│ Products │ [Pending 5][Completed 340][Customers 96][Low 7]│
│ Inventory│ ┌ Orders – last 30 days ─┐ ┌ By status ──┐    │
│ Catalogue│ │ bar/line chart          │ │ donut/bar   │    │
│  ▸ …     │ └─────────────────────────┘ └─────────────┘    │
│ Customers│ Recent orders table          Needs attention   │
│ Admins   │                               • 3 old pending   │
│ Settings │                               • 7 low stock     │
└──────────┴───────────────────────────────────────────────┘
 Sidebar: black, white text, active item = royal-blue pill. Content: light grey bg, white cards.
 Mobile: sidebar becomes a drawer; cards 2 per row.
```

#### 7.7 Admin add/edit product
Sections in one page: **1 Classification** (Type, Medium → Grade → Subject → Term (optional) → Unit (optional), each dropdown enabled only after the previous one, with "No units yet – add one" link) · **2 Details** (name, author, publisher, short & full description) · **3 Price & stock** (price, initial stock, low-stock alert level) · **4 Images** (drag-and-drop, set cover, reorder) · **5 Visibility** (Active, Featured). Sticky footer: Cancel · Save.

### 8. States (every data view)

| State | Customer pattern | Admin pattern |
|-------|------------------|---------------|
| Loading | Skeleton cards/rows matching the final layout | Table skeleton; buttons show spinner |
| Empty | Friendly message + next action ("No materials for this term yet. Try another term or contact us on WhatsApp.") | "No products yet" + [Add product] |
| Error | "Something went wrong" + Retry; never raw error text | Toast + inline field errors |
| Not found | 404 page with search and Browse link | Redirect to list with toast |
| Confirmation | – | ConfirmDialog for delete, deactivate, cancel order, stock adjustment |
| Success | Toast "Added to cart" with View cart | Toast "Product saved" |

### 9. Accessibility & usability checklist
- Semantic HTML, one H1 per page, labelled inputs, `alt` text on product images (from admin alt text or the product name).
- Visible focus ring (2 px electric blue). Full keyboard navigation for menus, dialogs (focus trap), quantity selectors.
- Touch targets ≥ 44 px; no hover-only actions.
- Respect `prefers-reduced-motion` (see §10.5); motion never blocks input or delays content.
- Admin language: plain words ("Hide from website" rather than "Deactivate entity"), helper text under complex fields, success messages confirm what happened.
- Prices always `Rs. 1,234.00`; dates `26 Nov 2026, 10:20 AM`.

### 10. Motion & interaction design

Agreed 26 Nov 2026: the site should have **tasteful, purposeful animation**. Motion explains what happened (an item went into the cart, a step was completed) and makes the site feel premium. It never slows anyone down. This replaces the earlier "minimal animation" rule, while still respecting the brief's "no unnecessary animations".

#### 10.1 Principles
1. **Purposeful:** every animation shows a change of state, guides the eye, or confirms an action. No decoration-only loops, no auto-playing carousels.
2. **Fast:** 150–300 ms for UI and up to 400 ms for page-level entrances. Users never wait for an animation to finish before they can click.
3. **Natural:** things enter with ease-out (decelerate) and leave with ease-in (accelerate). Distances are small (8–24 px).
4. **Smooth:** only `transform` and `opacity` are animated (GPU-friendly, 60 fps on budget Android phones). Never animate `width`, `top` or `box-shadow` on large lists.
5. **Consistent:** all timings come from one token file (`utils/motion.js`).
6. **Accessible:** reduced-motion users get instant or fade-only versions.

#### 10.2 Motion tokens (`utils/motion.js`)
| Token | Value | Use |
|-------|-------|-----|
| `duration.instant` | 100 ms | Button press, checkbox |
| `duration.fast` | 150 ms | Hover, focus, colour changes |
| `duration.base` | 220 ms | Dropdowns, toasts, tabs, card lift |
| `duration.slow` | 320 ms | Drawers, modals, page transitions |
| `duration.reveal` | 400 ms | Scroll-reveal of homepage sections |
| `ease.out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entering elements |
| `ease.in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Leaving elements |
| `ease.inOut` | `cubic-bezier(0.65, 0, 0.35, 1)` | Moving between states |
| `spring.soft` | stiffness 260, damping 26 | Drawer, cart badge pop, layout shifts |
| `stagger` | 40 ms per item, max 8 items animated | Card grids |

#### 10.3 Animation catalogue

**Customer site**
| Element | Animation | Timing |
|---------|-----------|--------|
| Page change | Old page fades out; new page fades in + slides up 8 px; scroll resets to top | 220 ms out / 320 ms in |
| Header | On scroll down: shrinks from 72 → 60 px and gains a subtle backdrop blur; hides on fast scroll down and reappears on scroll up (mobile) | 220 ms |
| Hero | Headline, subtitle and button fade-up in sequence on first load; hero image scales 1.04 → 1 | 400 ms, 80 ms stagger |
| Homepage sections | Reveal on scroll (fade + 16 px rise), **once only** | 400 ms |
| Selection cards (medium/grade/subject/term) | Staggered fade-up on load; hover lifts 4 px with a blue-tinted shadow and blue border; press scales to 0.98 | 40 ms stagger · 150 ms hover |
| Browse stepper | Progress bar fills to the current step; completed steps get a check that draws in | 320 ms |
| Product card | Hover: lift 4 px, cover image zooms 1.04 inside its frame, "Add to cart" button slides up (desktop) | 220 ms |
| Add to cart | Button morphs "Add to cart" → spinner → "✓ Added" (1.2 s) → back; cart badge pops (scale 1 → 1.25 → 1, spring); **mini-cart drawer** slides in from the right showing the item and "View cart / Checkout" | 150–320 ms |
| Unit sections | Accordion expand/collapse with height + fade; chevron rotates | 220 ms |
| Filters & sorting | Product grid items cross-fade and re-flow smoothly (layout animation) when filters change | 220 ms |
| Product gallery | Thumbnails switch the main image with a cross-fade; tap to open a zoom lightbox (scale from thumbnail) | 220 ms |
| Quantity selector | The number slides up/down when changed | 150 ms |
| Cart | Removing an item collapses its row; totals count up/down to the new value | 220 ms |
| Skeleton loaders | Soft shimmer sweep (disabled with reduced motion) | 1.4 s loop |
| Toasts | Slide in + fade; auto-dismiss with a thin progress bar | 220 ms |
| Modals / drawers | Backdrop fades; panel scales 0.96 → 1 (modal) or slides (drawer) | 320 ms |
| Form errors | Message fades in under the field; field border turns red. No shaking | 150 ms |
| Order confirmation | Green-blue check circle **draws itself**, then the summary fades up; "Continue on WhatsApp" button does **one** gentle pulse | 600 ms total |

**Admin dashboard**
| Element | Animation |
|---------|-----------|
| Stat cards | Numbers count up from 0 on first load (600 ms) |
| Charts | Bars/lines grow in on first render (Recharts built-in, 600 ms) |
| Sidebar | Collapse/expand to icons with width spring; mobile drawer slide |
| Tables | New/updated rows briefly highlight light blue (800 ms fade-out) |
| Status change | Badge cross-fades to the new status colour; a new timeline entry slides in |
| Save buttons | Spinner → "✓ Saved" state, then toast |
| Image uploader | Drop zone glows blue on drag-over; thumbnails fade in as uploads finish with a progress ring |

The admin side is deliberately calmer than the customer site: there are no scroll reveals or hero effects, because the owner uses it every day.

#### 10.4 Implementation
| Need | Tool |
|------|------|
| Hover, focus, colour, simple transitions | Tailwind CSS utilities (`transition`, `duration-150`, `ease-out`, `hover:-translate-y-1`) with custom easing tokens in `@theme` |
| Page transitions, enter/exit, stagger, drawers, modals, layout (re-flow) animations, springs, count-up | **`motion`** library (motion.dev, formerly Framer Motion) – `AnimatePresence`, `motion.div`, `layout`, `useInView` |
| Charts | Recharts built-in animation |
| Checkmark draw | SVG `stroke-dashoffset` animation |

`motion` is a **new supporting library** (frontend only; it doesn't change the stack). Only the wrappers in `components/motion/` use it directly, so it could be replaced by CSS animations later if you prefer.

#### 10.5 Reduced motion & performance rules
- Wrap the app in `<MotionConfig reducedMotion="user">`. Use Tailwind `motion-safe:` / `motion-reduce:` for CSS animations.
- With reduced motion: no slides, lifts, zooms, shimmer or count-up; only opacity fades ≤ 150 ms; content appears immediately.
- Animate at most 8 list items on entry; the rest appear instantly. Never animate on every scroll event.
- Don't animate while data is loading (show skeletons instead), and never delay showing content just to play an animation.
- Test on a low-end Android phone with 4× CPU throttling in Chrome DevTools; the target is 60 fps with no layout shift (CLS < 0.1).

### 11. UX enhancements for a user-friendly experience

These keep the browse journey short and the site easy to use on mobile, where most Sri Lankan visitors will be.

| Enhancement | What it does |
|-------------|--------------|
| **Mobile bottom navigation** | Fixed bar on phones: Home · Browse · Search · Cart (badge) · Account. Thumb-friendly, always one tap away |
| **Quick picker** | Hero dropdowns Medium → Grade → [Go] jump straight to the subject step |
| **"Continue where you left off"** | Remembers the last medium/grade/subject (localStorage) and shows a "Continue: Tamil · Grade 10 · Mathematics" chip on Home and Browse |
| **Persistent breadcrumb + stepper** | Any previous step is one tap away; the browser Back button works naturally (every step has its own URL) |
| **Search with suggestions** | As-you-type suggestions (debounced 250 ms) showing product names with cover thumbnails; recent searches remembered |
| **Mini-cart drawer** | Confirms "added" without leaving the page; quick checkout |
| **Sticky actions** | Product page: sticky price + Add to cart bar on mobile. Cart/checkout: sticky total + action button |
| **Smart checkout form** | Correct mobile keyboards (`inputmode="tel"`), district searchable dropdown, autofill attributes, inline validation on blur, "same as mobile" tick for the WhatsApp number, saved address pre-filled for logged-in users |
| **Clear trust messages** | "No online payment needed – confirm on WhatsApp", delivery note, and what happens next (3 numbered steps) on cart and checkout |
| **Friendly empty and error states** | Simple illustrations in the brand colours, a clear next action, and a WhatsApp help link |
| **Image placeholders** | Branded placeholder cover (logo mark on light grey) when a product has no image, so the grid never looks broken |
| **Admin helpers** | Plain-language labels, inline tips, "Hide from website" instead of jargon, confirm dialogs that explain consequences, unsaved-changes warning, keyboard shortcut `/` for search in tables |

---

## 09 – Development Roadmap & Sprints

Assumptions: **one developer**, 1–2 week sprints, building step by step with explanations. Durations are estimates to revise once Q30 (team, deadline) is answered. Each sprint ends with something you can run and click through.

### Overview

| Sprint | Phase | Duration (est.) | Demo at the end |
|--------|-------|-----------------|-----------------|
| 0 | Project setup & foundations | 1 week | Both apps start; DB migrated; styled empty layouts |
| 1 | Authentication & admin shell | 1.5 weeks | Admin can log in/out; protected admin layout; customer signup/login |
| 2 | Catalogue taxonomy (admin + public API) | 2 weeks | Admin manages languages, grades, subjects, assignments, terms, units |
| 3 | Product management & images | 2 weeks | Admin adds products with images |
| 4 | Customer browsing, search & product details | 2 weeks | Full 5-step browse, search, product page |
| 5 | Cart | 1 week | Guest and logged-in carts |
| 6 | Checkout, orders & WhatsApp | 1.5 weeks | Order placed → WhatsApp opens with the message |
| 7 | Admin orders & inventory | 2 weeks | Status workflow, stock deduction, inventory screens |
| 8 | Accounts, customers & admin users | 1 week | My Orders, customer management, admin user management |
| 9 | Dashboard, settings & content pages | 1.5 weeks | Live dashboard; homepage/about/contact from settings |
| 10 | Hardening, QA & deployment prep | 1.5 weeks | Tested, responsive, deployable build |
| **Total** | | **≈ 16–17 weeks** | |

```
Dependency chain:
S0 ─► S1 ─► S2 ─► S3 ─► S4 ─► S5 ─► S6 ─► S7 ─► S9 ─► S10
             │                          └──► S8 ──┘
             └─ (admin shell reused by every later admin page)
```

---

### Sprint 0 – Project setup & foundations
- **Develop:** parent folder with two independent projects (`anftech-frontend`, `anftech-backend`); Vite + React 19 + Tailwind (brand tokens, fonts, motion tokens) + React Router + Axios client + `motion` wrappers (PageTransition, Reveal) + MobileBottomNav; Spring Boot project (web, security, JPA, validation, Flyway, MySQL driver); install MySQL locally and create the `anftech_bookstore` DB (utf8mb4) + user; Flyway V1 (schema) and V2 (reference data); dev sample data; `GlobalExceptionHandler` + `ApiError`; Vite proxy; health endpoint; base `CustomerLayout`, `AdminLayout`, Header/Footer with logo; UI kit basics (Button, Card, Input, Spinner, Toast).
- **Tech:** all of the stack; Flyway; ESLint.
- **Tables:** all are created (migrations), none used yet except settings.
- **APIs:** `GET /api/health`, `GET /api/settings/public`.
- **Outcome:** `npm run dev` + `mvn spring-boot:run` show a branded empty site reading the business name from the DB.
- **Dependencies:** Q25 (logo files), Q26 (Gen-Z conventions), Q27 (libraries), MySQL installed.

### Sprint 1 – Authentication & admin shell
- **Develop:** `SecurityConfig` (session auth, CSRF cookie, JSON 401/403, session fixation, URL rules), `AppUserDetailsService`, BCrypt, login lockout, `AdminBootstrap` (first Super Admin from env vars), auth endpoints, `AuthContext`, `RequireAdmin`/`RequireCustomer`, admin login page, admin sidebar/topbar, customer login/signup pages, logout.
- **Tech:** Spring Security, HttpSession, React context.
- **Tables:** `roles`, `users`.
- **APIs:** `/api/auth/csrf|register|login|logout|me`, `/api/admin/auth/login`.
- **Outcome:** Admin and customer can sign in; `/admin` blocked for others (verified with tests).
- **Dependencies:** Sprint 0; Q19, Q22.

### Sprint 2 – Catalogue taxonomy
- **Develop:** admin CRUD pages for Languages, Grades, Subjects (+ "Assign to medium & grade" tab with **bulk assign**), Terms, Units (cascading selects); status toggles, reorder, delete-blocked-when-in-use messages; public taxonomy endpoints; reusable `DataTable`, `FormField`, `ConfirmDialog`, `CascadingCatalogSelect`.
- **Tech:** Spring Data JPA, Bean Validation, Spring Cache; React forms.
- **Tables:** `languages`, `grades`, `subjects`, `subject_offerings`, `terms`, `units`.
- **APIs:** `/api/admin/languages|grades|subjects|subject-offerings|terms|units/**`, `/api/languages`, `/api/grades`, `/api/subjects`, `/api/terms`, `/api/units`.
- **Outcome:** Owner can model the full catalogue structure without touching code.
- **Dependencies:** Sprint 1; **Q1, Q2, Q4** (term optional, streams, product-per-medium).

### Sprint 3 – Product management & images
- **Develop:** product types (seeded, SA edit screen), admin product list (filters, pagination), add/edit form with cascading classification, slug generation, soft delete, active/featured toggles, image upload (validation, UUID names, cover, reorder, delete), `FileStorageService`, initial stock transaction.
- **Tech:** multipart upload, JPA Specifications, optimistic locking.
- **Tables:** `product_types`, `products`, `product_images`, `inventory_transactions` (INITIAL_STOCK).
- **APIs:** `/api/admin/products/**`, `/api/admin/product-types/**`, `/uploads/**`.
- **Outcome:** Real products with images exist in the DB.
- **Dependencies:** Sprint 2; Q6, Q7.

### Sprint 4 – Customer browsing, search & product details
- **Develop:** Language → Grade → Subject → Term (+ General) → Materials pages with stepper/breadcrumbs, unit grouping, type filters, sorting, in-stock filter, URL-synced filters; card stagger/hover/layout animations; "continue where you left off"; search page with as-you-type suggestions (`/api/products/suggest`); product details with gallery and related items; skeleton/empty/error states; responsive checks.
- **Tech:** React Router nested routes, `useQueryParams`, MySQL FULLTEXT (ngram) search.
- **Tables:** read-only on catalogue + `products`, `product_images`.
- **APIs:** `/api/browse/materials`, `/api/products`, `/api/products/{slug}`, `/api/products/{slug}/related`, `/api/product-types`.
- **Outcome:** Customer can find any product by browsing or searching on mobile and desktop.
- **Dependencies:** Sprint 3 (products to show). Verify Tamil/Sinhala search behaviour here.

### Sprint 5 – Cart
- **Develop:** `CartContext` with two back-ends (localStorage for guests, API for customers), add/increase/decrease/remove/clear, cart page, header badge pop, mini-cart drawer, add-to-cart button states, `POST /api/cart/validate` with warnings UI, merge on login.
- **Tech:** React context, localStorage, Spring services.
- **Tables:** `carts`, `cart_items`, `products` (read).
- **APIs:** `/api/cart/**`, `/api/cart/validate`, `/api/cart/merge`.
- **Outcome:** Cart works identically for guests and logged-in users, with server-checked prices/stock.
- **Dependencies:** Sprints 1 & 4.

### Sprint 6 – Checkout, orders & WhatsApp
- **Develop:** checkout form (validation, districts, prefill), `OrderService.placeOrder` (re-price, stock check, order number sequence, status history), `WhatsAppMessageBuilder`, confirmation page (button + short redirect, sessionStorage), rate limiting, minimal Settings screen for WhatsApp number & footer note (full settings in Sprint 9).
- **Tech:** transactions, `number_sequences` counter (MySQL), URL encoding, wa.me.
- **Tables:** `orders`, `order_items`, `order_status_history`, `website_settings`, `customer_addresses` (prefill/save).
- **APIs:** `POST /api/orders`, `GET/PUT /api/admin/settings` (WhatsApp keys).
- **Outcome:** End-to-end: browse → cart → order saved → WhatsApp opens with the correct message on Android, iOS and desktop.
- **Dependencies:** Sprint 5; **Q10–Q13**; a real WhatsApp number to test.

### Sprint 7 – Admin orders & inventory
- **Develop:** order list (search, status/date filters), order details with timeline, status changes via `OrderStatusPolicy`, stock deduction on Confirmed with row locks, restore on Cancel, admin notes, "Chat with customer" button; inventory page (stock status filters), restock/adjust modal, threshold edit, stock history drawer.
- **Tech:** pessimistic locking, Specifications, transactional tests.
- **Tables:** `orders`, `order_items`, `order_status_history`, `products`, `inventory_transactions`.
- **APIs:** `/api/admin/orders/**`, `/api/admin/inventory/**`.
- **Outcome:** Owner can run the business day-to-day from the dashboard; stock is always explainable.
- **Dependencies:** Sprint 6; Q12, Q17.

### Sprint 8 – Accounts, customers & admin users
- **Develop:** customer profile, default address, change password, My Orders (list/details); admin customer list/details/order history, activate/deactivate, password reset; admin-user management (SA) with safeguards; own admin profile.
- **Tables:** `users`, `customer_addresses`, `orders`.
- **APIs:** `/api/account/**`, `/api/admin/customers/**`, `/api/admin/users/**`, `/api/admin/me`.
- **Outcome:** Registered-customer features and admin RBAC complete.
- **Dependencies:** Sprints 1 & 6; Q20–Q23.

### Sprint 9 – Dashboard, settings & content pages
- **Develop:** dashboard summary cards, charts (orders/day, by status, top products), recent orders, "needs attention"; full Settings page (tabs, image upload for hero, validation, "send test WhatsApp"); homepage sections (`/api/home`: hero, featured, new, best sellers, popular subjects); About & Contact pages from settings; footer/social links; cache eviction.
- **Tech:** Recharts, aggregate SQL queries, Spring Cache.
- **Tables:** all (read), `website_settings` (write).
- **APIs:** `/api/admin/dashboard/**`, `/api/admin/settings/**`, `/api/home`.
- **Outcome:** Every customer-facing text/number is editable from admin; owner sees business health at a glance.
- **Dependencies:** Sprints 7 & 8; Q8, Q24, Q29.

### Sprint 10 – Hardening, QA & deployment preparation
- **Develop:** test-gap closing (see [10](#10--testing-strategy--deployment)), security review (headers, CSRF, rate limits, upload checks), performance (image sizes, lazy routes, query plans with `EXPLAIN`), SEO basics (titles, meta, sitemap.xml, robots.txt), accessibility pass, cross-device testing, production profile (Spring Session JDBC, secure cookies), build scripts, backup script, deployment runbook.
- **Outcome:** Release candidate + deployment guide; production deployment is planned separately as agreed.
- **Dependencies:** all previous sprints; Q30 (hosting decision).

### Later (not in v1, only if you want them)
Manual order creation / order editing (Q14) · payment status (Q15) · guest order tracking (Q16) · email password reset & notifications (Q20) · CSV bulk product import · A/L streams (Q2) · trilingual UI (Q9) · digital products (Q5) · discounts/coupons · online payment gateway.

---

## 10 – Testing Strategy & Deployment

### 1. Testing strategy

#### 1.1 Test levels & tools
| Level | Tool | Scope | Target |
|-------|------|-------|--------|
| Backend unit | JUnit 5 + Mockito | Services, policies (status transitions), message builder, validators, utils | Every business rule in [02 §5](#5-business-rules) |
| Backend web/security | `@WebMvcTest` + Spring Security Test (`@WithMockUser`, `csrf()`) | Controllers: validation errors, JSON shape, 401/403 per role | Every admin endpoint has a "customer gets 403" and "guest gets 401" test |
| Repository | `@DataJpaTest` + **Testcontainers MySQL** | Queries, Specifications, constraints (composite FK, CHECKs, unique) against real MySQL | Not H2: H2 doesn't behave like MySQL (CHECK rules, generated columns, FULLTEXT ngram, row locking) |
| Backend integration | `@SpringBootTest` + MockMvc/RestClient + Testcontainers | Full flows: place order → confirm → stock deducted → cancel → restored | Critical paths |
| Frontend unit/component | Vitest + React Testing Library | Utils (currency, phone), CartContext logic, QuantitySelector, CheckoutForm validation, ProtectedRoute | Logic-heavy components |
| API manual/exploratory | Swagger UI (springdoc) / Postman collection | Every endpoint during development | Collection kept in `docs/api/` |
| End-to-end (optional) | Playwright | Happy path: browse → cart → order; admin confirm | 3–5 scenarios before release |
| Manual | Checklists below | Responsive design, WhatsApp on real phones, admin usability with the owner | Each sprint demo |

If Docker isn't available (it isn't on this machine yet), repository/integration tests can point at a dedicated local `anftech_test` MySQL database instead of Testcontainers.

#### 1.2 Test areas from the brief
| Area | Key test cases |
|------|----------------|
| **Database** | Migrations run on an empty DB; composite FK rejects a unit from another subject/term; CHECKs reject negative price/stock; one cover image per product (service rule); Tamil/Sinhala text round-trips unchanged (utf8mb4); timestamps stored in UTC; order numbers unique under concurrent orders; unique offering; deleting an in-use grade fails; `line_total` computed; sample data loads |
| **Authentication** | Login success/failure; generic error message; lockout after 5 failures; logout invalidates session; session id changes on login; CSRF missing → 403; deactivated user can't log in; admin login rejects customer |
| **Admin permissions** | Matrix test over all `/api/admin/**` routes × {guest, customer, staff, super admin}; Staff blocked from settings/admin users; can't deactivate last Super Admin |
| **Product management** | Create with/without term/unit; unit mismatch → 422; slug uniqueness; image type/size/magic-byte validation; cover reassignment on delete; soft-deleted product hidden from public APIs and carts; optimistic-lock conflict → 409 |
| **Cart** | Add same product twice merges; qty bounds 1–99 and ≤ stock; guest cart persists reload; merge on login sums and caps; validate returns PRICE_CHANGED / QUANTITY_REDUCED / UNAVAILABLE |
| **WhatsApp ordering** | Server ignores client prices; insufficient stock → 409 with details; order number format & uniqueness under concurrent requests; message contains all required fields; special characters (Tamil/Sinhala, `&`, `#`, newlines) URL-encoded correctly; no WhatsApp number → order saved + fallback; rate limit; cart cleared; opens WhatsApp app on Android/iOS and WhatsApp Web on desktop |
| **Orders & inventory** | Allowed/forbidden transitions; confirm deducts once (even if skipping to Processing); cancel after confirm restores; two admins confirming simultaneously don't double-deduct; inventory history matches stock |
| **Responsive design** | 360×640, 390×844, 768×1024, 1024×768, 1366×768, 1920×1080; Chrome Android, Safari iOS, Edge/Chrome desktop; long Tamil/Sinhala names; no horizontal scroll; tables → cards on mobile |
| **Accessibility** | Keyboard-only run through browse → order; Lighthouse accessibility ≥ 90; contrast per [08 §2.3](#23-contrast-checks-wcag-21) |
| **Performance** | Lighthouse mobile performance ≥ 80 on Home & Materials; API p95 < 500 ms with 2,000 seeded products |

#### 1.3 Definition of done (per feature)
Code reviewed against this plan · backend tests for its rules and permissions · loading/empty/error states · works at 360 px and desktop · no console errors · API documented in Swagger · demoed.

### 2. Local development setup (target)

| Tool | Version | Status on this machine |
|------|---------|------------------------|
| Java (JDK) | 21 | `java` found; version to be confirmed in Sprint 0 |
| Maven | 3.9+ (or Maven Wrapper `mvnw`) | via wrapper |
| Node.js | 20 LTS or 22 LTS | `node` found |
| MySQL Server | **9.7 LTS** recommended (8.4 LTS also supported) | **Not installed yet.** Install with the MySQL Installer for Windows (Server + Workbench). The earlier PostgreSQL 19 install is no longer needed |
| MySQL Workbench / DBeaver | any | optional GUI |

Local database setup (run once in MySQL Workbench as `root`; choose your own password and never share it in chat):
```sql
CREATE DATABASE anftech_bookstore CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE anftech_test      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'anftech_app'@'localhost' IDENTIFIED BY 'CHOOSE_A_PASSWORD';
GRANT ALL PRIVILEGES ON anftech_bookstore.* TO 'anftech_app'@'localhost';
GRANT ALL PRIVILEGES ON anftech_test.*      TO 'anftech_app'@'localhost';
```
Backend connection (environment variables): `DB_URL=jdbc:mysql://localhost:3306/anftech_bookstore?connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true`, `DB_USERNAME=anftech_app`, `DB_PASSWORD=<your password>`.

### 3. Deployment options for a Sri Lankan small business

Prices are rough monthly figures from memory. **Verify current pricing before deciding**; they change often.

| Option | What | Approx. cost | Pros | Cons |
|--------|------|--------------|------|------|
| **A. Single VPS (recommended)** | One Linux VPS (2 vCPU / 2–4 GB RAM) in **Singapore or Mumbai** (close to Sri Lanka): Nginx (SPA + reverse proxy + HTTPS via Let's Encrypt) + Spring Boot JAR (systemd) + MySQL + images on disk | ≈ USD 5–15 (e.g. DigitalOcean, Vultr, Linode/Akamai, AWS Lightsail, Hetzner Singapore) | Cheapest for a full stack; same-origin cookies; full control; simple to reason about | You manage OS updates, backups, monitoring |
| B. Split managed services | Frontend on Netlify/Vercel/Cloudflare Pages (free tier), backend on Render/Railway/Fly.io, DB on a managed MySQL service (e.g. Aiven, Railway, DigitalOcean Managed MySQL) | ≈ USD 0–25 | Less server admin; free tiers for testing | Free tiers sleep/limit; **cross-site session cookies** need a custom domain with `api.` subdomain; images need separate storage; several dashboards |
| C. Local Sri Lankan hosting | Sri Lankan VPS provider | varies (LKR) | Local billing/support | Check Java/MySQL support and data-centre quality; often costlier per spec |

Recommendation: **Option A**, a single small VPS in Singapore/Mumbai, plus:
- Domain: `.lk` via the LK Domain Registry (or `.com`), with **Cloudflare free DNS/CDN** in front (caches images and static files, free SSL, DDoS protection).
- Daily `mysqldump --single-transaction` backups copied off-server (e.g. to a cheap object storage bucket or Google Drive via rclone), 14-day retention.
- Uptime monitoring with a free service (e.g. UptimeRobot).

#### 3.1 Production architecture (Option A)
```
Internet ─► Cloudflare (DNS, CDN, SSL) ─► VPS
                                          ├─ Nginx :443
                                          │   ├─ /            → /var/www/anftech (React build)
                                          │   ├─ /uploads/**  → /var/anftech/uploads (cached)
                                          │   └─ /api/**      → 127.0.0.1:8080
                                          ├─ Spring Boot (systemd, profile prod, -Xmx512m)
                                          └─ MySQL 9.7 LTS (localhost only) + nightly mysqldump
```

#### 3.2 Release process (later)
1. `npm run build` → upload `dist/`.
2. `mvn clean verify` (all tests) → upload JAR → `systemctl restart anftech`.
3. Flyway migrates the DB on start-up (backup taken first).
4. Smoke test: home loads, login, place a test order, confirm it in admin, cancel it.

Production deployment will be planned in detail separately, as you asked. The system is built for local development first.

---

## 11 – Risks & Technical Challenges

Likelihood/Impact: H = high, M = medium, L = low.

### 1. Business & product risks

| # | Risk | L | I | Mitigation |
|---|------|---|---|------------|
| R1 | **Catalogue structure doesn't fit real products** (term-less items, A/L streams, exam papers, multi-grade books) | H | H | Settle Q1–Q4 before Sprint 2; term & unit optional; schema allows adding streams later without breaking data |
| R2 | **Data-entry burden**: 3 mediums × 13 grades × many subjects × 3 terms × units is a lot of setup for a non-technical owner | H | M | Bulk subject assignment; cascading dropdowns; "duplicate product" action (could); CSV import as a later option; seed reference data |
| R3 | **Orders never completed on WhatsApp** (customer doesn't press Send), so Pending orders pile up | H | L | Orders don't reserve stock until Confirmed; dashboard flags Pending > 3 days; easy bulk cancel (could) |
| R4 | **Spam/fake orders** via the public order endpoint | M | M | Per-IP rate limit, input validation, max 50 lines × 99 qty, Nginx `limit_req` in prod; CAPTCHA only if abuse appears (it adds friction) |
| R5 | **Stock goes out of sync** with the physical shelf (walk-in sales, misprints) | M | M | Inventory adjustments with mandatory reason; history per product; low-stock alerts |
| R6 | **Scope creep** (payments, delivery fees, editing orders, notifications) | M | M | Explicit "Later" list in the roadmap; changes go through the open-questions log |
| R7 | **Owner unavailable** for decisions or content (logo files, WhatsApp number, About text) | M | M | Defaults for every question; placeholders; blocking items flagged per sprint |

### 2. Technical risks

| # | Risk / challenge | L | I | Mitigation |
|---|------------------|---|---|------------|
| T1 | **WhatsApp hand-off fails**: pop-up blockers, in-app browsers (Facebook/Instagram), desktop without WhatsApp, very long messages | M | H | Navigate in the same tab or use a user-tapped button, not `window.open` after `await`; always show a visible "Continue on WhatsApp" button + "copy message" fallback + shop phone; keep messages compact (URL < ~4,000 chars; truncate descriptions, never items); test on real Android/iOS devices |
| T2 | **Session cookies + CSRF across origins** (Vite :5173 vs Spring :8080, or split hosting) | M | H | Same-origin everywhere (Vite proxy in dev, Nginx in prod); `SameSite=Lax`; CSRF cookie token wired into Axios; avoid split-domain hosting unless using `api.` subdomain |
| T3 | **Race conditions on stock** (two admins confirming, concurrent orders) | L | H | Row locks (`SELECT … FOR UPDATE`) in ordered sequence during deduction; `@Version` on orders/products; DB CHECK `stock_quantity >= 0` as last line of defence; integration tests with concurrent threads |
| T4 | **Tamil/Sinhala rendering & search**: missing glyphs, broken conjuncts, FULLTEXT search with non-Latin scripts | M | M | Noto Sans Tamil/Sinhala fonts; `utf8mb4` everywhere (database, tables, JDBC); FULLTEXT with the **ngram** parser; test search with real Tamil/Sinhala names in Sprint 4; fall back to `LIKE '%…%'` if results are poor |
| T5 | **Image weight** slows mobile users on 4G | H | M | Upload limit 5 MB; resize to max 1200 px and create 400 px thumbnails on upload (Java ImageIO / Thumbnailator, to approve); `loading="lazy"`; long-cache headers; Cloudflare CDN |
| T6 | **SEO of a client-side SPA** (search engines may index product pages poorly) | M | M | Readable URLs, `document.title`/meta per page, sitemap.xml generated by the backend, pre-rendering of key pages later if needed. SSR would require changing the stack, so it's out of scope |
| T7 | **Session loss on server restart** (in-memory HttpSession) | M | L | Spring Session JDBC (MySQL) in production; admins simply re-login in dev |
| T8 | **Insecure file uploads** (malicious files, path traversal) | L | H | Check magic bytes, whitelist JPG/PNG/WebP, random file names, store outside web root of the app code, serve with correct `Content-Type` and `X-Content-Type-Options: nosniff`, never execute |
| T9 | **Spring Boot / Tailwind version mismatch with Gen-Z project** makes code reuse harder (e.g. Spring Boot 4 / Security 7 API changes, Tailwind v3 vs v4 config) | M | M | Use the latest Spring Boot 4.x (3.5.x left free support in June 2026). If Gen-Z is on Boot 3, reuse its ideas but adapt the code (Spring Security 7, Jackson 3) rather than downgrading |
| T10 | **No local MySQL/Docker yet** blocks Sprint 0 and Testcontainers | H | L | Install MySQL 9.7 LTS first; use the local `anftech_test` DB if Docker isn't installed |
| T11 | **Order-number contention**: the `number_sequences` row stays locked until each order transaction commits | L | L | Order creation is short and volumes are low, so the wait is negligible; numbers stay unique and gap-free |
| T12 | **Data loss** on a single VPS | L | H | Nightly off-site `mysqldump` + uploads backup; tested restore procedure |
| T13 | **Privacy**: storing customer names, phones, addresses | M | M | Admin-only access; HTTPS; no personal data in logs or URLs; minimal fields; consider a simple privacy notice on the checkout page (Sri Lanka's Personal Data Protection Act No. 9 of 2022) |
| T14 | **MySQL feature gaps vs. the original PostgreSQL design**: no partial unique indexes, no time-zone column type, no sequences, CHECK/foreign-key restrictions | M | M | Service-layer rules for "one cover" / "one default address"; UTC `DATETIME(6)` with UTC JDBC session; `number_sequences` table; integration tests against real MySQL (never H2) cover each of these |

---

## Appendix A – database/schema.sql

```sql
-- =============================================================================
-- ANF TECH Online Bookstore – MySQL schema
-- Version : 0.2 (MySQL edition, 26 Nov 2026)
-- Target  : MySQL 9.7 LTS (8.4 LTS also supported) · InnoDB · utf8mb4
-- In the project this file becomes Flyway migration:
--   anftech-backend/src/main/resources/db/migration/V1__init_schema.sql
-- Conventions
--   * snake_case, plural table names, BIGINT AUTO_INCREMENT primary keys
--   * DATETIME(6) for all timestamps, always stored in UTC
--     (JDBC: connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true,
--      Hibernate: hibernate.jdbc.time_zone=UTC); displayed in Asia/Colombo
--   * DECIMAL(10,2) for money (LKR) – never FLOAT/DOUBLE
--   * Status / type columns: VARCHAR + CHECK, mapped to Java enums (EnumType.STRING)
--   * Character set utf8mb4 / collation utf8mb4_0900_ai_ci (MySQL 8+ default):
--     stores Tamil & Sinhala; comparisons are case-insensitive
--   * InnoDB creates an index for every foreign key automatically
--   * MySQL has no partial unique indexes: "one cover image per product" and
--     "one default address per customer" are enforced in the service layer
-- =============================================================================

SET NAMES utf8mb4;

-- -----------------------------------------------------------------------------
-- 1. Security: roles, users, customer addresses
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL,                 -- CUSTOMER | STAFF | SUPER_ADMIN
    name        VARCHAR(60)  NOT NULL,
    description VARCHAR(255),
    CONSTRAINT uq_roles_code UNIQUE (code)
) ENGINE = InnoDB;

CREATE TABLE users (
    id                    BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    role_id               BIGINT       NOT NULL,
    full_name             VARCHAR(120) NOT NULL,
    email                 VARCHAR(160) NOT NULL,      -- unique, case-insensitive via collation
    phone                 VARCHAR(20),                -- normalised +947XXXXXXXX
    password_hash         VARCHAR(100) NOT NULL,      -- BCrypt
    is_active             BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_login_attempts INT          NOT NULL DEFAULT 0,
    locked_until          DATETIME(6),
    last_login_at         DATETIME(6),
    created_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT fk_users_role  FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE = InnoDB;

CREATE TABLE customer_addresses (
    id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT       NOT NULL,
    recipient_name VARCHAR(120) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    address_line1  VARCHAR(200) NOT NULL,
    address_line2  VARCHAR(200),
    city           VARCHAR(100) NOT NULL,
    district       VARCHAR(50)  NOT NULL,             -- validated against 25 districts in backend
    is_default     BOOLEAN      NOT NULL DEFAULT FALSE, -- max one per user (service layer)
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 2. Catalogue taxonomy: languages, grades, subjects, subject_offerings, terms, units
-- -----------------------------------------------------------------------------
CREATE TABLE languages (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(60)  NOT NULL,              -- 'Tamil Medium'
    native_name   VARCHAR(60),                        -- 'தமிழ் மொழிமூலம்'
    slug          VARCHAR(80)  NOT NULL,              -- 'tamil'
    description   VARCHAR(255),
    image_path    VARCHAR(255),
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_languages_name UNIQUE (name),
    CONSTRAINT uq_languages_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE grades (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(40)  NOT NULL,              -- 'Grade 10'
    slug          VARCHAR(60)  NOT NULL,              -- 'grade-10'
    description   VARCHAR(255),
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_grades_name UNIQUE (name),
    CONSTRAINT uq_grades_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE subjects (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,              -- master name, e.g. 'Mathematics'
    slug          VARCHAR(120) NOT NULL,
    description   VARCHAR(255),
    image_path    VARCHAR(255),
    is_popular    BOOLEAN      NOT NULL DEFAULT FALSE, -- homepage "Popular Categories"
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_subjects_name UNIQUE (name),
    CONSTRAINT uq_subjects_slug UNIQUE (slug)
) ENGINE = InnoDB;

-- "Subject X is offered for Grade Y in Medium Z"
CREATE TABLE subject_offerings (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    language_id   BIGINT       NOT NULL,
    grade_id      BIGINT       NOT NULL,
    subject_id    BIGINT       NOT NULL,
    local_name    VARCHAR(100),                       -- optional name in medium's script, e.g. 'கணிதம்'
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_subject_offerings UNIQUE (language_id, grade_id, subject_id),
    CONSTRAINT fk_subject_offerings_language FOREIGN KEY (language_id) REFERENCES languages (id),
    CONSTRAINT fk_subject_offerings_grade    FOREIGN KEY (grade_id)    REFERENCES grades (id),
    CONSTRAINT fk_subject_offerings_subject  FOREIGN KEY (subject_id)  REFERENCES subjects (id)
) ENGINE = InnoDB;

CREATE TABLE terms (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(40)  NOT NULL,              -- '1st Term'
    slug          VARCHAR(60)  NOT NULL,              -- 'term-1'
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_terms_name UNIQUE (name),
    CONSTRAINT uq_terms_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE units (
    id                  BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    subject_offering_id BIGINT       NOT NULL,
    term_id             BIGINT       NOT NULL,
    unit_number         SMALLINT     NOT NULL,
    title               VARCHAR(150) NOT NULL,        -- 'Unit 01 – <topic>'
    description         VARCHAR(500),
    display_order       INT          NOT NULL DEFAULT 0,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_units_number   CHECK (unit_number > 0),
    CONSTRAINT uq_units_number   UNIQUE (subject_offering_id, term_id, unit_number),
    -- target of the composite FK from products (guarantees unit matches offering + term)
    CONSTRAINT uq_units_scope    UNIQUE (id, subject_offering_id, term_id),
    CONSTRAINT fk_units_offering FOREIGN KEY (subject_offering_id) REFERENCES subject_offerings (id),
    CONSTRAINT fk_units_term     FOREIGN KEY (term_id) REFERENCES terms (id)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 3. Products
-- -----------------------------------------------------------------------------
CREATE TABLE product_types (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code          VARCHAR(40)  NOT NULL,              -- 'MODEL_PAPER'
    name          VARCHAR(80)  NOT NULL,              -- 'Model Paper'
    slug          VARCHAR(80)  NOT NULL,              -- 'model-paper' (URL filter)
    category      VARCHAR(10)  NOT NULL,
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_product_types_code UNIQUE (code),
    CONSTRAINT uq_product_types_name UNIQUE (name),
    CONSTRAINT uq_product_types_slug UNIQUE (slug),
    CONSTRAINT ck_product_types_category CHECK (category IN ('BOOK', 'PAPER', 'OTHER'))
) ENGINE = InnoDB;

CREATE TABLE products (
    id                  BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_type_id     BIGINT        NOT NULL,
    subject_offering_id BIGINT        NOT NULL,
    term_id             BIGINT        NULL,           -- NULL = all terms / general
    unit_id             BIGINT        NULL,           -- NULL = not unit-specific
    name                VARCHAR(200)  NOT NULL,
    slug                VARCHAR(220)  NOT NULL,
    author              VARCHAR(150),
    publisher           VARCHAR(150),
    short_description   VARCHAR(300),
    description         TEXT,
    price               DECIMAL(10,2) NOT NULL,
    stock_quantity      INT           NOT NULL DEFAULT 0,
    low_stock_threshold INT           NOT NULL DEFAULT 5,
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    is_featured         BOOLEAN       NOT NULL DEFAULT FALSE,
    version             BIGINT        NOT NULL DEFAULT 0,          -- optimistic locking (@Version)
    created_by          BIGINT        NULL,
    created_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at          DATETIME(6)   NULL,                        -- soft delete
    CONSTRAINT uq_products_slug             UNIQUE (slug),
    CONSTRAINT ck_products_price            CHECK (price >= 0),
    CONSTRAINT ck_products_stock            CHECK (stock_quantity >= 0),
    CONSTRAINT ck_products_threshold        CHECK (low_stock_threshold >= 0),
    CONSTRAINT ck_products_unit_needs_term  CHECK (unit_id IS NULL OR term_id IS NOT NULL),
    CONSTRAINT fk_products_type     FOREIGN KEY (product_type_id)     REFERENCES product_types (id),
    CONSTRAINT fk_products_offering FOREIGN KEY (subject_offering_id) REFERENCES subject_offerings (id),
    CONSTRAINT fk_products_term     FOREIGN KEY (term_id)             REFERENCES terms (id),
    -- InnoDB skips this check when unit_id is NULL (product not tied to a unit)
    CONSTRAINT fk_products_unit_scope FOREIGN KEY (unit_id, subject_offering_id, term_id)
        REFERENCES units (id, subject_offering_id, term_id),
    CONSTRAINT fk_products_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    -- Browsing: offering + term (+ unit), live products
    INDEX ix_products_browse   (subject_offering_id, term_id, unit_id, is_active, deleted_at),
    -- Homepage sections
    INDEX ix_products_new      (is_active, deleted_at, created_at),
    INDEX ix_products_featured (is_featured, is_active, deleted_at, created_at),
    -- Low-stock / out-of-stock lists
    INDEX ix_products_stock    (deleted_at, stock_quantity),
    -- Search: MATCH(name, author, publisher) AGAINST (? IN BOOLEAN MODE)
    -- ngram parser works for Tamil/Sinhala as well as English; verify in Sprint 4
    FULLTEXT INDEX ft_products_search (name, author, publisher) WITH PARSER ngram
) ENGINE = InnoDB;

CREATE TABLE product_images (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id    BIGINT       NOT NULL,
    file_path     VARCHAR(255) NOT NULL,              -- 'products/42/9f1c…e2.webp'
    alt_text      VARCHAR(200),
    is_cover      BOOLEAN      NOT NULL DEFAULT FALSE, -- max one per product (service layer)
    display_order INT          NOT NULL DEFAULT 0,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    INDEX ix_product_images_product (product_id, display_order)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 4. Carts (registered customers only; guests keep their cart in localStorage)
-- -----------------------------------------------------------------------------
CREATE TABLE carts (
    id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_carts_user UNIQUE (user_id),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE cart_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cart_id    BIGINT      NOT NULL,
    product_id BIGINT      NOT NULL,
    quantity   INT         NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    -- no price column: the cart always shows the current product price
    CONSTRAINT ck_cart_items_quantity CHECK (quantity BETWEEN 1 AND 99),
    CONSTRAINT uq_cart_items_product  UNIQUE (cart_id, product_id),
    CONSTRAINT fk_cart_items_cart     FOREIGN KEY (cart_id)    REFERENCES carts (id)    ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product  FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 5. Orders
-- -----------------------------------------------------------------------------
-- MySQL has no sequences. Order numbers (ANF-2026-000124) come from this table:
--   UPDATE number_sequences SET seq_value = LAST_INSERT_ID(seq_value + 1)
--    WHERE name = 'ORDER_NUMBER';
--   SELECT LAST_INSERT_ID();
-- run inside the order transaction (atomic; rolled back together with a failed order).
CREATE TABLE number_sequences (
    name       VARCHAR(40) NOT NULL PRIMARY KEY,
    seq_value BIGINT      NOT NULL DEFAULT 0
) ENGINE = InnoDB;

INSERT INTO number_sequences (name, seq_value) VALUES ('ORDER_NUMBER', 0);

CREATE TABLE orders (
    id                BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_number      VARCHAR(30)   NOT NULL,
    user_id           BIGINT        NULL,             -- NULL = guest
    -- customer & delivery snapshot (as entered at checkout; historical record)
    customer_name     VARCHAR(120)  NOT NULL,
    customer_phone    VARCHAR(20)   NOT NULL,
    customer_whatsapp VARCHAR(20),
    customer_email    VARCHAR(160),
    address_line1     VARCHAR(200)  NOT NULL,
    address_line2     VARCHAR(200),
    city              VARCHAR(100)  NOT NULL,
    district          VARCHAR(50)   NOT NULL,
    customer_note     VARCHAR(500),
    status            VARCHAR(30)   NOT NULL DEFAULT 'PENDING',
    total_amount      DECIMAL(12,2) NOT NULL,
    stock_deducted    BOOLEAN       NOT NULL DEFAULT FALSE,
    admin_note        TEXT,
    version           BIGINT        NOT NULL DEFAULT 0,
    created_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    confirmed_at      DATETIME(6),
    delivered_at      DATETIME(6),
    cancelled_at      DATETIME(6),
    CONSTRAINT uq_orders_number UNIQUE (order_number),
    CONSTRAINT ck_orders_status CHECK (status IN ('PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING',
                                                  'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT ck_orders_total  CHECK (total_amount >= 0),
    CONSTRAINT fk_orders_user   FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    INDEX ix_orders_status_created (status, created_at),
    INDEX ix_orders_created        (created_at),
    INDEX ix_orders_phone          (customer_phone)
) ENGINE = InnoDB;

CREATE TABLE order_items (
    id           BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id     BIGINT        NOT NULL,
    product_id   BIGINT        NOT NULL,
    product_name VARCHAR(200)  NOT NULL,              -- snapshot
    unit_price   DECIMAL(10,2) NOT NULL,              -- snapshot
    quantity     INT           NOT NULL,
    line_total   DECIMAL(12,2) AS (unit_price * quantity) STORED,  -- generated, read-only
    CONSTRAINT ck_order_items_price    CHECK (unit_price >= 0),
    CONSTRAINT ck_order_items_quantity CHECK (quantity BETWEEN 1 AND 99),
    CONSTRAINT uq_order_items_product  UNIQUE (order_id, product_id),
    CONSTRAINT fk_order_items_order    FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product  FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE = InnoDB;

CREATE TABLE order_status_history (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT       NOT NULL,
    from_status VARCHAR(30),                          -- NULL for the initial PENDING row
    to_status   VARCHAR(30)  NOT NULL,
    note        VARCHAR(500),
    changed_by  BIGINT       NULL,                    -- NULL = customer/system
    changed_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_status_history_user  FOREIGN KEY (changed_by) REFERENCES users (id)  ON DELETE SET NULL,
    INDEX ix_order_status_history_order (order_id, changed_at)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 6. Inventory audit trail
-- -----------------------------------------------------------------------------
CREATE TABLE inventory_transactions (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id       BIGINT       NOT NULL,
    transaction_type VARCHAR(30)  NOT NULL,
    quantity_change  INT          NOT NULL,
    quantity_after   INT          NOT NULL,
    order_id         BIGINT       NULL,
    note             VARCHAR(500),
    created_by       BIGINT       NULL,
    created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_inventory_tx_type   CHECK (transaction_type IN ('INITIAL_STOCK', 'RESTOCK', 'ADJUSTMENT',
                                                                  'ORDER_DEDUCTION', 'ORDER_RESTORE')),
    CONSTRAINT ck_inventory_tx_change CHECK (quantity_change <> 0),
    CONSTRAINT ck_inventory_tx_after  CHECK (quantity_after >= 0),
    CONSTRAINT fk_inventory_tx_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT fk_inventory_tx_order   FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE SET NULL,
    CONSTRAINT fk_inventory_tx_user    FOREIGN KEY (created_by) REFERENCES users (id)  ON DELETE SET NULL,
    INDEX ix_inventory_tx_product (product_id, created_at)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 7. Website settings (key/value; allowed keys enforced by backend enum)
-- -----------------------------------------------------------------------------
CREATE TABLE website_settings (
    setting_key   VARCHAR(80)  NOT NULL PRIMARY KEY,  -- 'contact.whatsapp_number'
    setting_value TEXT,
    value_type    VARCHAR(20)  NOT NULL DEFAULT 'TEXT',
    group_name    VARCHAR(40)  NOT NULL,              -- tab in the Settings page
    is_public     BOOLEAN      NOT NULL DEFAULT TRUE, -- exposed via /api/settings/public
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    updated_by    BIGINT       NULL,
    CONSTRAINT ck_website_settings_type CHECK (value_type IN ('TEXT', 'LONG_TEXT', 'PHONE', 'EMAIL', 'URL',
                                                              'IMAGE', 'NUMBER', 'BOOLEAN')),
    CONSTRAINT fk_website_settings_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- Production only (if Spring Session JDBC is adopted): Spring creates
-- SPRING_SESSION / SPRING_SESSION_ATTRIBUTES from its own schema-mysql.sql.
```

---

## Appendix B – database/sample-data.sql

```sql
-- =============================================================================
-- ANF TECH Online Bookstore – seed & sample data (MySQL edition)
-- Run after schema.sql.
-- PART A = reference data needed in every environment
--          (Flyway: V2__reference_data.sql)
-- PART B = SAMPLE data for local development/testing only – NOT real products
--          (loaded only with the 'dev' profile, e.g. db/dev-data/)
-- No admin account is inserted here: the first SUPER_ADMIN is created at
-- application start-up from environment variables (ANF_ADMIN_EMAIL /
-- ANF_ADMIN_PASSWORD) so no password hash is ever committed to Git.
-- Requires MySQL 8.0.19+ (recursive CTEs, CHECK constraints); target 9.7 LTS.
-- =============================================================================

SET NAMES utf8mb4;

-- =============================== PART A ======================================
INSERT INTO roles (code, name, description) VALUES
  ('CUSTOMER',    'Customer',    'Registered website customer'),
  ('STAFF',       'Staff',       'Manages catalogue, products, inventory and orders'),
  ('SUPER_ADMIN', 'Super Admin', 'Full access including admin users and website settings');

INSERT INTO languages (name, native_name, slug, display_order) VALUES
  ('Tamil Medium',   'தமிழ் மொழிமூலம்',   'tamil',   1),
  ('Sinhala Medium', 'සිංහල මාධ්‍ය',      'sinhala', 2),
  ('English Medium', 'English Medium',   'english', 3);

-- Grade 01 … Grade 13
INSERT INTO grades (name, slug, display_order)
WITH RECURSIVE seq (n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 13
)
SELECT CONCAT('Grade ', LPAD(n, 2, '0')), CONCAT('grade-', LPAD(n, 2, '0')), n
FROM seq;

INSERT INTO terms (name, slug, display_order) VALUES
  ('1st Term', 'term-1', 1),
  ('2nd Term', 'term-2', 2),
  ('3rd Term', 'term-3', 3);

INSERT INTO product_types (code, name, slug, category, display_order) VALUES
  ('BOOK',           'Book',           'book',           'BOOK',  1),
  ('WORKBOOK',       'Workbook',       'workbook',       'BOOK',  2),
  ('MODEL_PAPER',    'Model Paper',    'model-paper',    'PAPER', 3),
  ('PAST_PAPER',     'Past Paper',     'past-paper',     'PAPER', 4),
  ('REVISION_PAPER', 'Revision Paper', 'revision-paper', 'PAPER', 5),
  ('OTHER',          'Other Material', 'other',          'OTHER', 6);

-- Placeholders only – the owner fills these in from Admin › Settings.
INSERT INTO website_settings (setting_key, setting_value, value_type, group_name, is_public) VALUES
  ('business.name',                        'ANF TECH', 'TEXT',      'BUSINESS', TRUE),
  ('business.tagline',                     NULL,       'TEXT',      'BUSINESS', TRUE),
  ('contact.whatsapp_number',              NULL,       'PHONE',     'WHATSAPP', TRUE),
  ('contact.phone',                        NULL,       'PHONE',     'BUSINESS', TRUE),
  ('contact.email',                        NULL,       'EMAIL',     'BUSINESS', TRUE),
  ('contact.address',                      NULL,       'LONG_TEXT', 'BUSINESS', TRUE),
  ('contact.map_embed_url',                NULL,       'URL',       'BUSINESS', TRUE),
  ('social.facebook',                      NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.instagram',                     NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.tiktok',                        NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.youtube',                       NULL,       'URL',       'SOCIAL',   TRUE),
  ('home.hero_title',                      NULL,       'TEXT',      'HOMEPAGE', TRUE),
  ('home.hero_subtitle',                   NULL,       'LONG_TEXT', 'HOMEPAGE', TRUE),
  ('home.hero_image',                      NULL,       'IMAGE',     'HOMEPAGE', TRUE),
  ('home.hero_button_text',                'Browse Books', 'TEXT',  'HOMEPAGE', TRUE),
  ('about.content',                        NULL,       'LONG_TEXT', 'ABOUT',    TRUE),
  ('seo.meta_description',                 NULL,       'LONG_TEXT', 'SEO',      TRUE),
  ('order.whatsapp_footer_note',           'Delivery charges and payment will be confirmed via WhatsApp.', 'LONG_TEXT', 'WHATSAPP', TRUE),
  ('inventory.default_low_stock_threshold','5',        'NUMBER',    'INVENTORY', FALSE);

-- =============================== PART B (SAMPLE) =============================
INSERT INTO subjects (name, slug, is_popular, display_order) VALUES
  ('Mathematics', 'mathematics', TRUE,  1),
  ('Science',     'science',     TRUE,  2),
  ('English',     'english',     TRUE,  3),
  ('Tamil',       'tamil',       FALSE, 4),
  ('Sinhala',     'sinhala',     FALSE, 5),
  ('History',     'history',     FALSE, 6);

-- Mathematics, Science, English, History for Grades 10 & 11 in every medium
INSERT INTO subject_offerings (language_id, grade_id, subject_id, display_order)
SELECT l.id, g.id, s.id, s.display_order
FROM languages l
CROSS JOIN grades g
CROSS JOIN subjects s
WHERE g.slug IN ('grade-10', 'grade-11')
  AND s.slug IN ('mathematics', 'science', 'english', 'history');

-- First-language subject per medium
INSERT INTO subject_offerings (language_id, grade_id, subject_id, display_order)
SELECT l.id, g.id, s.id, s.display_order
FROM languages l
JOIN subjects s ON (l.slug = 'tamil' AND s.slug = 'tamil') OR (l.slug = 'sinhala' AND s.slug = 'sinhala')
CROSS JOIN grades g
WHERE g.slug IN ('grade-10', 'grade-11');

-- Optional local-script names
UPDATE subject_offerings so
JOIN languages l ON l.id = so.language_id
JOIN subjects s  ON s.id = so.subject_id
SET so.local_name = 'கணிதம்'
WHERE l.slug = 'tamil' AND s.slug = 'mathematics';

UPDATE subject_offerings so
JOIN languages l ON l.id = so.language_id
JOIN subjects s  ON s.id = so.subject_id
SET so.local_name = 'ගණිතය'
WHERE l.slug = 'sinhala' AND s.slug = 'mathematics';

-- Units 1–3 for every Grade 10 Mathematics/Science offering in the 1st Term
INSERT INTO units (subject_offering_id, term_id, unit_number, title, display_order)
WITH RECURSIVE seq (n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 3
)
SELECT so.id, t.id, seq.n, CONCAT('Unit ', LPAD(seq.n, 2, '0')), seq.n
FROM subject_offerings so
JOIN grades g   ON g.id = so.grade_id AND g.slug = 'grade-10'
JOIN subjects s ON s.id = so.subject_id AND s.slug IN ('mathematics', 'science')
JOIN terms t    ON t.slug = 'term-1'
CROSS JOIN seq;

-- Sample products (names/prices are illustrative only)
INSERT INTO products (product_type_id, subject_offering_id, term_id, unit_id, name, slug,
                      author, publisher, short_description, description,
                      price, stock_quantity, is_featured)
SELECT pt.id, so.id, t.id, u.id, v.name, v.slug, v.author, v.publisher,
       v.short_desc, v.short_desc, v.price, v.stock, v.featured
FROM (
  SELECT 'MODEL_PAPER' AS type_code, 'tamil' AS lang, 'grade-10' AS grade, 'mathematics' AS subject,
         'term-1' AS term, 1 AS unit_no,
         'Grade 10 Mathematics – Unit 01 Practice Papers (Tamil Medium)' AS name,
         'g10-maths-t1-u01-practice-papers-tamil' AS slug,
         'Sample Author' AS author, 'Sample Publisher' AS publisher,
         'Sample unit practice papers.' AS short_desc, 350.00 AS price, 40 AS stock, TRUE AS featured
  UNION ALL SELECT 'MODEL_PAPER', 'tamil', 'grade-10', 'mathematics', 'term-1', 2,
         'Grade 10 Mathematics – Unit 02 Practice Papers (Tamil Medium)', 'g10-maths-t1-u02-practice-papers-tamil',
         'Sample Author', 'Sample Publisher', 'Sample unit practice papers.', 350.00, 3, FALSE
  UNION ALL SELECT 'REVISION_PAPER', 'tamil', 'grade-10', 'mathematics', 'term-1', NULL,
         'Grade 10 Mathematics – 1st Term Revision Pack (Tamil Medium)', 'g10-maths-t1-revision-pack-tamil',
         NULL, 'Sample Publisher', 'Sample term revision pack.', 600.00, 25, TRUE
  UNION ALL SELECT 'BOOK', 'tamil', 'grade-10', 'science', 'term-1', 1,
         'Grade 10 Science – Unit 01 Study Guide (Tamil Medium)', 'g10-science-t1-u01-study-guide-tamil',
         'Sample Author', 'Sample Publisher', 'Sample study guide.', 850.00, 12, FALSE
  UNION ALL SELECT 'PAST_PAPER', 'tamil', 'grade-11', 'mathematics', NULL, NULL,
         'G.C.E. O/L Mathematics Past Papers Collection (Tamil Medium)', 'ol-maths-past-papers-tamil',
         NULL, 'Sample Publisher', 'Sample past-paper collection (all terms).', 950.00, 0, FALSE
  UNION ALL SELECT 'MODEL_PAPER', 'sinhala', 'grade-10', 'mathematics', 'term-1', 1,
         'Grade 10 Mathematics – Unit 01 Practice Papers (Sinhala Medium)', 'g10-maths-t1-u01-practice-papers-sinhala',
         'Sample Author', 'Sample Publisher', 'Sample unit practice papers.', 350.00, 30, FALSE
  UNION ALL SELECT 'BOOK', 'english', 'grade-10', 'science', 'term-1', NULL,
         'Grade 10 Science – 1st Term Workbook (English Medium)', 'g10-science-t1-workbook-english',
         'Sample Author', 'Sample Publisher', 'Sample workbook.', 700.00, 18, TRUE
) AS v
JOIN product_types pt     ON pt.code = v.type_code
JOIN languages l          ON l.slug = v.lang
JOIN grades g             ON g.slug = v.grade
JOIN subjects s           ON s.slug = v.subject
JOIN subject_offerings so ON so.language_id = l.id AND so.grade_id = g.id AND so.subject_id = s.id
LEFT JOIN terms t         ON t.slug = v.term
LEFT JOIN units u         ON u.subject_offering_id = so.id AND u.term_id = t.id AND u.unit_number = v.unit_no;

INSERT INTO inventory_transactions (product_id, transaction_type, quantity_change, quantity_after, note)
SELECT id, 'INITIAL_STOCK', stock_quantity, stock_quantity, 'Sample data'
FROM products
WHERE stock_quantity > 0;

-- One sample guest order (PENDING)
INSERT INTO orders (order_number, customer_name, customer_phone, address_line1, city, district, status, total_amount)
VALUES ('ANF-2026-000001', 'Sample Customer', '+94770000000', 'No. 1, Sample Road', 'Colombo', 'Colombo', 'PENDING', 0);

UPDATE number_sequences SET seq_value = 1 WHERE name = 'ORDER_NUMBER';

INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
SELECT o.id, p.id, p.name, p.price, 2
FROM orders o
JOIN products p ON p.slug IN ('g10-maths-t1-u01-practice-papers-tamil', 'g10-maths-t1-revision-pack-tamil')
WHERE o.order_number = 'ANF-2026-000001';

UPDATE orders o
SET o.total_amount = (SELECT COALESCE(SUM(oi.line_total), 0) FROM order_items oi WHERE oi.order_id = o.id)
WHERE o.order_number = 'ANF-2026-000001';

INSERT INTO order_status_history (order_id, from_status, to_status, note)
SELECT id, NULL, 'PENDING', 'Order placed on website' FROM orders WHERE order_number = 'ANF-2026-000001';
```
