/**
 * ============================================================================
 * ระบบบริหารจัดการหลักสูตรพยาบาลศาสตรมหาบัณฑิต (พย.ม.)
 * Google Sheets + Apps Script Central Database Backend (v1.0)
 * ============================================================================
 * วิธีติดตั้ง (ใช้เวลา ~3 นาที):
 * 1. สร้าง Google Sheet ใหม่ใน Google Drive ของคณะ/หลักสูตร
 * 2. เมนู ส่วนขยาย (Extensions) -> Apps Script
 * 3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดไฟล์นี้ลงไป กดบันทึก (Ctrl+S)
 * 4. (เลือกทำ) ตั้งค่ารหัสเชื่อมต่อ API_KEY ด้านล่าง หรือเว้นว่างไว้ก็ได้
 * 5. กด "การทำให้ใช้งานได้ (Deploy)" -> "การทำให้ใช้งานได้รายการใหม่ (New deployment)"
 *    - ประเภท: เว็บแอป (Web app)
 *    - ดำเนินการในฐานะ (Execute as): ตัวฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 6. คัดลอก Web App URL (ลงท้ายด้วย /exec) ไปวางในหน้าเว็บแอปเมนู
 *    "สำรองข้อมูล / Cloud & PDPA" -> "เชื่อมต่อฐานข้อมูลกลาง Google Sheets"
 * ============================================================================
 */

// (ไม่บังคับ) ตั้งรหัสเชื่อมต่อให้ตรงกับช่อง API Key ในหน้าเว็บแอปเพื่อความปลอดภัยเพิ่มเติม
// หากเว้นว่าง '' ระบบจะรับคำขอจากหน้าเว็บแอปโดยไม่ต้องใส่รหัส
const API_KEY = '';

// อีเมล Super Admin ถาวร
const PRIMARY_SUPER_ADMIN = 'watcharaphon.c@bcn.ac.th';

// ชื่อชีตภาษาไทยใน Google Sheets (เปิดดูและแก้ไขเป็นตารางได้โดยตรง)
const SHEET_NAMES = {
  entries: 'รายการค่าตอบแทน',
  lecturers: 'ทะเบียนอาจารย์',
  courses: 'ทะเบียนรายวิชา',
  projects: 'โครงการหลักสูตร',
  settings: 'ตั้งค่าระบบ',
  audit: 'ประวัติการใช้งาน'
};

// หัวคอลัมน์ภาษาไทยของแต่ละชีต
const HEADERS = {
  entries: [
    'id', 'ปีการศึกษา', 'ภาคการศึกษา', 'รหัสวิชา', 'ชื่อรายวิชา',
    'ตำแหน่งวิชาการ', 'ชื่ออาจารย์', 'อีเมลอาจารย์', 'ประเภทอาจารย์',
    'หมวดค่าตอบแทน', 'รายละเอียดลักษณะงาน', 'รูปแบบคำนวณ', 'จำนวน', 'หน่วย',
    'อัตรา', 'จำนวนเงิน', 'วันที่จ่าย', 'สถานะ', 'ผู้อนุมัติ',
    'หมายเหตุอนุมัติ', 'หลักฐานแนบ(JSON)', 'หมายเหตุ', 'อัปเดตล่าสุด',
    'วันที่สอน/สอบ', 'เวลาเริ่ม', 'เวลาสิ้นสุด'
  ],
  lecturers: [
    'id', 'ตำแหน่งวิชาการ', 'ชื่อ-นามสกุล', 'ประเภทอาจารย์',
    'สังกัด/แหล่งฝึก', 'อีเมล', 'ธนาคาร', 'เลขบัญชีธนาคาร'
  ],
  courses: [
    'id', 'รหัสวิชา', 'ชื่อรายวิชา', 'หน่วยกิต', 'ชั่วโมงมาตรฐาน', 'ภาคที่เปิดสอน'
  ],
  projects: [
    'id', 'รหัสโครงการ', 'ชื่อโครงการ', 'ปีงบประมาณ', 'ปีการศึกษา', 'กลุ่มงาน/ฝ่าย',
    'ผู้รับผิดชอบ', 'อีเมลผู้รับผิดชอบ', 'ประเด็นยุทธศาสตร์(JSON)', 'กลยุทธ์/แผนงานของคณะ',
    'มาตรฐานการศึกษา/ตัวชี้วัด', 'ประเภทโครงการ', 'หลักการและเหตุผล', 'วัตถุประสงค์โครงการ',
    'ตัวชี้วัดโครงการ', 'ผลผลิตโครงการ', 'เป้าหมายเชิงปริมาณและคุณภาพ', 'กิจกรรม(JSON)',
    'กลุ่มเป้าหมาย', 'จำนวนผู้เข้าร่วมตามแผน', 'สถานที่ดำเนินงาน', 'วันเริ่มต้น', 'วันสิ้นสุด',
    'งบประมาณแผน', 'งบประมาณใช้จริง', 'แหล่งงบประมาณ', 'สถานะ', 'ผลสำเร็จตัวชี้วัด', 'อัปเดตล่าสุด'
  ],
  settings: [
    'key', 'value_json', 'updatedAt'
  ],
  audit: [
    'id', 'วัน-เวลา', 'ผู้ดำเนินการ', 'บทบาท', 'กิจกรรม', 'ประเภทเป้าหมาย', 'รหัสเป้าหมาย', 'รายละเอียด'
  ]
};

