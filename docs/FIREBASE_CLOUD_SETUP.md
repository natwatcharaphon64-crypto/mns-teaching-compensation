# คู่มือตั้งค่าล็อกอินผ่าน Gmail (Google OAuth 2.0 / Firebase Auth) และ LINE Webhook

ระบบรายงานค่าตอบแทนการสอน หลักสูตรพยาบาลศาสตรมหาบัณฑิต รองรับการล็อกอินผ่าน **บัญชี Gmail / Google Account** ได้ 2 วิธีบน GitHub Pages (https://natwatcharaphon64-crypto.github.io/mns-teaching-compensation/):

- **วิธีที่ 1 (เร็วที่สุด — ไม่ต้องตั้งค่าฐานข้อมูล)**: ใส่เฉพาะ **Google OAuth 2.0 Web Client ID**
- **วิธีที่ 2 (ใช้งานร่วมกันหลายเครื่องแบบเรียลไทม์)**: เชื่อมต่อ **Firebase Auth + Cloud Firestore** พร้อม Security Rules ระดับ PDPA

---

## วิธีที่ 1: เปิดล็อกอิน Gmail จริงด้วย Google OAuth 2.0 Client ID (3 นาที)
1. ไปที่ [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials)
2. กด **+ Create Credentials → OAuth client ID** → เลือก Application type: **Web application**
3. ในช่อง **Authorized JavaScript origins** ให้เพิ่ม:
   - `https://natwatcharaphon64-crypto.github.io`
4. คัดลอก **Client ID** (`xxxx.apps.googleusercontent.com`)
5. เปิดเว็บแอป → กดปุ่ม **เข้าสู่ระบบด้วย Gmail → ตั้งค่า Google OAuth Client ID** (หรือเมนู **สำรองข้อมูล / Cloud & PDPA**) → วาง Client ID และกำหนดอีเมลผู้อนุมัติ / เจ้าหน้าที่ → กดบันทึก
6. จากนั้นกด **ดำเนินการต่อด้วย Google (Gmail)** เพื่อล็อกอินด้วยบัญชี Gmail จริงได้ทันที (ระบบจะจับคู่สิทธิ์ `Approver` / `Staff` / `Lecturer` ให้อัตโนมัติตามอีเมล)

---

## วิธีที่ 2: เชื่อมต่อ Firebase Auth + Firestore (Cloud Mode)

### ขั้นตอนที่ 1: สร้างโปรเจกต์ Firebase
1. ไปที่ [Firebase Console](https://console.firebase.google.com/) และสร้างโปรเจกต์ใหม่ (เช่น `mns-compensation`)
2. เปิดใช้งาน **Authentication** → เลือก Sign-in method: **Google** และ/หรือ **Email/Password**
   - เพิ่มโดเมน `natwatcharaphon64-crypto.github.io` ใน **Authentication → Settings → Authorized domains**
3. เปิดใช้งาน **Cloud Firestore** → เลือกภูมิภาค `asia-southeast1 (Singapore)`

## ขั้นตอนที่ 2: ติดตั้ง Security Rules และ Indexes
ไฟล์กำหนดสิทธิ์ตามบทบาท (RBAC) และการคุ้มครองข้อมูลส่วนบุคคล (PDPA) อยู่ใน Repository แล้ว:
- `firestore.rules` — จำกัดสิทธิ์ 3 ระดับ (`staff`, `approver`, `lecturer`), แยกเอกสาร `settings/program` ออกจาก `settings/integrations` (เก็บ Webhook URL เฉพาะเจ้าหน้าที่/ผู้อนุมัติ), ล็อกให้อาจารย์อ่านได้เฉพาะข้อมูลที่ `lecturerEmail` ตรงกับอีเมลของตนเอง, และล็อก `audit_logs` แบบเพิ่มได้อย่างเดียว (ห้ามแก้ไข/ลบ)
- `firestore.indexes.json` — ดัชนีสำหรับคิวอนุมัติ, ตัวกรองรายปี/ประเภทอาจารย์, และ Audit Log

ติดตั้งด้วย Firebase CLI:
```bash
npx firebase-tools@latest login
npx firebase-tools@latest use --add   # เลือกโปรเจกต์ของคุณ
npx firebase-tools@latest deploy --only firestore:rules,firestore:indexes
```

## ขั้นตอนที่ 3: กำหนดบทบาทผู้ใช้เริ่มต้นใน Firestore
สร้างเอกสารในคอลเลกชัน `users/{uid}` (ใช้ UID จากหน้า Authentication ของ Firebase):
```json
{
  "email": "chair@nursing.ac.th",
  "displayName": "รศ.ดร. วิภาดา ศิริเจริญ",
  "role": "approver",
  "active": true
}
```
ค่า `role` ที่รองรับ:
- `super_admin`: ผู้ดูแลระบบสูงสุด (ค่าเริ่มต้น: `watcharaphon.c@bcn.ac.th` — มีสิทธิ์สูงสุดครบทุกฟังก์ชัน รวมถึงอนุมัติ จัดการสิทธิ์ผู้ใช้ ตั้งค่า OAuth/Cloud และ PDPA)
- `approver`: ประธานหลักสูตร / คณบดี (อนุมัติ ส่งกลับแก้ไข จัดการข้อมูลทั้งหมด)
- `staff`: เจ้าหน้าที่หลักสูตร (บันทึก แก้ไข นำเข้า ส่งออก และบันทึกสถานะจ่ายแล้ว)
- `lecturer`: อาจารย์ผู้สอน (ดูได้เฉพาะรายการและสรุปภาษี 50 ทวิ ของอีเมลตนเอง)

## ขั้นตอนที่ 4: เชื่อมต่อจากหน้าเว็บแอป
1. ใน Firebase Console → **Project Settings → Your apps → Web App (`</>`)** คัดลอกค่า `firebaseConfig` (`apiKey`, `authDomain`, `projectId`, `appId`)
2. เปิดเว็บแอป → กดเมนูด้านซ้าย **สำรองข้อมูล / Cloud & PDPA**
3. วางค่า `firebaseConfig` แล้วกด **บันทึกและเชื่อมต่อ Firebase Cloud**

## ขั้นตอนที่ 5: เชื่อมต่อแจ้งเตือน LINE / Email (Webhook)
1. สร้าง Webhook URL จากบริการอัตโนมัติ (เช่น Google Apps Script, Make, n8n หรือ LINE Messaging API Bridge)
2. นำ URL ไปวางในเมนู **เกณฑ์อัตราและงบประมาณ → แท็บแจ้งเตือน Webhook / LINE**
3. เมื่อมีรายการรออนุมัติหรือเปลี่ยนสถานะ สามารถกดปุ่ม **ส่งแจ้งเตือน Webhook** หรือ **คัดลอกข้อความแจ้งเตือน** ได้จากกระดิ่งแจ้งเตือนมุมขวาบนและหน้าคิวอนุมัติ
