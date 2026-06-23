# คู่มือติดตั้งและ Integrate — ฟอร์มสมัครครีเอเตอร์/KOL ของ Pasta Ama

> ฟอร์มนี้ให้ **ตัวครีเอเตอร์/KOL เป็นคนกรอกเอง** เพื่อสมัครมาร่วมทำคอนเทนต์กับ
> Pasta Ama ข้อมูลจะเข้าไปให้ฝ่ายการตลาดพิจารณา

เอกสารนี้สำหรับทีม MA / ผู้ดูแลเว็บไซต์ อ่านจบแล้วติดตั้งได้ทันที
ฟอร์มนี้เป็น **เว็บหน้าเดียวแบบ static (HTML/CSS/JS ล้วน)** ไม่มี build step
ไม่ต้องใช้ Node/เซิร์ฟเวอร์ และเก็บข้อมูลหลังบ้านด้วย **Google Sheet** (ฟรี)

---

## ภาพรวมระบบ

```
KOL กรอกใบสมัคร (index.html)
        │  POST (JSON)
        ▼
Google Apps Script Web App  ──►  Google Sheet (แท็บ "Applications")
```

ผลงาน (portfolio) ไม่ได้อัปโหลดเข้าระบบ — KOL แปะ **ลิงก์** (โพสต์/โฟลเดอร์ Google Drive/
โปรไฟล์) เท่านั้น จึงไม่ต้องมีพื้นที่เก็บไฟล์

---

## ส่วนที่ 1 — ตั้งค่าหลังบ้าน (Google Sheet) ⏱️ ~10 นาที

> ✅ โค้ดผูกกับชีตใบนี้ไว้แล้ว (ระบุ `SHEET_ID` ไว้ในไฟล์ `backend/Code.gs`):
> <https://docs.google.com/spreadsheets/d/1Onj4zVflU_ItRMXvy40_wUyoa7cmmtCe4ipF0tv_UgY/edit>
> ข้อมูลที่ส่งมาจะไปลงแท็บ `Applications` ของชีตนี้โดยอัตโนมัติ
> (ถ้าจะเปลี่ยนชีต ให้แก้ค่า `SHEET_ID` ที่บรรทัดบนๆ ของ `Code.gs`)

1. เปิด **ชีตที่ผูกไว้** (ลิงก์ด้านบน) แล้วไปเมนู **Extensions ▸ Apps Script**
2. ลบโค้ดตัวอย่างทั้งหมด แล้วคัดลอกเนื้อหาจากไฟล์ **`backend/Code.gs`** มาวาง กด 💾 บันทึก
3. ที่แถบเครื่องมือด้านบน เลือกฟังก์ชัน **`setup`** แล้วกด **Run**
   - ครั้งแรกจะขอสิทธิ์ → กด *Review permissions* → เลือกบัญชี (บัญชีที่เป็นเจ้าของชีต) → *Advanced* → *Go to (project)* → *Allow*
   - เมื่อรันเสร็จ จะมีแท็บ `Applications` พร้อมหัวคอลัมน์ในชีตนี้
4. กด **Deploy ▸ New deployment**
   - ไอคอนเฟือง ⚙️ ข้าง "Select type" → เลือก **Web app**
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - กด **Deploy** แล้ว **คัดลอก Web app URL** (ลงท้ายด้วย `/exec`)
5. ทดสอบ: เปิด URL นั้นในเบราว์เซอร์ ควรเห็นข้อความ `{"ok":true,...}`

> 🔁 ทุกครั้งที่แก้ `Code.gs` ต้องกด **Deploy ▸ Manage deployments ▸ ✏️ Edit ▸ Version: New version ▸ Deploy** เพื่อให้มีผล

---

## ส่วนที่ 2 — เชื่อมฟอร์มเข้ากับหลังบ้าน ⏱️ ~1 นาที