/**
 * เพิ่มเมนูพิเศษในแถบด้านบนของ Google Sheets เพื่อสั่งสร้างหัวตารางได้ทันที
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('🎓 ระบบค่าตอบแทน พย.ม.')
      .addItem('สร้าง / ตรวจสอบชีตทั้ง 5 แผ่นงาน', 'initializeDatabaseSheets')
      .addToUi();
  } catch (e) {
    // ไม่ทำงานเมื่อเรียกผ่าน Web App
  }
}

/**
 * สร้างทั้ง 5 ชีตพร้อมจัดรูปแบบหัวตารางอัตโนมัติ (ปลอดภัย ไม่ลบข้อมูลเดิม)
 */
function initializeDatabaseSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_NAMES).forEach(function (key) {
    ensureSheet_(ss, SHEET_NAMES[key], HEADERS[key]);
  });
  return {
    ok: true,
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    sheets: Object.keys(SHEET_NAMES).map(function (k) { return SHEET_NAMES[k]; })
  };
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  const lastRow = sh.getLastRow();
  if (lastRow === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground('#1d4ed8')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');
    sh.setFrozenRows(1);
    for (let c = 1; c <= headers.length; c++) {
      sh.setColumnWidth(c, c === 1 ? 140 : 165);
    }
  }
  return sh;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyApiKey_(provided) {
  const configured = (PropertiesService.getScriptProperties().getProperty('API_KEY') || API_KEY || '').trim();
  if (!configured) return true;
  return String(provided || '').trim() === configured;
}

function normalizeEmail_(email) {
  return String(email || '').trim().toLowerCase();
}

function safeJsonParse_(str, fallback) {
  if (!str) return fallback;
  try { return JSON.parse(str); } catch (e) { return fallback; }
}

/**
 * แปลงแถวจากชีตเป็น Array ของ Object โดยใช้ชื่อหัวคอลัมน์หรือตำแหน่งมาตรฐาน
 */
