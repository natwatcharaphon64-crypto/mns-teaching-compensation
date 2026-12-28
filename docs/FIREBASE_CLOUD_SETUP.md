# คู่มือเชื่อมต่อระบบ Cloud (Firebase Auth + Firestore) และ LINE Webhook — ระยะที่ 2–4

ระบบรายงานค่าตอบแทนการสอน หลักสูตรพยาบาลศาสตรมหาบัณฑิต ทำงานได้ทันทีแบบ **Local Mode** บนเบราว์เซอร์ และรองรับการอัปเกรดเป็น **Cloud Mode (ใช้งานร่วมกันหลายคนแบบเรียลไทม์)** ผ่าน Firebase ฟรี (Spark Plan) โดยใช้ไฟล์ Security Rules ระดับ PDPA ที่เตรียมไว้ใน Repository นี้แล้ว

---

## ขั้นตอนที่ 1: สร้างโปรเจกต์ Firebase
1. ไปที่ [Firebase Console](https://console.firebase.google.com/) และสร้างโปรเจกต์ใหม่ (เช่น `mns-compensation`)
2. เปิดใช้งาน **Authentication** → เลือก Sign-in method: **Google** และ/หรือ **Email/Password**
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
- `approver`: ประธานหลักสูตร / คณบดี (อนุมัติ ส่งกลับแก้ไข จัดการสิทธิ์และข้อมูลทั้งหมด)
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
