# Handover — JSW Monitoring Platform

> เอกสารส่งมอบงานสำหรับคนที่มารับช่วงต่อ (เขียน 15 ต.ค. 2026 อัปเดตล่าสุด 19 ต.ค. 2026 ก่อนจบฝึกงาน 30 ต.ค. 2026)
> ครอบคลุม repo นี้ (Dashboard / "App 2") เป็นหลัก และมีส่วนสั้น ๆ เรื่อง repo KOL ("App 1") ท้ายเอกสาร

## สารบัญ

1. [ภาพรวมระบบ](#1-ภาพรวมระบบ)
2. [เริ่มต้นรันโปรเจกต์](#2-เริ่มต้นรันโปรเจกต์)
3. [Git workflow และ branch](#3-git-workflow-และ-branch)
4. [โครงสร้างโค้ด](#4-โครงสร้างโค้ด)
5. [Login / Auth](#5-login--auth)
6. [หน้าต่าง ๆ และ API ที่ใช้](#6-หน้าต่าง-ๆ-และ-api-ที่ใช้)
7. [ฟอร์มเพิ่ม/แก้ไขที่ปิดไว้ (เก็บไว้ใช้ในอนาคต)](#7-ฟอร์มเพิ่มแก้ไขที่ปิดไว้-เก็บไว้ใช้ในอนาคต)
8. [การตัดสินใจที่ตั้งใจไว้ (ไม่ใช่บั๊ก)](#8-การตัดสินใจที่ตั้งใจไว้-ไม่ใช่บั๊ก)
9. [ปัญหาที่รู้แล้ว และงานที่ค้าง](#9-ปัญหาที่รู้แล้ว-และงานที่ค้าง)
10. [ทิศทางในอนาคต](#10-ทิศทางในอนาคต)
11. [UI conventions](#11-ui-conventions)
12. [Animation และลูกเล่น](#12-animation-และลูกเล่น)
13. [Figma](#13-figma)
14. [Repo KOL (App 1)](#14-repo-kol-app-1)

---

## 1. ภาพรวมระบบ

Dashboard ภายในของ JSW สำหรับดูยอดขาย, live, content, KOL และแคมเปญของแต่ละแบรนด์ ตอนนี้มีเฉพาะแผนก **Marketing** ที่ใช้งานได้ แผนกอื่น (FDA, Import, BD, Accounting, HR, Sales, Operations, Warehouse) เลือกได้จาก sidebar แต่จะเจอหน้า "Coming soon" (`src/app/routes/$department/index.tsx` → `UnderConstruction` ใน `src/shared/ui/`)

### ระบบที่เกี่ยวข้อง

| ระบบ | Port (local) | หน้าที่ |
|---|---|---|
| **Dashboard (repo นี้, "App 2")** | `5175` | Frontend — `github.com/Frank-137/jsw-dashboard-frontend` |
| **jsw-sales-ops/core** | `4000` | Backend ของ Dashboard (`VITE_API_BASE_URL`) ทุก API ข้อมูลอยู่ที่นี่ รวมถึง Excel importer |
| **Django auth backend** | `8000` | Login, OAuth (PKCE), สมัครสมาชิก — ใช้ร่วมกับ App 1 |
| **KOL tool ("App 1")** | `5173` | อีกเว็บหนึ่ง (`swift-dynamics/jsw-kol-frontend`) ใช้ auth backend ตัวเดียวกัน |

- **Database ใช้ร่วมกัน:** Dashboard กับอีกเว็บหนึ่งชี้ไปที่ database ชุดเดียวกัน (เริ่มจากตาราง Brands) แก้ข้อมูลฝั่งหนึ่งแล้วอีกฝั่งเห็นทันที ไม่ต้องมี sync job / webhook
- **App 1 กับ App 2 แยกกันสมบูรณ์:** เป็น OAuth client คนละตัว logout ฝั่งหนึ่งไม่ทำให้อีกฝั่ง logout (ตั้งใจไว้ ดูข้อ 8)

### Tech stack

React 19 + TypeScript, TanStack Start (SPA mode) บน Vite, TanStack Router / Query, Tailwind CSS v4 + shadcn + Base UI, axios, Zod, Oxlint — รายละเอียดใน `README.md`

---

## 2. เริ่มต้นรันโปรเจกต์

```bash
pnpm install
cp .env.example .env   # แล้วกรอกค่าตามตารางด้านล่าง
pnpm dev               # http://localhost:5175
```

- **Port 5175 ห้ามเปลี่ยน** — ตั้ง `strictPort: true` ใน `vite.config.ts` และ redirect URI ที่ลงทะเบียนไว้กับ Django คือ `http://localhost:5175/auth/callback` ถ้าเปลี่ยน port จะ login ไม่ได้
- ต้องรัน backend `jsw-sales-ops/core` (port 4000) และ Django auth (port 8000) ด้วย ไม่งั้นหน้าเว็บจะ login ไม่ได้ / ไม่มีข้อมูล
- คำสั่งอื่น: `pnpm build` (type-check + build), `pnpm lint` (Oxlint), `pnpm preview`
- **ยังไม่มีเทสต์อัตโนมัติ** ทุกการแก้ต้องเปิดเช็กในเบราว์เซอร์เอง และควรรัน `npx tsc -b` + `pnpm lint` ก่อน commit

### Deploy บน Vercel

- `vercel.json` ใช้ Vite preset, สั่ง `pnpm build`, เผยแพร่ `dist/client` และ rewrite ทุก route ไป `/_shell.html` ซึ่งเป็น static shell ของ TanStack Start SPA
- ตั้งค่า `VITE_*` ใน Vercel (แยก Preview/Production ตามต้องการ) ก่อน build เพราะค่าถูกฝังใน client bundle — ห้ามใส่ secret
- ใช้ URL แบบ HTTPS ที่เข้าถึงได้จากอินเทอร์เน็ตแทน `localhost` สำหรับ API และ Django auth; backend ต้องอนุญาต origin ของ Vercel ผ่าน CORS/cookie policy
- ตั้ง `VITE_OAUTH_REDIRECT_URI` เป็น `https://<deployment-domain>/auth/callback` และลงทะเบียน URI เดียวกันใน Django OAuth client
- เปิด `VITE_AUTH_ENABLED=true` เมื่อกำหนด OAuth endpoints, client ID, registration/password endpoints และ `VITE_API_BASE_URL` ครบแล้วเท่านั้น

### Environment variables

| ตัวแปร | ค่าตอน local | หมายเหตุ |
|---|---|---|
| `VITE_AUTH_ENABLED` | `true` | ถ้าเป็น `false` หน้า login จะขึ้นว่ายังไม่ได้ตั้งค่า |
| `VITE_OAUTH_AUTHORIZE_URL` | `http://localhost:8000/auth/o/authorize/` | |
| `VITE_OAUTH_TOKEN_EXCHANGE_URL` | `http://localhost:8000/auth/o/token/` | ชื่อคือ `_TOKEN_EXCHANGE_URL` ไม่ใช่ `_TOKEN_URL` |
| `VITE_OAUTH_PASSWORD_LOGIN_URL` | endpoint signin ของ Django (`/auth/api/v1/signin/`) | ใช้ตอนกด Login ด้วยอีเมล/รหัสผ่าน |
| `VITE_OAUTH_LOGOUT_URL` | `http://localhost:8000/auth/o/logout/` | |
| `VITE_OAUTH_CLIENT_ID` | client_id ของ App 2 ที่ลงทะเบียนใน Django admin | เป็นของ App 2 เอง (ยืนยันแล้ว) ไม่ใช่ของ App 1 |
| `VITE_OAUTH_REDIRECT_URI` | `http://localhost:5175/auth/callback` | ต้องตรงกับที่ลงทะเบียนไว้เป๊ะ ๆ |
| `VITE_OAUTH_SCOPE` | `openid profile email` (ค่าเริ่มต้น) | |
| `VITE_REGISTER_STAFF_URL` | `http://localhost:8000/auth/api/v1/register/` | หน้า Register |
| `VITE_CHANGE_PASSWORD_URL` | endpoint เปลี่ยนรหัสผ่านของ Django | การ์ด Security หน้า Profile ถ้าว่างจะขึ้น error ว่ายังไม่ได้ตั้งค่า |
| `VITE_API_BASE_URL` | `http://localhost:4000/` | backend jsw-sales-ops/core |

`VITE_REGISTER_KOL_URL` มีอยู่ใน `.env` แต่โค้ดไม่ได้ใช้ (หน้าสมัคร KOL ไม่ได้ทำใน repo นี้)

---

## 3. Git workflow และ branch

- **`develop` คือ branch หลักที่ใช้ทำงาน** (เดิมชื่อ `feat/ui-brand-grouping-redesign` เปลี่ยนชื่อเมื่อ 2 ต.ค. 2026 ลิงก์เก่าบน GitHub redirect ให้อัตโนมัติ)
- แตก branch ใหม่จาก `develop` ทุกครั้ง (`feat/...`, `fix/...`, `chore/...`) แล้ว merge กลับด้วย `--no-ff` หรือผ่าน PR
- **`main` ล้าหลัง `develop` อยู่ 218 commit** (นับ 19 ต.ค. 2026, `main` อัปเดตล่าสุด 1 ต.ค.) — merge `develop` เข้า `main` เป็นขั้นตอนแยกที่ต้องตัดสินใจเอง

### Branch บน GitHub ที่ยังไม่ได้ merge เข้า develop

ตรวจล่าสุด 19 ต.ค. 2026 — ทุกตัวมีแค่ 1–2 commit ที่ยังไม่อยู่ใน `develop` **ตรวจดูก่อนลบหรือ merge** (หลายตัวน่าจะ conflict หรือซ้ำกับงานที่ทำไปแล้ว เพราะ `develop` ไปไกล):

| Branch | วันที่ | เนื้อหา |
|---|---|---|
| `chore/dashboard-dead-prop-brand-field-cancellation-reason` | 9 ต.ค. | ลบโค้ดที่ไม่ได้ใช้ 3 จุด (brand filter ใน dashboard, ฟิลด์ Brand เก่า, cancellationReason) |
| `chore/remove-dead-today-focus-object-parsing` | 9 ต.ค. | ลบโค้ด parse object ที่ไม่ได้ใช้ใน Today Focus |
| `chore/remove-unused-kol-mock-data` | 9 ต.ค. | ลบ mock data / type ที่ไม่ได้ใช้ของ KOL Management |
| `fix/content-graphic-unlock-date-and-thread-platform` | 8 ต.ค. | แยกข้อความ "ผล 30 วันยังไม่ถึงกำหนด" และเพิ่ม platform Threads |
| `feat/creators-api` | 1 ต.ค. | แสดง PIC และแคมเปญของแบรนด์ในหน้า KOL Management |
| `feat/monthly-targets-wire-api` | 1 ต.ค. | ต่อ Monthly Targets เข้า CRUD API (develop มี CRUD แล้วจาก commit อื่น — น่าจะซ้ำซ้อน) |
| `fix/remove-link-kol-backend-dead-code` | 1 ต.ค. | ลบฟีเจอร์ Link KOL Backend ที่ไม่ได้ใช้ในหน้า Brands |
| `feat/tier-kol` | 10 ก.ย. | เพิ่ม tier ของ KOL |
| `feat/sales-ops-api-config`, `merge-2branch` | 4 ก.ย. | เพิ่มคำอธิบาย `VITE_API_BASE_URL` ใน .env.example (develop มีแล้ว) |

branch อื่น ๆ บน GitHub merge เข้า `develop` แล้วทั้งหมด ลบทิ้งได้

---

## 4. โครงสร้างโค้ด

ใช้แนว **Feature-Sliced Design**:

```
src/
├── app/       routes (TanStack Router, file-based) + layout หลักใน routes/__root.tsx
├── pages/     หน้าแต่ละหน้า (pages/<ชื่อหน้า>/ui, model)
├── widgets/   ชิ้น UI ใหญ่ที่ใช้หลายหน้า (sidebar, topbar, kpi-summary-row, live-dashboard, live-session-view, brand-month-section)
└── shared/    api/ (axios client ต่อ endpoint), lib/ (hooks, format, auth), ui/ (component กลาง)
```

- **กฎ:** layer ล่างห้าม import layer บน และ widget ห้าม import widget ตัวอื่นตรง ๆ — ถ้าต้องเชื่อมกันให้ทำผ่าน `app/` (ตัวอย่าง: ปุ่ม ☰ ใน Topbar เปิด Sidebar ผ่าน `AppShell` ใน `__root.tsx`)
- `src/app/routeTree.gen.ts` สร้างอัตโนมัติ ห้ามแก้มือ
- **API client:** `src/shared/api/axios-instance.ts` แนบ `id_token` (ไม่ใช่ access_token) เป็น Bearer เพราะ backend core ตรวจ JWT และ access token ของ Django เป็นแบบ opaque เมื่อเจอ 401 จะลอง refresh token หนึ่งครั้งก่อน ถ้ายังไม่ได้จะเด้งไป `/login`

---

## 5. Login / Auth

Login ด้วยอีเมล/รหัสผ่านในหน้า `/login` ของแอปนี้เอง แบบ **password + PKCE hybrid** (`loginWithPasswordPKCE` ใน `src/shared/lib/auth/oauth-client.ts`):

1. POST อีเมล/รหัสผ่านไป `VITE_OAUTH_PASSWORD_LOGIN_URL` → Django ตั้ง session cookie
2. redirect ไป `/authorize` (PKCE) → อนุมัติอัตโนมัติเพราะมี cookie แล้ว
3. กลับมาที่ `/auth/callback` → แลก code เป็น token

ไฟล์อยู่ใน `src/shared/lib/auth/`: `pkce.ts`, `auth-config.ts`, `token-storage.ts`, `oauth-client.ts`, `auth-context.tsx` (`useAuth()`), `require-auth.tsx` (guard), `registration.ts`, `fetch-with-timeout.ts`

ข้อควรรู้:
- **route คือ `/auth/callback` ไม่ใช่ `/callback`** เคยเปลี่ยนแล้วเกิด redirect วนไม่จบ
- หน้าที่ไม่ต้อง login ต้องใส่ใน `CHROME_FREE_PATHS` ใน `__root.tsx` (ตอนนี้: `/login`, `/register`, `/auth/callback`)
- ถ้าไม่ได้ login `RequireAuth` จะส่งไป `/login?returnTo=<path>` (ไม่ใช่ไป `/authorize` ตรง ๆ เพราะ Django จะเด้งไป `/accounts/login/` ที่ไม่มีอยู่ → 404)
- token ที่ไม่มีวันหมดอายุเก็บไว้จะถือว่าหมดอายุ (บังคับ refresh) — ตั้งใจให้ต่างจาก App 1
- refresh token อยู่ใน httpOnly cookie เท่านั้น ไม่ได้เก็บใน localStorage
- **สมัครสมาชิก (`/register`):** บัญชีใหม่สถานะ pending ต้องให้ admin อนุมัติในหน้า User Management ก่อน
- ทุก request ที่เกี่ยวกับ auth มี timeout 12 วินาที เพราะ endpoint register บน Django local เคยค้างไม่ตอบ
- comment ต้นไฟล์ `auth-config.ts` ยังเขียนว่า "ไม่มีหน้า login ในแอป" ซึ่งล้าสมัยแล้ว

---

## 6. หน้าต่าง ๆ และ API ที่ใช้

ทุกหน้าอยู่ใต้ `/marketing/...` ข้อมูลทั้งหมดมาจาก backend จริง (ไม่มี mock แล้ว)

| หน้า | Route | API (`src/shared/api/`) | แก้ข้อมูลได้? |
|---|---|---|---|
| Dashboard | `/marketing` | `GET /dashboard-overview` | ดูอย่างเดียว |
| Today's Focus | `/marketing/today-focus` | `GET /today-focus`, `/today-focus/:brand/detail` + official/affiliate live, promotions | ดูอย่างเดียว |
| Monthly Report | `/marketing/monthly-report` | `GET /monthly-report` | ดูอย่างเดียว |
| Creator & Content Reports | `/marketing/creator-content-reports` | `GET /top-performers/kols`, `/top-performers/content` | ดูอย่างเดียว |
| Daily Sales | `/marketing/daily-sales` | `GET /daily-sales`, `/daily-sales/breakdown` | ดูอย่างเดียว (ปุ่มเพิ่มถูกซ่อน ดูข้อ 7) |
| Official Live | `/marketing/official-live` | `GET /official-live` | ดูอย่างเดียว (`CAN_EDIT = false`) |
| Affiliate Live | `/marketing/affiliate-live` | `GET /affiliate-live` | ดูอย่างเดียว (`CAN_EDIT = false`) |
| Content Graphic | `/marketing/content-graphic` | `GET /content-graphic` | ดูอย่างเดียว (`CAN_EDIT = false`) |
| KOL Assignments | `/marketing/kol-assignments` | `GET /kol-performance`, `/kol-product-shipments` | ดูอย่างเดียว |
| Promotion Campaigns | `/marketing/promotion-campaigns` | `GET/POST/PATCH/DELETE /promotion-campaigns` | ✅ เพิ่ม/แก้/ลบ |
| Data Import | `/marketing/data-import` | `POST /import/preview`, `/import/commit` + brands | ✅ อัปโหลด Excel / CSV |
| Brands | `/marketing/brands` | `GET/POST/PATCH/DELETE /brands`, `PATCH /brands/:id/unarchive` | ✅ (ลบ = archive) |
| KOL Management | `/marketing/kol-management` | `GET /creators` | ดูอย่างเดียว |
| Monthly Targets | `/marketing/monthly-targets` | `GET/POST/PATCH/DELETE /monthly-targets` | ✅ |
| User Management | `/marketing/user-management` (และ `/<department>/user-management` ทุก department — หน้าเดียวกัน) | `GET /users`, `PATCH /users/:id` (role), `/approve`, `/deactivate`, `POST /users/:id/reset-password` | ✅ เฉพาะ admin (เมนูซ่อนถ้าไม่ใช่ admin) |
| Profile | `/profile` | `GET/PATCH /me` (ชื่อ), Django change-password (`VITE_CHANGE_PASSWORD_URL`) | ✅ แก้ชื่อ (First/Last) + เปลี่ยนรหัสผ่าน (การ์ด Security ซ่อนสำหรับ admin) |

- **Data Import:** อัปโหลดไฟล์ Excel (.xlsx) หรือ CSV ของแต่ละแบรนด์ ระบบเดาแบรนด์จากชื่อไฟล์/ชีต (ใช้ "Import Aliases" ที่ตั้งไว้ในหน้า Brands) ขั้นแรก preview ให้ดูว่าจะเปลี่ยนอะไร แล้วค่อย commit — type ใน `src/shared/api/data-import.ts` mirror มาจาก `features/importer/` ของ jsw-sales-ops/core ถ้า backend เปลี่ยนต้องแก้ตามให้ตรงกัน
- **Monthly Report:** กดแถวในตาราง (หรือ Enter) จะเปิด Performance โดยไฮไลต์เดือนนั้นในกราฟและแสดงชื่อเดือนใน breadcrumb — ปุ่ม Performance ด้านบนเปิดแบบไม่ไฮไลต์
- **Official Live / Affiliate Live** มีโหมด Table / Dashboard รายละเอียด Dashboard อยู่ใน `docs/official-live-dashboard.md`
- **Pagination ฝั่ง server:** Daily Sales, Content Graphic, Promotion Campaigns, KOL Management, User Management ส่ง `page`/`limit` ไป API (`useServerPagination`) ส่วน Official/Affiliate Live โหลดทีละแบรนด์ทีละเดือนตอนกางกลุ่ม (`BrandMonthSection`)
- **Topbar:** คำทักทายตามช่วงเวลา + avatar เป็นปุ่มเดียวกัน เปิดเมนูบัญชี หน้า Dashboard มี pill "Today: N lives · N promotions" ลิงก์ไป Today's Focus
- **โหลดโค้ดของหน้า:** ส่วน sidebar/topbar โหลดหลังยืนยันตัวตนแล้ว เพื่อไม่ให้หน้า Login โหลดโค้ด Dashboard โดยไม่จำเป็น; แต่ละหน้าแยกเป็นไฟล์ของตัวเอง (autoCodeSplitting ของ TanStack Start) — `PreloadRouteChunks` (`src/app/ui/`) โหลดโค้ดทุกหน้าล่วงหน้าตอนเครื่องว่างหลังล็อกอิน (โค้ดอย่างเดียว ไม่ยิง API), hover ลิงก์ก็ preload เช่นกัน (`defaultPreload: "intent"` ใน `src/app/router.tsx`) ถ้าคลิกก่อนโค้ดมาถึงจะเห็น `RoutePending` (skeleton กลาง ๆ) แทนหน้าเก่าค้าง
- **Responsive:** รองรับมือถือแล้ว (15 ต.ค. 2026) — ต่ำกว่า 768px sidebar กลายเป็น drawer เปิดจากปุ่ม ☰ ตารางเลื่อนแนวนอนในการ์ด เช็กครบทุกหน้าที่ความกว้าง 375px แล้ว

---

## 7. ฟอร์มเพิ่ม/แก้ไขที่ปิดไว้ (เก็บไว้ใช้ในอนาคต)

### สถานะ

หน้า **Official Live**, **Affiliate Live** และ **Content Graphic** ถูกตัดสินใจ (8 ต.ค. 2026) ให้เป็นหน้า**ดูอย่างเดียว** เพราะข้อมูลเข้ามาจากการ import / backend ไม่ได้กรอกมือ จึงตั้งค่า `CAN_EDIT = false` ไว้ที่ต้นไฟล์ของแต่ละหน้า:

| หน้า | ตำแหน่ง flag | ปุ่มที่ถูกซ่อน |
|---|---|---|
| Official Live | `src/pages/official-live/ui/official-live-page.tsx` — `const CAN_EDIT = false` | Edit, Fill Results, Duplicate, Delete |
| Affiliate Live | `src/pages/affiliate-live/ui/affiliate-live-page.tsx` — `const CAN_EDIT = false` | Edit, Fill Results, Duplicate, Delete |
| Content Graphic | `src/pages/content-graphic/ui/content-graphic-page.tsx` — `const CAN_EDIT = false` | Edit, Fill Result (ปุ่ม 👁 ดูรายละเอียดยังใช้ได้ปกติ) |

นอกจากนี้ **Daily Sales** ปุ่ม "Add Yesterday's Entry" ถูก comment ไว้ใน `src/pages/daily-sales/ui/daily-sales-page.tsx` (มีข้อความ "temporarily hidden, not removed") ฟอร์ม `daily-sales-entry-modal.tsx` จึงเปิดไม่ได้เช่นกัน

**โค้ดของฟอร์มเหล่านี้ตั้งใจเก็บไว้ ไม่ได้ลบ** ถ้าวันหนึ่งต้องกลับมาให้กรอก/แก้ไขข้อมูลบนเว็บ จะได้ไม่ต้องออกแบบ UI ใหม่ — layout, ช่องกรอก, validation, หน้าจอยืนยันยกเลิก, ตัวกันปิดฟอร์มตอนยังไม่ได้ save ทำไว้ครบแล้ว

ไฟล์ที่เกี่ยวข้อง (ตอนนี้ผู้ใช้เปิดไม่ได้):

| หน้า | Modal |
|---|---|
| Official Live | `live-session-modal.tsx` (เพิ่ม/แก้/ทำซ้ำ/ยกเลิก session), `fill-live-results-modal.tsx`, `delete-session-modal.tsx` |
| Affiliate Live | `affiliate-session-modal.tsx`, `affiliate-results-modal.tsx`, `delete-affiliate-modal.tsx` |
| Content Graphic | `content-form-modal.tsx`, `content-fill-result-modal.tsx` |
| Daily Sales | `daily-sales-entry-modal.tsx` |

### ถ้าจะเปิดใช้อีกครั้ง — ต้องทำก่อน

การเปลี่ยน `CAN_EDIT` เป็น `true` อย่างเดียว**ยังไม่พอ** เพราะโค้ดชุดนี้เขียนไว้ก่อนต่อ API จริง:

1. **ยังไม่ได้ต่อ backend** — ตอน save ข้อมูลถูกเก็บแค่ใน state ของหน้า (`handleSaveSession` / `handleSaveItem` / `handleSaveEntry` เรียก `setSessions` / `setItems` / `setEntries`) refresh แล้วหาย ต้องเพิ่ม API สำหรับ create / update / delete
2. **ค่าที่สร้างฝั่งหน้าเว็บ:** id แบบ `live-${Date.now()}` / `aff-${Date.now()}` ใน session modal → ควรให้ backend เป็นคนสร้าง (ค่าตัวอย่างอื่นที่เคย hardcode เช่น "Namtan", รายชื่อ creator, ค่าตั้งต้น campaign/MC ถูกเอาออกแล้วเมื่อ 16–17 ต.ค. — รายชื่อ creator ดึงจาก `GET /creators` และ "September BAU" / "Fon" เหลือแค่เป็น placeholder ของช่องกรอก)
3. **บั๊กที่รู้แล้ว:** ใน `affiliate-session-modal.tsx` ปุ่มยกเลิก session (❌ "Cancel Affiliate Live") แสดงทั้งตอน **add** และ edit (เงื่อนไข `!isDuplicate`) ทำให้กดยกเลิก session ที่ยังไม่เคยสร้างได้ ควรเปลี่ยนเป็น `isEdit` ให้เหมือนของ Official Live

### ควร refactor ตอนเปิดใช้

- **`ModalDatePicker` ถูก copy ไว้ 3 ที่** (~190 บรรทัดต่อที่) ใน `live-session-modal.tsx`, `affiliate-session-modal.tsx`, `content-form-modal.tsx` — โค้ดเกือบเหมือนกัน (ตัวของ Content Graphic ไม่มี prop `hasError`) ควรย้ายไป `src/shared/ui/` พร้อมค่าคงที่ `MONTHS_SHORT`, `MONTHS_FULL`, `TIME_OPTIONS` (`MONTHS_SHORT` ประกาศซ้ำใน `promotion-form-modal.tsx` ด้วย)
- **Session modal ของ Official กับ Affiliate เหมือนกันราว 88%** ต่างกันแค่:

  | | Affiliate | Official |
  |---|---|---|
  | ช่องเฉพาะ | Creator (dropdown) + Type (Paid/Unpaid) | MC (ช่องพิมพ์) + Remarks |
  | เช็ก session ซ้ำ | brand + platform + creator + วัน + เวลา | brand + platform + วัน + เวลา |
  | ข้อมูลที่ save | ข้อมูลพื้นฐาน | เพิ่ม `section`, `targetRevenue`, `performance` |

  ไม่จำเป็นต้องรวมเป็น component เดียว (จะต้องเพิ่มเงื่อนไขเยอะจนอ่านยาก) แต่ส่วนที่เหมือนกัน เช่น date/time picker และหน้าจอยืนยันยกเลิก แยกเป็น component ร่วมได้
- Results modal สองตัว (`fill-live-results-modal.tsx` / `affiliate-results-modal.tsx`) ก็คล้ายกัน แต่ต่างกันมากกว่า (~220 บรรทัด) ยังไม่ได้เทียบละเอียด

---

## 8. การตัดสินใจที่ตั้งใจไว้ (ไม่ใช่บั๊ก)

- **Official Live, Affiliate Live, Content Graphic เป็นหน้าดูอย่างเดียวถาวร** (8 ต.ค. 2026) เพราะข้อมูลมาจาก import / backend — ดูข้อ 7
- **App 1 กับ App 2 แยกกัน:** logout จากเว็บหนึ่งไม่ทำให้อีกเว็บ logout ไม่ต้องแก้
- **ตัวกรองแบรนด์แต่ละหน้าหน้าตาไม่เหมือนกัน** (บางหน้าเป็น dropdown บางหน้าเป็นปุ่ม pill) — ตาม requirement ไม่ใช่ความไม่สม่ำเสมอ
- **ตัวกรองที่ยิง API ต้อง debounce 0.5 วินาที:** ใช้ `useDebouncedValue` (`src/shared/lib/use-debounced-value.ts`) กับค่าที่ส่งเข้า query อย่า debounce ตัว UI — ทำแล้วใน Daily Sales, Content Graphic, Official Live, Affiliate Live, Promotion Campaigns, KOL Assignments
- **Date picker ต้องกด Apply** ถึงจะเปลี่ยนค่า (เลื่อนดูเดือนไม่นับ) แต่ตัวกรองแบบ dropdown/popover เล็ก ๆ ตั้งใจให้เปลี่ยนทันทีไม่ต้องกด Apply
- **สีประจำแบรนด์** สุ่มจาก hash ชื่อแบรนด์ (`src/shared/lib/brand-theme.ts`) ไม่ได้อิงสีแบรนด์จริง

---

## 9. ปัญหาที่รู้แล้ว และงานที่ค้าง

- **ยังไม่เคยลองกับข้อมูลจริง:**
  - เปลี่ยนรหัสผ่านสำเร็จในหน้า Profile (ต่อ API แล้ว แต่บัญชี admin ไม่เห็นการ์ด Security ต้องลองด้วยบัญชีที่ไม่ใช่ admin)
  - หน้าจอ "All N files imported" หลัง commit ใน Data Import (เช็กแค่ตัว animation เพราะ commit จริงจะเขียนลง database ที่ใช้ร่วมกัน)
- **ตัวกรองที่ยังกรองในเบราว์เซอร์** เพราะ backend ยังไม่มี param: Status ของ Official/Affiliate Live, Upcoming ของ Official Live, Paid/Unpaid ของ Affiliate Live, Year ของ Monthly Report (API ส่ง 12 เดือนย้อนหลังมา แล้วตัดเหลือปีที่เลือก) — Promotion Campaigns ซ่อนตัวกรอง Platform / Promo Type / Status ไว้จนกว่า API จะรองรับ
- **ปุ่ม "Cancel Affiliate Live" ขึ้นตอนเพิ่ม session ด้วย** (ข้อ 7) ยังไม่ได้แก้ แต่ฟอร์มนี้ปิดใช้อยู่ ผู้ใช้ไม่เจอ
- **`sales-channel-table.tsx` (Dashboard) มี prop กรองแบรนด์ที่ไม่มีใครส่งมา** — โค้ดตาย ลบได้
- **Endpoint register ของ Django (local) เคยค้างไม่ตอบ** (`POST /auth/api/v1/register/`) — ฝั่งหน้าเว็บใส่ timeout 12 วินาทีแล้ว แต่ต้นเหตุอยู่ที่ backend ควรแจ้งคนดูแล Django
- **ไฟล์ใหญ่ที่ควรแตกย่อย:** `data-import-page.tsx` (~1,000 บรรทัด), `daily-sales-entry-modal.tsx` (~900), session modal ของ Live (~740) — ไม่เร่งด่วน
- **ยังไม่มีเทสต์อัตโนมัติ**
- **Lint:** 0 error, 30 warning (นับ 19 ต.ค.) ส่วนใหญ่เป็น `only-export-components` (ไฟล์ route / context) กับ `set-state-in-effect` — ไม่ทำให้พัง แต่ควรเก็บ

---

## 10. ทิศทางในอนาคต

- **เปลี่ยนการกรอกมือเป็นอัปโหลด Excel ทั้งระบบ** — เป็นทิศทางที่ตั้งไว้ (ยังไม่ได้วางแผนหรือกำหนดเวลา) ตอนนี้ Data Import ทำแล้ว ถ้าจะทำต่อให้ดูว่าหน้าไหนยังมีฟอร์มกรอกมือจริง ๆ จากโค้ด
- **แผนกอื่นนอกจาก Marketing** ยังเป็น Coming soon ทั้งหมด
- **Command palette (⌘K)** สำหรับกระโดดไปหน้า/แบรนด์ — เสนอไว้ ยังไม่ได้ทำ

---

## 11. UI conventions

- **ชื่อแบรนด์:** API ส่ง brand **code** มา (เช่น `BOK`) — แสดงบนหน้าเว็บด้วย `useBrandName()` จาก `shared/model/brands.ts` เสมอ (ได้ **name** เช่น `BOH`) ส่วนค่าที่ส่งเข้า query param / value ของ Select ยังเป็น code ตัวเล็กอย่าง badge 3 ตัวอักษร (`brandBadgeLabel`) และสีประจำแบรนด์ (`brandTheme`) ยังใช้ code
- **Loading:** ใช้ `Skeleton`, `TableSkeletonRows`, `ChartSkeleton` (`src/shared/ui/`) แทน spinner / ข้อความ "Loading…" — spinner ใช้เฉพาะบนปุ่มที่กำลังทำงาน (save / delete / import)
  - skeleton ใช้แค่ตอนโหลดครั้งแรก — query ที่ key เปลี่ยนตาม filter / วันที่ / แบรนด์ / tab ใส่ `placeholderData: keepPreviousData` แล้วหรี่ข้อมูลเก่าด้วย `isPlaceholderData ? "opacity-60"` (+ `transition-opacity motion-reduce:transition-none`) จนข้อมูลใหม่มา ข้อยกเว้น: `BrandMonthSection` (เลื่อนเดือนในกลุ่มแบรนด์) ตั้งใจโชว์ skeleton เพราะแถวเดือนเก่าใต้ชื่อเดือนใหม่จะทำให้เข้าใจผิด
- **Modal:** ทุกตัวปิดด้วย Esc ได้ (`useEscapeKey`) และถามก่อนปิดถ้ามีข้อมูลที่ยังไม่ได้ save (`useUnsavedChangesGuard`) — **modal ใหม่ต้องใส่ `data-modal` ที่ div พื้นหลัง (overlay)** ถึงจะมี animation ตอนปิด (ข้อ 12)
- **กล่องยืนยัน (Delete / Archive / Disable …):** ใช้ `ConfirmDialog` (`shared/ui/confirm-dialog.tsx`) อย่าสร้าง modal ยืนยันเอง — เลือก `tone`: `danger` (แดง) = ลบหรือล็อกคนออก, `warning` (เหลือง) = มีผลแต่ย้อนได้ เช่น Archive / Reset Password, `success` (เขียว) = Approve, `default` (น้ำเงิน) = ไม่มีอะไรน่ากังวล ข้อความเสริมใส่ใน `note`
- **Segmented control / tab:** ใช้ `ViewToggle` (`src/shared/ui/view-toggle.tsx`) ถ้าเป็นแบบ pill สีขาว ถ้าหน้าตาต่างออกไปให้ใช้ `useSlidingIndicator` + `SlidingIndicator` แทนการทาสีพื้นหลังที่ปุ่ม active เอง (ข้อ 12)
- **`<SelectValue>`** ของโปรเจกต์นี้ไม่แสดง label ของ option ให้เอง ต้องส่ง render function: `<SelectValue>{(v) => LABEL[v] ?? v}</SelectValue>` ไม่งั้นจะแสดงค่าดิบ (เช่น `marketing` แทน `Marketing`)
- **Responsive:** ใช้ breakpoint ของ Tailwind (`sm:` / `md:`) เป็นหลัก ใช้ `useMediaQuery` (`src/shared/lib/use-media-query.ts`) เฉพาะเมื่อโครง HTML ต้องต่างกัน ตารางกว้างให้ห่อด้วย `overflow-x-auto` + `min-w-[...]`
- **ตาราง / ปุ่ม / สี** ทำตามดีไซน์ใน Figma (ข้อ 13)

---

## 12. Animation และลูกเล่น

เพิ่มเมื่อ 19 ต.ค. 2026 **ทุกตัวเคารพ `prefers-reduced-motion`** (ผู้ใช้ที่ปิด animation ในระบบจะเห็นผลลัพธ์ทันที ไม่มีการขยับ) — ถ้าเพิ่ม animation ใหม่ให้ใส่ `motion-reduce:animate-none` / `motion-reduce:transition-none` ด้วย

| สิ่งที่เห็น | ที่ไหน | โค้ด |
|---|---|---|
| ตัวเลข, % และ progress bar ใน KPI card วิ่งขึ้น (1.4 วิ) | Dashboard | `useCountUp` (`shared/lib/use-count-up.ts`), `kpi-summary-row.tsx` |
| sparkline รายวันใน KPI card (Revenue, ROAS + เส้นประช่วงก่อนหน้า, Budget สะสม) กวาดซ้าย→ขวาพร้อมตัวเลข ชี้เมาส์ดูค่ารายวัน | Dashboard | `Sparkline` (`shared/ui/sparkline.tsx`) ใช้ `ChartReveal`, ข้อมูลจาก `useKpiTrends` (`pages/dashboard/model/use-kpi-trends.ts`) — ยอดรวมตรงกับ `/dashboard-overview` (เช็กแล้ว 20 ต.ค.) |
| ถ้วยรางวัลข้าง Ach. % เมื่อถึง 100% | Dashboard, Today's Focus | `TargetHitBadge` (`shared/ui/target-hit-badge.tsx`) |
| กราฟไล่จากซ้ายไปขวา (1.5 วิ) เล่นใหม่เมื่อเปลี่ยนแบรนด์/metric/วันที่ | กราฟทั้ง 6 ตัว | `ChartReveal` (`shared/ui/chart-reveal.tsx`) — ใส่ `key` ใหม่เพื่อให้เล่นซ้ำ |
| tooltip ของกราฟเฟดเข้า | กราฟทุกตัว | class `animate-in fade-in` บน tooltip |
| ป้าย LIVE กระพริบ เมื่อ session อยู่ในช่วงเวลา live ตอนนี้ | Official/Affiliate Live, pill Today | `isOnAir` / `useNow` (`shared/lib/on-air.ts`), `OnAirBadge` |
| คำทักทายตามช่วงเวลา (อัปเดตทุก 1 นาที) | Topbar | `topbar.tsx` |
| เนื้อหาเฟดเข้าตอนเปลี่ยนหน้า | ทุกหน้า | wrapper ใน `__root.tsx` ที่ key ด้วย path ที่โหลดเสร็จแล้ว (`resolvedLocation`) ไม่ใช่ URL |
| เฟดตอนสลับมุมมองภายในหน้า | รายละเอียดแบรนด์, Performance, Live Table/Dashboard, tab ของ Creator & Content Reports | `FadeIn` (`shared/ui/fade-in.tsx`) — ใส่ `key` ต่างกันต่อมุมมอง |
| แถวในตารางเฟดเข้าหลังโหลดเสร็จ | ทุกตารางใน `<main>` | CSS `main tbody > tr` ใน `index.css` (`@layer base` ทำให้ class `animate-*` ของแถวชนะได้) |
| กลุ่มแบรนด์กาง/หุบแบบเลื่อน | Official/Affiliate Live | `useBrandGroups` (`widgets/brand-month-section/model/`) — ค้างแถวไว้ 0.2 วิตอนหุบ |
| แถบไฮไลต์เลื่อนตามเมนู/tab ที่เลือก | Sidebar, `ViewToggle`, Paid/Unpaid, tab ของ Creator & Content Reports | `useSlidingIndicator` + `SlidingIndicator` (`shared/ui/sliding-indicator.tsx`) — ปุ่มที่ active ใส่ `data-active` |
| การ์ดยืด/หดตอนกด Edit | Profile | `AutoHeight` (`shared/ui/auto-height.tsx`) |
| modal เฟดออกตอนปิด | modal ทั้ง 25 ตัว | `ModalExitAnimator` (`shared/ui/modal-exit-animator.tsx`) mount ไว้ใน `__root.tsx` — ดู overlay ที่มี `data-modal` ถูกเอาออกจาก DOM แล้วเล่นภาพสุดท้ายของมันให้จางหาย (ไม่ต้องแก้ logic ของ modal) |
| เครื่องหมายถูกวาดตัวเองเมื่อ import สำเร็จทุกไฟล์ | Data Import | `SuccessCheck` (`shared/ui/success-check.tsx`), keyframe `draw` ใน `index.css` |
| ไอคอนใน empty state ลอยขึ้นลง | `TableEmptyRow` | keyframe `float` ใน `index.css` |
| การ์ดยืด/หดตอนสลับ Login ⇄ Register (โลโก้กับพื้นหลังอยู่กับที่) | Login, Register, callback | `AuthLayout` (`app/ui/auth-layout.tsx`) ใช้ `AutoHeight` + `FadeIn` |
| หลังล็อกอิน: จุดเด้ง → เครื่องหมายถูก + "Welcome back, ชื่อ 👋" + แถบเต็มใน 0.4 วิ แล้วเข้าแอป / ผิดพลาด: กากบาทส่ายหัว | `/auth/callback` | `auth.callback.tsx` (`SUCCESS_HOLD_MS`), `FinishingSignIn` (`app/ui/`), keyframe `fill-x`, `wave`, `head-shake` |

### ลูกเล่นกวน ๆ / easter egg

**ภาษาและสวิตช์ปิด** (`shared/lib/playful.ts`):
- มุกทุกอันมี 2 ภาษา: default เป็นภาษาไทยทุกคน เปลี่ยนเป็นเวอร์ชันอังกฤษ (เขียนใหม่ให้สุภาพขึ้น สำหรับเช่น หุ้นส่วนชาวเกาหลี) ได้ที่ Profile → Preferences → **Language** (localStorage `fun:lang`, ปิด Fun Extras อยู่จะกดไม่ได้) — ข้อความเขียนเป็น `tf({ th: "…", en: "…" })` ถ้าเพิ่มมุกใหม่ต้องใส่ทั้งสองภาษา
- ผู้ใช้ปิดลูกเล่นทั้งหมดได้ที่ Profile → Preferences → **Fun Extras** (เก็บใน localStorage `fun:enabled` ของเบราว์เซอร์นั้น — ยังไม่ผูกกับบัญชี เปลี่ยนเครื่อง/เบราว์เซอร์ต้องตั้งใหม่ และคนที่ใช้เบราว์เซอร์เดียวกันใช้ค่าร่วมกัน) ปิดแล้ว: `toast.fun` / `burstConfetti` ไม่ทำงาน, มาสคอตกลับเป็นไอคอนเดิม, คำทักทายเป็นแบบธรรมดา — ส่วน animation ที่บอกสถานะ (การ์ดส่ายหัว, callback) ยังอยู่
- ถ้าจะให้จำตามบัญชีข้ามเครื่อง ต้องให้ backend เพิ่มช่องเก็บ preference (เช่นใน `/me`)

merge เข้ามาเมื่อ 19 ต.ค. 2026 เป็นหลาย merge commit: `0675bc3` (ชุดหลัก, มี `fun.ts`), `a8bb1fd` (ฉากยาม + Coming soon), และ merge ของ `feat/data-import-hungry-dropzone` (ตัวหิวไฟล์ + เวลางาน) — สองตัวหลังใช้ `fun.ts` ของชุดหลัก ถ้าต้องเอาออกทั้งหมด revert **จากตัวใหม่สุดไปเก่าสุด** ด้วย `git revert -m 1 <merge commit>` (`git log --merges --oneline develop` ดูรายการ) — revert `0675bc3` ก่อนตัวอื่นแล้ว build จะพัง helper อยู่ที่ `shared/lib/fun.ts`, keyframe อยู่ใน `index.css` ช่วง "Playful extras"

| อะไร | วิธีเรียก | โค้ด |
|---|---|---|
| คอนเฟตติเมื่อ KPI ถึงเป้า (150%+ มีพลุ) วันละครั้งต่อการ์ด | Dashboard | `kpi-summary-row.tsx`, `burstConfetti` / `onceToday` |
| ตัวเลข KPI เด้ง (ขึ้น ≥10%) / ห่อเหี่ยว (ลง ≥10%) | Dashboard ตอนตั้ง Compare range | `MoodyCountUp` ใน `kpi-summary-row.tsx` |
| คำทักทายภาษาไทยตอนดึก / เช้าวันจันทร์ / ศุกร์เย็น / เสาร์-อาทิตย์ | Topbar | `greetingFor` ใน `topbar.tsx` |
| 🥺 ข้างปุ่ม Sign Out | hover ปุ่ม | `topbar.tsx` |
| โลโก้ J หมุนกลายเป็นสัตว์ 4 วิ | คลิก J ใน sidebar 7 ครั้ง | `PlayfulLogo` ใน `sidebar.tsx` |
| ทั้งเว็บเป็นฟอนต์ลายมือ 10 วิ | ↑↑↓↓←→←→BA | `KonamiEasterEgg` (`app/ui/`), class `konami-mode` |
| สลอธนั่งบนไอคอน + ข้อความสุ่ม | ตารางว่าง | `TableEmptyRow`, `EMPTY_QUIPS` |
| ข้อความสุ่มระหว่างรอ | skeleton ที่ค้างเกิน 2 วิ | `SlowLoadingQuip`, `LOADING_QUIPS` |
| ป้าย LIVE เรืองแสงแบบนีออน | session ที่กำลัง live | `OnAirBadge`, keyframe `neon` |
| คนเดินหาหน้า วิ่งหนีเมาส์ | หน้า 404 | `LostWanderer` (`pages/not-found/ui/`) |
| ไอคอนช่องรหัสผ่าน 🔒 → 🙈 ตอนพิมพ์ → 🐵 ตอนโชว์รหัส | Login, Register | `PeekingMonkey` (`shared/ui/`) |
| การ์ดส่ายหัว | submit Login/Register ไม่ผ่าน | `shakeElement` + `data-auth-card` ใน `AuthLayout` |
| ยาม 💂 หลังเชือกกั้น คลิกแล้วส่ายหัว + เปลี่ยนคำพูด, 5 ครั้งมี toast | User Management ตอนไม่ใช่ admin | `NoEntryGuard` (`pages/user-management/ui/`), prop `visual` ของ `PageState` |
| ช่าง 👷 ตอกค้อน แถบค้างที่ 99% คลิกแล้วได้ข้อแก้ตัว, 5 ครั้งขอเพิ่มงบ | หน้า Coming soon ของแผนกอื่น | `ConstructionScene` (`shared/ui/`), keyframe `hammer` |
| ตัวหิวไฟล์แทนไอคอนอัปโหลด: 🥺 หิว → 😮 อ้าปากตอนลากไฟล์ → 😋 เคี้ยว / 🤢 ถ้าไม่ใช่ .xlsx / .csv → 🥵 5 ไฟล์+ → 🤔 ย่อยตอน preview/commit → 😌 "เอิ้ก~" / 😵‍💫 ถ้า import มีไฟล์พัง | Data Import | `HungryMascot` (`pages/data-import/ui/`), mood คำนวณใน `data-import-page.tsx`, keyframe `chew`, `burp` |
| เล่นกับเวลางาน 08:30–17:30 พักเที่ยง 12:00–13:00: toast ตามเวลา (เริ่มงาน, ชาตรามือ 9:00, ขนม 10:00, ก่อน/หลังพัก, บ่ายสาม, เลิกงาน + พลุ, OT 19:00), ทักตอนเปิดเว็บก่อนเวลา/ช่วงพัก/หลังเลิกงาน, เตือนยืดเส้นทุก 2 ชม., คำทักทาย topbar ตามช่วงเวลา — วันธรรมดาเท่านั้น วันละครั้งต่ออัน | ทั้งแอป | เวลาอยู่ที่ `shared/lib/work-hours.ts` (แก้ที่เดียว), ข้อความ toast อยู่ที่ `shared/lib/workday-nudge-copy.ts`, `WorkdayNudges` (`app/ui/`), `greetingFor` ใน `topbar.tsx` — ตารางเวลาดูด้านล่าง |

### เวลาที่ toast ขึ้น (workday nudges)

ข้อความทั้งหมดอยู่ใน `shared/lib/workday-nudge-copy.ts` (`SCHEDULE`, `ON_OPEN`) ตารางนี้คัดมาจากโค้ด ณ 20 ต.ค. 2026 ถ้าแก้โค้ดแล้วให้แก้ตารางนี้ด้วย

**ลองดูได้ทันทีโดยไม่ต้องรอเวลา:** รัน `pnpm dev` → Profile → Preferences → **Preview time-of-day toast** เลือกชั่วโมง:นาทีแล้วกด **Show** (แถวนี้ขึ้นเฉพาะ dev ใช้ `import.meta.env.DEV`, ไม่สนกฎวันธรรมดา/วันละครั้ง, ต้องเปิด Fun Extras อยู่)

ตามเวลา — ขึ้นตอนเว็บเปิดอยู่ในนาทีนั้นหรืออีก 2 นาทีถัดไป (แท็บที่อยู่เบื้องหลังเช็กเวลาราวนาทีละครั้ง) วันธรรมดา วันละครั้งต่อเวลา:

| เวลา | ข้อความ (TH) |
|---|---|
| 08:30 | ☕ 8:30 แล้ว เริ่มงาน! วันนี้ปังแน่นอน |
| 09:00 | 🧋 อ่อมมั้ย สั่งชาตรามือมั้ย |
| 10:00 | 🍪 สิบโมงแล้ว หาขนมรองท้องหน่อยมั้ย |
| 11:50 | ⏳ อีก 10 นาทีพักเที่ยง อดทนอีกนิด |
| 12:00 | 🍚 เที่ยงแล้ว! ไปกินข้าวๆ |
| 12:55 | 🥲 อีก 5 นาทีหมดเวลาพักแล้วนะ… |
| 13:00 | 💪 บ่ายโมงแล้ว กลับมาลุยต่อ! |
| 15:00 | 😪 บ่ายสามแล้ว ง่วงมั้ย ไปชงกาแฟก่อน |
| 17:20 | 🎒 อีก 10 นาทีเลิกงาน เก็บของได้แล้ว |
| 17:30 | 🏃 5 โมงครึ่งแล้ว เลิกงาน! กลับบ้านได้ 🎉 + พลุ |
| 19:00 | 🌙 หนึ่งทุ่มแล้ว OT เหรอ… สู้ ๆ นะ |

ตอนเปิดเว็บ — ทักครั้งเดียวต่อวันต่อช่วง ขึ้นหลังเปิด 1.5 วิ (ถ้าตรงกับเวลาในตารางบนพอดี จะขึ้นอันบนแทน):

| ช่วงเวลา | ข้อความ (TH) |
|---|---|
| 05:00–08:29 | ☀️ มาก่อนเวลางานอีกแล้ว ขยันจัง |
| 12:00–12:59 | 😅 พักเที่ยงอยู่นะ ยังจะมาดูยอดอีก |
| 17:30 เป็นต้นไป | 👀 เลิกงานแล้วยังไม่กลับบ้านอีก |

อื่น ๆ: ระหว่างเวลางาน (08:30–12:00, 13:00–17:30) ถ้าเปิดแท็บค้างไว้ครบ 2 ชม. จะขึ้น 🧘 "ทำงานมา 2 ชม. แล้ว ลุกไปยืดเส้น ดื่มน้ำหน่อย" (ออกจากแท็บเกิน 10 นาทีนับใหม่) — อันนี้ไม่มีใน Preview เวลาอื่นที่ไม่อยู่ในสองตารางนี้ (เช่น 00:00–04:59, 14:00) ไม่มีอะไรขึ้น — กด Show แล้วจะบอกว่า "No toast at this time"

ตัดสินใจไว้ว่า **ไม่ทำ** (เพื่อไม่ให้ dashboard ดูรก): แถวโผล่ทีละแถว (stagger), แถววิ่งตอน sort, animate ความกว้างคอลัมน์ตอน Customize Columns

---

## 13. Figma

- ไฟล์ **JSW-Dashboard-Platform**: https://www.figma.com/design/TU8KKE5b6575Cl2u4ynK4K/JSW-Dashboard-Platform
- **ดีไซน์ปัจจุบันอยู่ที่ canvas "High-Fi Wireframe"** (`745:2175`) — frame ID เก่าที่เคยใช้ (เช่น Dashboard `1032:2916`) เป็น wireframe สีเทารุ่นก่อน ไม่ต้องใช้แล้ว
- **ข้าม frame ที่ชื่อมี** "Don't Use", "Draft", "Old Draft", "[DRAFT — Reduced Scope]" — เป็นของเก่า
- Frame หลัก (High-Fi): Login `3996:18955`, Register `3996:18936`, Dashboard `3092:13182`, Today's Focus `3092:6239`, Monthly Dashboard `3937:11173`, Creator & Content Reports (section) `3946:11309`, Daily Sales `3950:10927`, Official Live `3955:11094`, Affiliate Live `3961:11008`, Content Graphic `3966:10945`, KOL Assignments `3969:11096`, Promotion Campaigns `3974:11171`, Data Import `3940:11191`, Brands `3980:11284`, KOL Management `3981:11350`, Monthly Targets `3983:11409`, User Management `3983:11610`, Profile `3997:10438`, Department Coming Soon (FDA) `4376:24529`, Not Found `4376:24233`
- **เทียบกับเว็บล่าสุด 19 ต.ค.:** โครงทุกหน้าตรงกันแล้ว ส่วนที่เว็บใหม่กว่า Figma: ลิงก์ไปโปรไฟล์ creator ใน KOL Management, ไอคอน external link ของ "Open Post", empty state ใหม่, avatar แบบ DiceBear, การ์ด Security ซ่อนสำหรับ admin และ animation ทั้งหมด (ข้อ 12)
- **Prototype:** dropdown แผนกใน sidebar เปิด overlay "Department Dropdown Menu - Sidebar" — เลือก FDA ไปหน้า Coming Soon, เลือก Marketing กลับ Dashboard

---

## 14. Repo KOL (App 1)

- Repo: `github.com/swift-dynamics/jsw-kol-frontend` (local: `KOL/jsw-tool-frontend`), branch หลัก `develop`, รันที่ port `5173` (`pnpm dev`)
- เอกสาร API อยู่ในโฟลเดอร์ `docs/` ของ repo นั้น (`api-endpoint-catalog.md`, `api-calls-by-screen.md`, ...)
- **`develop` คือขอบเขตงานที่ส่งมอบ** branch ต่อไปนี้ตั้งใจไม่ merge:

| Branch | สถานะ |
|---|---|
| `feat/extras-all-feature` | **ตั้งใจแยกไว้** — งานเพิ่มเติมที่ทำล่วงหน้าไว้ให้คนถัดไปหยิบไปใช้ ไม่อยู่ในขอบเขตที่ส่งมอบ |
| `feat/reports-page` | หน้า Reports ใช้ mock data ยังไม่เสร็จ ต่อจาก extras (มีโน้ตสถานะใน `src/widgets/reports/index.ts`) |
| `feat/forgot-password`, `feat/content-revision-history` | เก็บไว้ก่อน ยังไม่ได้ตัดสินใจ |
| `fix/signin-csrf-token` | น่าจะแก้ใน develop ไปแล้ว ตรวจก่อนใช้ |
| `chore/docker-compose-dev` | ไม่ได้ใช้ อยู่แค่ในเครื่อง |

- README ของ repo KOL ยังเป็น template ของ TanStack ควรเขียนใหม่