function readEntries_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.entries, HEADERS.entries);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const hasData = r.some(function (c) { return String(c || '').trim() !== ''; });
    if (!hasData) continue;
    const qty = Number(r[12]) || 0;
    const rate = Number(r[14]) || 0;
    let amount = Number(r[15]);
    if (!isFinite(amount) || (amount === 0 && qty > 0 && rate > 0)) {
      amount = Math.round(qty * rate * 100) / 100;
    }
    const calcMode = String(r[11] || '').trim() === 'direct' ? 'direct' : 'formula';
    out.push({
      id: String(r[0] || ('ent_sheet_' + (i + 1))).trim(),
      academicYear: String(r[1] || '2569').trim(),
      semester: String(r[2] || '1').trim(),
      courseCode: String(r[3] || '-').trim(),
      courseName: String(r[4] || '').trim(),
      academicRank: String(r[5] || '').trim(),
      lecturerName: String(r[6] || '').trim(),
      lecturerEmail: normalizeEmail_(r[7]),
      lecturerType: String(r[8] || 'อาจารย์ผู้สอน').trim(),
      category: String(r[9] || 'teaching').trim(),
      subType: String(r[10] || '').trim(),
      calcMode: calcMode,
      quantity: qty || 1,
      unit: String(r[13] || (calcMode === 'direct' ? 'รายการ' : 'ชั่วโมง')).trim(),
      rate: rate,
      amount: amount || 0,
      taxRate: 0,
      paymentDate: formatDateCell_(r[16]),
      activityDate: formatDateCell_(r[23]),
      activityTimeStart: formatTimeCell_(r[24]),
      activityTimeEnd: formatTimeCell_(r[25]),
      status: String(r[17] || 'รออนุมัติ').trim(),
      approvedBy: String(r[18] || '').trim(),
      approvalNote: String(r[19] || '').trim(),
      attachments: safeJsonParse_(String(r[20] || ''), []),
      note: String(r[21] || '').trim()
    });
  }
  return out;
}

function formatDateCell_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Bangkok', 'yyyy-MM-dd');
  }
  return String(val).trim();
}

function formatTimeCell_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Bangkok', 'HH:mm');
  }
  return String(val).trim();
}

function readLecturers_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.lecturers, HEADERS.lecturers);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const name = String(r[2] || '').trim();
    if (!name) continue;
    out.push({
      id: String(r[0] || ('lec_sheet_' + (i + 1))).trim(),
      academicRank: String(r[1] || 'อ.ดร.').trim(),
      lecturerName: name,
      defaultLecturerType: String(r[3] || 'อาจารย์ผู้สอน').trim(),
      affiliation: String(r[4] || '').trim(),
      email: normalizeEmail_(r[5]),
      defaultTaxRate: 0,
      bankName: String(r[6] || '').trim(),
      bankAccount: String(r[7] || '').trim(),
      taxId: ''
    });
  }
  return out;
}

function readCourses_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.courses, HEADERS.courses);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const code = String(r[1] || '').trim();
    if (!code) continue;
    out.push({
      id: String(r[0] || ('crs_sheet_' + (i + 1))).trim(),
      courseCode: code,
      courseName: String(r[2] || '').trim(),
      credits: Number(r[3]) || 0,
      defaultHours: Number(r[4]) || 0,
      semesterOffered: String(r[5] || 'ภาค 1').trim()
    });
  }
  return out;
}

function readProjects_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.projects, HEADERS.projects);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const name = String(r[2] || '').trim();
    if (!name) continue;
    out.push({
      id: String(r[0] || ('prj_sheet_' + (i + 1))).trim(),
      projectCode: String(r[1] || '').trim(),
      projectName: name,
      fiscalYear: String(r[3] || '2569').trim(),
      academicYear: String(r[4] || '').trim(),
      department: String(r[5] || 'ด้านวิชาการ').trim(),
      ownerName: String(r[6] || '').trim(),
      ownerEmail: normalizeEmail_(r[7]),
      strategies: safeJsonParse_(String(r[8] || ''), []),
      facultyPlan: String(r[9] || '').trim(),
      eduStandard: String(r[10] || '').trim(),
      projectType: String(r[11] || 'งานยุทธศาสตร์').trim(),
      rationale: String(r[12] || '').trim(),
      objectives: String(r[13] || '').trim(),
      kpiDesc: String(r[14] || '').trim(),
      outputs: String(r[15] || '').trim(),
      targets: String(r[16] || '').trim(),
      activities: safeJsonParse_(String(r[17] || ''), []),
      targetGroup: String(r[18] || '').trim(),
      participantsPlan: Number(r[19]) || 0,
      location: String(r[20] || '').trim(),
      startDate: formatDateCell_(r[21]),
      endDate: formatDateCell_(r[22]),
      budgetPlan: Number(r[23]) || 0,
      budgetActual: Number(r[24]) || 0,
      budgetSource: String(r[25] || '').trim(),
      status: String(r[26] || 'ร่างโครงการ').trim(),
      kpiResult: String(r[27] || 'รอประเมิน').trim(),
      updatedAt: r[28] instanceof Date ? r[28].toISOString() : String(r[28] || '')
    });
  }
  return out;
}

