# CLAUDE.md

คำแนะนำสำหรับ Claude (และคนที่มารับงานต่อ) ใน repo นี้ — อ่านก่อนเริ่มงานทุกครั้ง

## เริ่มจากตรงนี้

1. อ่าน **[docs/handover.md](docs/handover.md)** — ภาพรวมระบบ, วิธีรัน, ทุกหน้ากับ API ที่ใช้, สิ่งที่ตั้งใจทำไว้ (ไม่ใช่บั๊ก), งานที่ค้าง, Figma
2. เอกสาร Dashboard ของ Official/Affiliate Live อยู่ที่ [docs/official-live-dashboard.md](docs/official-live-dashboard.md)
3. ถ้าเอกสารกับโค้ดขัดกัน **เชื่อโค้ด** แล้วแก้เอกสารให้ตรง

## รันโปรเจกต์

```bash
pnpm install
pnpm dev        # http://localhost:5175 — ห้ามเปลี่ยน port (redirect URI ของ OAuth ผูกไว้)
```

ต้องมี backend 2 ตัวรันอยู่: `jsw-sales-ops/core` (port 4000) และ Django auth (port 8000) ค่าใน `.env` ไม่อยู่ใน repo ให้ขอจากทีม (ดูตารางใน handover ข้อ 2)

## กฎการทำงาน

- **แตก branch ใหม่จาก `develop` ก่อนแก้ทุกครั้ง** (`feat/…`, `fix/…`, `chore/…`, `docs/…`) ห้ามแก้หรือ commit ตรงบน `develop` หรือ `main`
- **`develop` คือ branch หลัก** merge กลับด้วย `git merge --no-ff` — เมื่อผู้ใช้สั่ง "merge เข้า develop" ให้ push `develop` ด้วยในขั้นตอนเดียวกัน
- **ไม่แตะ `main`** เว้นแต่ผู้ใช้สั่งชื่อ `main` ตรง ๆ
- ก่อน commit: `npx tsc -b --noEmit` ต้องผ่าน และ `pnpm lint` ต้องไม่มี error (warning ที่มีอยู่เดิมดู handover ข้อ 9)
- **ไม่มีเทสต์อัตโนมัติ** — ทุกการแก้ที่เห็นบนหน้าเว็บต้องเปิดเช็กในเบราว์เซอร์จริง (dev server ตั้งไว้ใน `.claude/launch.json` ชื่อ `jsw-dashboard`)
- **database ใช้ร่วมกับอีกเว็บ** — อย่ากด save / commit / delete ข้อมูลจริงเพื่อทดสอบ (เช่น Data Import commit) ถ้าไม่ได้รับอนุญาต

## โครงโค้ด (Feature-Sliced Design)

`src/app` (routes + layout ใน `routes/__root.tsx`) → `src/pages` → `src/widgets` → `src/shared` (api / lib / ui)
layer ล่างห้าม import layer บน และ widget ห้าม import widget ตัวอื่น — เชื่อมกันผ่าน `app/`

## Convention ที่ต้องทำตาม

- **Loading:** `Skeleton` / `TableSkeletonRows` / `ChartSkeleton` — spinner ใช้เฉพาะบนปุ่มที่กำลังทำงาน
- **เปลี่ยน filter แล้วโหลดใหม่:** `placeholderData: keepPreviousData` + หรี่ข้อมูลเก่า (`isPlaceholderData ? "opacity-60"`) แทนการกลับไปโชว์ skeleton
- **ตัวกรองที่ยิง API:** debounce ค่าที่ส่งเข้า query 0.5 วินาทีด้วย `useDebouncedValue` (ไม่ใช่ตัว UI) — date picker ใช้ปุ่ม Apply แทน
- **Modal:** ใส่ `data-modal` ที่ div พื้นหลัง (overlay) เพื่อให้มี animation ตอนปิด, ปิดด้วย Esc (`useEscapeKey`), ถามก่อนปิดถ้ายังไม่ save (`useUnsavedChangesGuard`)
- **กล่องยืนยัน:** ใช้ `ConfirmDialog` (`shared/ui/confirm-dialog.tsx`) พร้อม `tone` danger / warning / success / default — ห้ามทำ modal ยืนยันขึ้นมาเอง
- **Tab / segmented control:** ใช้ `ViewToggle` หรือ `useSlidingIndicator` + `SlidingIndicator` (ปุ่มที่ active ใส่ `data-active`) — ห้ามทาสีพื้นหลังที่ปุ่ม active เอง
- **Animation ใหม่ทุกตัว** ต้องมี `motion-reduce:animate-none` / `motion-reduce:transition-none` — รายการ animation ที่มีทั้งหมดดู handover ข้อ 12
- **ชื่อแบรนด์:** API ส่ง brand code มา — แสดงผลด้วย `useBrandName()` (`shared/model/brands.ts`) ห้ามโชว์ code ตรง ๆ ค่าใน query / Select ยังเป็น code
- **`<SelectValue>`** ต้องส่ง render function ให้แสดง label: `<SelectValue>{(v) => LABEL[v] ?? v}</SelectValue>`
- **หน้า Official Live, Affiliate Live, Content Graphic ดูอย่างเดียวถาวร** (`CAN_EDIT = false`) — โค้ดฟอร์มเก็บไว้ ไม่ต้องลบ ไม่ต้องเปิด
- ตาราง / ปุ่ม / สี ทำตาม Figma

## Figma

- ไฟล์ `TU8KKE5b6575Cl2u4ynK4K` (JSW-Dashboard-Platform) — ใช้ canvas **"High-Fi Wireframe"** (`745:2175`) frame ID ของแต่ละหน้าอยู่ใน handover ข้อ 13 ข้าม frame ที่ชื่อมี Draft / Don't Use
- **ตารางใน Figma เป็น auto-layout:** ซ่อน cell ด้วยการเปลี่ยน fill ให้เท่าสีพื้น ไม่ใช่ `visible = false` (คอลัมน์จะเลื่อน) และเรียงแถวด้วย `insertChild` ไม่ใช่ `.x` / `.y`
- **sidebar / topbar เป็น component instance:** ลบ layer ข้างในไม่ได้ ให้ซ่อนด้วย `visible = false` แทน
- การ resize / ย้ายตำแหน่งบางครั้งไม่ติดภายใน `use_figma` call เดียว — อ่านค่าซ้ำใน call ถัดไปเพื่อยืนยันเสมอ

## อื่น ๆ ที่ควรรู้

- App 1 (KOL tool) กับ App นี้เป็น OAuth client คนละตัว logout ฝั่งหนึ่งไม่ทำให้อีกฝั่ง logout — ตั้งใจไว้
- ทิศทางระยะยาว: เปลี่ยนการกรอกมือเป็นอัปโหลด Excel ทั้งระบบ (ยังไม่ได้วางแผน)
- KPI card ของ Dashboard มี sparkline รายวันจาก `GET /daily-sales` (`pages/dashboard/model/use-kpi-trends.ts`) — ROAS ใช้เส้นประเทียบช่วงก่อนหน้าแทน bar เดิมแล้ว (20 ต.ค.)