เปิดไฟล์ **`assets/app.js`** บรรทัดบนสุด แล้ววาง URL จากขั้นที่ 1 ข้อ 5:

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/XXXXX/exec";
```

> ถ้าปล่อยว่าง (`""`) ฟอร์มจะอยู่ใน **โหมด DEMO** — กดส่งได้ ขึ้นหน้าจอสำเร็จ
> แต่ไม่บันทึกข้อมูลจริง (เหมาะกับการพรีวิวก่อนต่อหลังบ้าน)

---

## ส่วนที่ 3 — นำขึ้นออนไลน์ (เลือก 1 วิธี)

### วิธี A — โฮสต์เป็นหน้าเดี่ยวแล้วฝังด้วย iframe ✅ แนะนำ (ง่ายสุด ไม่กระทบเว็บเดิม)

1. นำทั้งโฟลเดอร์นี้ขึ้นโฮสต์ static ที่ใดก็ได้:
   - **Vercel:** ลากโฟลเดอร์ทั้งหมดเข้า <https://vercel.com/new> (ไม่ต้องตั้งค่า build) หรือใช้ `vercel` CLI
   - หรือ Netlify / Cloudflare Pages / GitHub Pages / เว็บโฮสต์เดิมก็ได้ (อัปโหลดไฟล์ตามปกติ)
2. (ทางเลือก) ชี้ subdomain เช่น `form.pastaama.com` มาที่โฮสต์นั้นผ่าน DNS
3. ฝังลงหน้าเว็บแบรนด์ด้วยโค้ดนี้ (ดูตัวอย่างเต็มใน `embed-example.html`):

```html
<iframe
  src="https://form.pastaama.com"
  title="Pasta Ama KOL Campaign Form"
  style="width:100%; min-height:1700px; border:0; border-radius:12px;"
  loading="lazy">
</iframe>
```

### วิธี B — รวมเข้าโค้ดเว็บเดิมโดยตรง

ถ้าต้องการให้เป็นหน้าหนึ่งในเว็บปัจจุบัน (เช่น `/kol-campaign`):
- คัดเนื้อหาใน `<main>` ของ `index.html` ไปวางใน template/หน้าเว็บเดิม
- โหลด `assets/styles.css`, `assets/i18n.js`, `assets/app.js` และวางไฟล์ `assets/logo.svg`
- คลาส CSS ทั้งหมดขึ้นต้นเฉพาะ (`.card`, `.field`, `.btn`...) — หากชนกับสไตล์เว็บเดิม
  แนะนำครอบด้วย wrapper หรือใช้วิธี A (iframe) จะปลอดภัยกว่า

---

## ปรับแต่งภายหลัง (ทำเองได้ ไม่ต้องเขียนโปรแกรม)

| อยากแก้อะไร | แก้ที่ไฟล์ |
|---|---|
| ข้อความ/คำ (ไทย-อังกฤษ) | `assets/i18n.js` |
| สี / ฟอนต์ / ดีไซน์ | `assets/styles.css` (ตัวแปรสีอยู่บนสุดในบล็อก `:root`) |
| รายชื่อสาขาใน dropdown | `index.html` (`<select id="preferredBranch">`) + ชื่อสาขา 2 ภาษาที่ `assets/i18n.js` (คีย์ `br_*`) |
| คอลัมน์ที่บันทึกลงชีต | `backend/Code.gs` (ตัวแปร `COLUMNS`) |
| เปลี่ยนชีตปลายทาง | `backend/Code.gs` (ตัวแปร `SHEET_ID`) |
| โลโก้ | แทนที่ `assets/logo.svg` |

---

## ข้อควรรู้ / เกร็ดเทคนิค

- การส่งข้อมูลใช้ `fetch(..., { mode: "no-cors" })` เพื่อเลี่ยงปัญหา CORS ของ Apps Script
  ผลที่ตามมา: ฝั่งเว็บจะ "ส่งแล้วถือว่าสำเร็จ" โดยไม่อ่านคำตอบจากเซิร์ฟเวอร์
  (เป็นวิธีมาตรฐานของฟอร์ม static → Google Sheet) หากต้องการการยืนยันผลแบบเข้มงวด
  ค่อยอัปเกรดเป็น backend จริงภายหลัง
- ฟอร์มรองรับมือถือ/เดสก์ท็อป และมีปุ่มสลับภาษา ไทย/อังกฤษ (จำค่าไว้ใน localStorage)
- ความสูง iframe (`min-height`) อาจต้องปรับเล็กน้อยให้พอดีกับเนื้อหา