function readSettings_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.settings, HEADERS.settings);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return null;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === 'app_settings') {
      return safeJsonParse_(String(values[i][1] || ''), null);
    }
  }
  return null;
}

function readAuditLogs_(ss) {
  const sh = ensureSheet_(ss, SHEET_NAMES.audit, HEADERS.audit);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const out = [];
  for (let i = values.length - 1; i >= 1 && out.length < 300; i--) {
    const r = values[i];
    if (!r[0] && !r[4]) continue;
    out.push({
      id: String(r[0] || ('aud_' + i)),
      timestamp: r[1] instanceof Date ? r[1].toISOString() : String(r[1] || ''),
      actorName: String(r[2] || ''),
      actorRole: String(r[3] || 'staff'),
      action: String(r[4] || 'EVENT'),
      targetType: String(r[5] || 'system'),
      targetId: String(r[6] || '-'),
      summary: String(r[7] || '')
    });
  }
  return out;
}

function writeTableRows_(sh, headers, rows) {
  const maxCols = headers.length;
  const lastRow = sh.getLastRow();
  if (lastRow > 1) {
    sh.getRange(2, 1, lastRow - 1, Math.max(sh.getLastColumn(), maxCols)).clearContent();
  }
  if (rows.length > 0) {
    // ป้องกัน Google Sheets แปลงรหัสวิชา 0100500101 เป็นตัวเลขจนเลข 0 นำหน้าหาย
    const range = sh.getRange(2, 1, rows.length, maxCols);
    range.setValues(rows);
  }
}

function asText_(v) {
  const s = String(v === null || v === undefined ? '' : v);
  if (!s) return '';
  return /^[0+]/.test(s) ? "'" + s : s;
}

function toEmailList_(val) {
  if (Array.isArray(val)) return val.map(normalizeEmail_).filter(Boolean);
  return String(val || '').split(/[,;\n]+/).map(normalizeEmail_).filter(Boolean);
}

function resolveServerRole_(actorEmail, actorRole, settings, lecturers) {
  const email = normalizeEmail_(actorEmail);
  if (email === PRIMARY_SUPER_ADMIN) return 'super_admin';
  const gCfg = (settings && settings.gmailAuth) || {};
  const superAdmins = toEmailList_(gCfg.superAdminEmails);
  const approvers = toEmailList_(gCfg.approverEmails);
  const staffs = toEmailList_(gCfg.staffEmails);
  if (email && superAdmins.indexOf(email) >= 0) return 'super_admin';
  if (email && approvers.indexOf(email) >= 0) return 'approver';
  if (email && staffs.indexOf(email) >= 0) return 'staff';
  if (email && lecturers && lecturers.some(function (l) { return normalizeEmail_(l.email) === email; })) {
    return 'lecturer';
  }
  if (actorRole === 'lecturer') return 'lecturer';
  return actorRole || 'staff';
}

/**
 * HTTP GET: ping / pull_all / init
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (!verifyApiKey_(p.apiKey)) {
      return jsonOut_({ ok: false, error: 'รหัสเชื่อมต่อ (API Key) ไม่ถูกต้อง' });
    }
    const action = String(p.action || 'ping').trim();
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'init') {
      return jsonOut_(initializeDatabaseSheets());
    }

    const entries = readEntries_(ss);
    const lecturers = readLecturers_(ss);
    const courses = readCourses_(ss);
    const projects = readProjects_(ss);
    const settings = readSettings_(ss);
    const auditLogs = readAuditLogs_(ss);

    if (action === 'ping') {
      return jsonOut_({
        ok: true,
        service: 'MNS Teaching Compensation Google Sheets DB',
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        counts: {
          entries: entries.length,
          lecturers: lecturers.length,
          courses: courses.length,
          projects: projects.length,
          auditLogs: auditLogs.length
        },
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull_all') {
      const actorEmail = normalizeEmail_(p.actorEmail);
      const role = resolveServerRole_(actorEmail, p.actorRole, settings, lecturers);
      let scopedEntries = entries;
      let scopedLecturers = lecturers;
      let scopedAudit = auditLogs;

      // PDPA Row-Level Isolation เมื่ออาจารย์ล็อกอินเข้ามาดึงข้อมูล
      if (role === 'lecturer' && actorEmail) {
        const me = lecturers.find(function (l) { return normalizeEmail_(l.email) === actorEmail; });
        scopedEntries = entries.filter(function (en) {
          return normalizeEmail_(en.lecturerEmail) === actorEmail ||
            (me && en.lecturerName === me.lecturerName);
        });
        scopedLecturers = me ? [me] : [];
        scopedAudit = [];
      }

      return jsonOut_({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        resolvedRole: role,
        entries: scopedEntries,
        lecturers: scopedLecturers,
        courses: courses,
        projects: projects,
        settings: settings,
        auditLogs: scopedAudit,
        serverTime: new Date().toISOString()
      });
    }

    return jsonOut_({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/**
 * HTTP POST: sync_all / append_audit
 * หมายเหตุ: รับข้อมูลแบบ text/plain JSON เพื่อหลีกเลี่ยง CORS Preflight บน GitHub Pages
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = safeJsonParse_(rawBody, {});

    if (!verifyApiKey_(body.apiKey)) {
      return jsonOut_({ ok: false, error: 'รหัสเชื่อมต่อ (API Key) ไม่ถูกต้อง' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = String(body.action || '').trim();
    const nowIso = new Date().toISOString();

    const currentSettings = readSettings_(ss);
    const currentLecturers = readLecturers_(ss);
    const role = resolveServerRole_(body.actorEmail, body.actorRole, currentSettings, currentLecturers);

    if (action === 'append_audit') {
      const log = body.log || {};
      const sh = ensureSheet_(ss, SHEET_NAMES.audit, HEADERS.audit);
      sh.appendRow([
        String(log.id || ('aud_' + Date.now())),
        String(log.timestamp || nowIso),
        String(log.actorName || body.actorEmail || 'Unknown'),
        String(log.actorRole || role),
        String(log.action || 'EVENT'),
        String(log.targetType || 'system'),
        String(log.targetId || '-'),
        String(log.summary || '')
      ]);
      return jsonOut_({ ok: true, action: 'append_audit', serverTime: nowIso });
    }

    if (action === 'sync_all') {
      if (role === 'lecturer') {
        return jsonOut_({ ok: false, error: 'สิทธิ์อาจารย์ไม่สามารถแก้ไขข้อมูลกลางใน Google Sheets ได้' });
      }

      if (Array.isArray(body.entries)) {
        const shE = ensureSheet_(ss, SHEET_NAMES.entries, HEADERS.entries);
        const rowsE = body.entries.map(function (en) {
          return [
            String(en.id || ''),
            asText_(en.academicYear || ''),
            asText_(en.semester || ''),
            asText_(en.courseCode || ''),
            String(en.courseName || ''),
            String(en.academicRank || ''),
            String(en.lecturerName || ''),
            String(en.lecturerEmail || ''),
            String(en.lecturerType || ''),
            String(en.category || 'teaching'),
            String(en.subType || ''),
            String(en.calcMode || 'formula'),
            Number(en.quantity) || 0,
            String(en.unit || ''),
            Number(en.rate) || 0,
            Number(en.amount) || 0,
            asText_(en.paymentDate || ''),
            String(en.status || 'รออนุมัติ'),
            String(en.approvedBy || ''),
            String(en.approvalNote || ''),
            JSON.stringify(Array.isArray(en.attachments) ? en.attachments : []),
            String(en.note || ''),
            nowIso,
            asText_(en.activityDate || ''),
            asText_(en.activityTimeStart || ''),
            asText_(en.activityTimeEnd || '')
          ];
        });
        writeTableRows_(shE, HEADERS.entries, rowsE);
      }

      if (Array.isArray(body.lecturers)) {
        const shL = ensureSheet_(ss, SHEET_NAMES.lecturers, HEADERS.lecturers);
        const rowsL = body.lecturers.map(function (l) {
          return [
            String(l.id || ''),
            String(l.academicRank || ''),
            String(l.lecturerName || ''),
            String(l.defaultLecturerType || ''),
            String(l.affiliation || ''),
            String(l.email || ''),
            String(l.bankName || ''),
            asText_(l.bankAccount || '')
          ];
        });
        writeTableRows_(shL, HEADERS.lecturers, rowsL);
      }

      if (Array.isArray(body.courses)) {
        const shC = ensureSheet_(ss, SHEET_NAMES.courses, HEADERS.courses);
        const rowsC = body.courses.map(function (c) {
          return [
            String(c.id || ''),
            asText_(c.courseCode || ''),
            String(c.courseName || ''),
            Number(c.credits) || 0,
            Number(c.defaultHours) || 0,
            String(c.semesterOffered || '')
          ];
        });
        writeTableRows_(shC, HEADERS.courses, rowsC);
      }

      if (Array.isArray(body.projects)) {
        const shP = ensureSheet_(ss, SHEET_NAMES.projects, HEADERS.projects);
        const rowsP = body.projects.map(function (p) {
          return [
            String(p.id || ''),
            asText_(p.projectCode || ''),
            String(p.projectName || ''),
            asText_(p.fiscalYear || ''),
            asText_(p.academicYear || ''),
            String(p.department || ''),
            String(p.ownerName || ''),
            String(p.ownerEmail || ''),
            JSON.stringify(Array.isArray(p.strategies) ? p.strategies : []),
            String(p.facultyPlan || ''),
            String(p.eduStandard || ''),
            String(p.projectType || 'งานยุทธศาสตร์'),
            String(p.rationale || ''),
            String(p.objectives || ''),
            String(p.kpiDesc || ''),
            String(p.outputs || ''),
            String(p.targets || ''),
            JSON.stringify(Array.isArray(p.activities) ? p.activities : []),
            String(p.targetGroup || ''),
            Number(p.participantsPlan) || 0,
            String(p.location || ''),
            asText_(p.startDate || ''),
            asText_(p.endDate || ''),
            Number(p.budgetPlan) || 0,
            Number(p.budgetActual) || 0,
            String(p.budgetSource || ''),
            String(p.status || 'ร่างโครงการ'),
            String(p.kpiResult || 'รอประเมิน'),
            nowIso
          ];
        });
        writeTableRows_(shP, HEADERS.projects, rowsP);
      }

      if (body.settings && typeof body.settings === 'object') {
        const shS = ensureSheet_(ss, SHEET_NAMES.settings, HEADERS.settings);
        writeTableRows_(shS, HEADERS.settings, [
          ['app_settings', JSON.stringify(body.settings), nowIso]
        ]);
      }

      return jsonOut_({
        ok: true,
        action: 'sync_all',
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        counts: {
          entries: Array.isArray(body.entries) ? body.entries.length : undefined,
          lecturers: Array.isArray(body.lecturers) ? body.lecturers.length : undefined,
          courses: Array.isArray(body.courses) ? body.courses.length : undefined,
          projects: Array.isArray(body.projects) ? body.projects.length : undefined
        },
        serverTime: nowIso
      });
    }

    return jsonOut_({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}
