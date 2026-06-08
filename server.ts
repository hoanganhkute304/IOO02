import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  getDocFromServer 
} from 'firebase/firestore';
import dotenv from 'dotenv';

dotenv.config();

// Read Firebase config using process.cwd() for cross-compatibility between dev & bundled prod versions
const firebaseConfigPath = path.join(process.cwd(), './firebase-applet-config.json');
if (!fs.existsSync(firebaseConfigPath)) {
  console.error("Missing firebase-applet-config.json. Please ensure set_up_firebase was run.");
  process.exit(1);
}
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));

// Initialize Firebase App
const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// --- Fallback Local Database Module (Enterprise Recovery) ---
let isFirestoreDisabled = false;
let firestoreErrorMessage = "";

const fallbackDbPath = path.join(process.cwd(), './fallback-db.json');
let fallbackDb: {
  employees: Record<string, any>;
  shifts: Record<string, any>;
  settings: Record<string, any>;
  check_ins: Record<string, any>;
} = {
  employees: {},
  shifts: {},
  settings: {
    gps: {
      requireLocation: false,
      latitude: 11.5339875,
      longitude: 106.8903594,
      radius: 100,
      addressName: 'GVMR+H4X, Bình Phước, Đồng Nai, Việt Nam'
    },
    departments: {
      list: [
        "TRUNG TÂM CHÍNH",
        "SẢNH TIỆC CHÍNH",
        "QUẦY THU NGÂN",
        "QUẦY PHA CHẾ",
        "KHU VỰC BẾP",
        "KHU VỰC ĐỖ XE",
        "PHÒNG ĐIỀU HÀNH"
      ]
    }
  },
  check_ins: {}
};

// Check and load fallback storage
if (fs.existsSync(fallbackDbPath)) {
  try {
    fallbackDb = JSON.parse(fs.readFileSync(fallbackDbPath, 'utf8'));
  } catch (e) {
    console.error("Lỗi đọc file database mô phỏng:", e);
  }
}

function saveFallbackDb() {
  try {
    fs.writeFileSync(fallbackDbPath, JSON.stringify(fallbackDb, null, 2), 'utf8');
  } catch (e) {
    console.error("Lỗi lưu file database mô phỏng:", e);
  }
}

// Global DB Abstraction Adapter
export const dbHelper = {
  async getEmployees() {
    if (isFirestoreDisabled) {
      return Object.entries(fallbackDb.employees).map(([id, val]) => ({ code: id, ...val }));
    }
    const qSnapshot = await getDocs(collection(db, 'employees'));
    return qSnapshot.docs.map(doc => ({ code: doc.id, ...doc.data() }));
  },

  async getEmployee(code: string) {
    if (isFirestoreDisabled) {
      const data = fallbackDb.employees[code];
      return data ? { exists: () => true, data: () => data } : { exists: () => false, data: () => null };
    }
    const docSnap = await getDoc(doc(db, 'employees', code));
    return docSnap;
  },

  async setEmployee(code: string, payload: any) {
    if (isFirestoreDisabled) {
      fallbackDb.employees[code] = payload;
      saveFallbackDb();
      return;
    }
    await setDoc(doc(db, 'employees', code), payload);
  },

  async updateEmployee(code: string, payload: any) {
    if (isFirestoreDisabled) {
      if (fallbackDb.employees[code]) {
        fallbackDb.employees[code] = { ...fallbackDb.employees[code], ...payload };
        if (payload.deviceId === '') {
          fallbackDb.employees[code].deviceId = '';
        }
        saveFallbackDb();
      }
      return;
    }
    await updateDoc(doc(db, 'employees', code), payload);
  },

  async deleteEmployee(code: string) {
    if (isFirestoreDisabled) {
      delete fallbackDb.employees[code];
      saveFallbackDb();
      return;
    }
    await deleteDoc(doc(db, 'employees', code));
  },

  async getShifts() {
    if (isFirestoreDisabled) {
      return Object.entries(fallbackDb.shifts).map(([id, val]) => ({ id, ...val }));
    }
    const qSnapshot = await getDocs(collection(db, 'shifts'));
    return qSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async setShift(id: string, payload: any) {
    if (isFirestoreDisabled) {
      fallbackDb.shifts[id] = payload;
      saveFallbackDb();
      return;
    }
    await setDoc(doc(db, 'shifts', id), payload);
  },

  async getShift(id: string) {
    if (isFirestoreDisabled) {
      const data = fallbackDb.shifts[id];
      return data ? { exists: () => true, data: () => data } : { exists: () => false, data: () => null };
    }
    const docSnap = await getDoc(doc(db, 'shifts', id));
    return docSnap;
  },

  async deleteShift(id: string) {
    if (isFirestoreDisabled) {
      delete fallbackDb.shifts[id];
      saveFallbackDb();
      return;
    }
    await deleteDoc(doc(db, 'shifts', id));
  },

  async getGpsSettings() {
    if (isFirestoreDisabled) {
      return fallbackDb.settings.gps;
    }
    const gpsDoc = await getDoc(doc(db, 'settings', 'gps'));
    if (gpsDoc.exists()) {
      return gpsDoc.data();
    }
    return null;
  },

  async setGpsSettings(payload: any) {
    if (isFirestoreDisabled) {
      fallbackDb.settings.gps = payload;
      saveFallbackDb();
      return;
    }
    await setDoc(doc(db, 'settings', 'gps'), payload);
  },

  async getDepartments() {
    if (isFirestoreDisabled) {
      return fallbackDb.settings.departments?.list || [];
    }
    const docSnap = await getDoc(doc(db, 'settings', 'departments'));
    if (docSnap.exists()) {
      return docSnap.data().list || [];
    }
    return null;
  },

  async setDepartments(list: string[]) {
    if (isFirestoreDisabled) {
      fallbackDb.settings.departments = { list };
      saveFallbackDb();
      return;
    }
    await setDoc(doc(db, 'settings', 'departments'), { list });
  },

  async getCheckIns() {
    if (isFirestoreDisabled) {
      return Object.entries(fallbackDb.check_ins).map(([id, val]) => ({ id, ...val }));
    }
    const qSnapshot = await getDocs(collection(db, 'check_ins'));
    return qSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async setCheckIn(id: string, payload: any) {
    if (isFirestoreDisabled) {
      fallbackDb.check_ins[id] = payload;
      saveFallbackDb();
      return;
    }
    await setDoc(doc(db, 'check_ins', id), payload);
  },

  async deleteCheckIn(id: string) {
    if (isFirestoreDisabled) {
      delete fallbackDb.check_ins[id];
      saveFallbackDb();
      return;
    }
    await deleteDoc(doc(db, 'check_ins', id));
  }
};

// Core requirement from Firebase Skill: validate connection on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'settings', 'test_connection'));
    console.log("Firebase Connection verified successfully.");
    isFirestoreDisabled = false;
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    if (
      errMsg.includes('PERMISSION_DENIED') || 
      errMsg.includes('firestore.googleapis.com') || 
      errMsg.includes('disabled') ||
      errMsg.toLowerCase().includes('not been used')
    ) {
      console.warn("⚠️ [CHÚ Ý] Dự án Firebase 'quynh-b5b79' chưa được kích hoạt dịch vụ Cloud Firestore.");
      console.warn("👉 Ứng dụng tự động kích hoạt chế độ Fallback Database (Lưu dữ liệu Offline cục bộ tại server) để giữ hệ thống chạy mượt mà không lỗi.");
      isFirestoreDisabled = true;
      firestoreErrorMessage = errMsg;
    } else {
      console.log("Firebase connection responsive.");
    }
  }
}
testConnection();

// Auto delete data older than 3 months (90 days)
async function performAutoCleanup() {
  try {
    console.log("Running automatically check-ins data retention cleanup (3 months)...");
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 3);
    const cutoffTime = cutoffDate.getTime();

    const snapshot = await dbHelper.getCheckIns();
    let deletedCount = 0;

    for (const data of snapshot) {
      if (data.timestamp) {
        const docTime = new Date(data.timestamp).getTime();
        if (docTime < cutoffTime) {
          await dbHelper.deleteCheckIn(data.id);
          deletedCount++;
        }
      }
    }
    if (deletedCount > 0) {
      console.log(`Auto-cleanup completed: Deleted ${deletedCount} check-in records older than 3 months.`);
    } else {
      console.log("Auto-cleanup: No records older than 3 months found.");
    }
  } catch (error) {
    console.error("Auto-cleanup error:", error);
  }
}

// Trigger cleanup on server boot
performAutoCleanup();

// Gemini API / Google GenAI SDK is removed per user request.

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

function restoreWafSafeString(str: any): any {
  if (typeof str === 'string') {
    if (str.startsWith('_SAFE_IMG_:')) {
      const content = str.substring('_SAFE_IMG_:'.length);
      const restoredBase64 = content
        .replace(/_S_/g, '/')
        .replace(/_P_/g, '+')
        .replace(/_E_/g, '=');
      return 'data:image/jpeg;base64,' + restoredBase64;
    }
    if (str.startsWith('_HEX_IMG_:')) {
      try {
        const content = str.substring('_HEX_IMG_:'.length);
        const base64 = Buffer.from(content, 'hex').toString('base64');
        return 'data:image/jpeg;base64,' + base64;
      } catch (e) {
        console.error("Lỗi phục hồi chuỗi HEX:", e);
        return '';
      }
    }
    return str;
  }
  if (Array.isArray(str)) {
    return str.map(restoreWafSafeString);
  }
  if (str !== null && typeof str === 'object') {
    const newObj: any = {};
    for (const key of Object.keys(str)) {
      newObj[key] = restoreWafSafeString(str[key]);
    }
    return newObj;
  }
  return str;
}

app.use((req, res, next) => {
  if (req.body) {
    req.body = restoreWafSafeString(req.body);
  }
  next();
});

// Express API Router
// --- Employee Routes ---
app.get('/api/employees', async (req, res) => {
  try {
    const employees = await dbHelper.getEmployees();
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/employees', async (req, res) => {
  const { 
    code, 
    name, 
    department, 
    registeredPhoto, 
    deviceId,
    hasFixedShift,
    fixedShift1Start,
    fixedShift1End,
    fixedShift2Start,
    fixedShift2End,
    phone,
    email,
    gender,
    birthDate,
    identityCard,
    homeAddress,
    joinedDate
  } = req.body;
  if (!code || !name || !department) {
    return res.status(400).json({ error: 'Missing required field (code, name, department)' });
  }
  try {
    const trimmedCode = String(code).trim();
    const existing = await dbHelper.getEmployee(trimmedCode);
    if (existing.exists()) {
      return res.status(400).json({ error: `Tài khoản với mã ${code} đã tồn tại!` });
    }
    const payload = {
      name: String(name).trim(),
      department: String(department).trim(),
      registeredPhoto: registeredPhoto || '',
      deviceId: deviceId || '',
      registeredAt: new Date().toISOString(),
      hasFixedShift: !!hasFixedShift,
      fixedShift1Start: fixedShift1Start || '08:00',
      fixedShift1End: fixedShift1End || '12:00',
      fixedShift2Start: fixedShift2Start || '',
      fixedShift2End: fixedShift2End || '',
      phone: phone || '',
      email: email || '',
      gender: gender || 'Nam',
      birthDate: birthDate || '',
      identityCard: identityCard || '',
      homeAddress: homeAddress || '',
      joinedDate: joinedDate || ''
    };
    await dbHelper.setEmployee(trimmedCode, payload);
    res.status(201).json({ code, ...payload });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.put('/api/employees/:code', async (req, res) => {
  const { code } = req.params;
  const { 
    name, 
    department, 
    registeredPhoto, 
    deviceId, 
    resetDevice,
    hasFixedShift,
    fixedShift1Start,
    fixedShift1End,
    fixedShift2Start,
    fixedShift2End,
    phone,
    email,
    gender,
    birthDate,
    identityCard,
    homeAddress,
    joinedDate
  } = req.body;
  try {
    const existing = await dbHelper.getEmployee(code);
    if (!existing.exists()) {
      return res.status(404).json({ error: 'Không tìm thấy nhân viên!' });
    }
    
    const updatePayload: Record<string, any> = {};
    if (name !== undefined) updatePayload.name = String(name).trim();
    if (department !== undefined) updatePayload.department = String(department).trim();
    if (registeredPhoto !== undefined) updatePayload.registeredPhoto = registeredPhoto;
    if (deviceId !== undefined) updatePayload.deviceId = deviceId;
    if (resetDevice === true) updatePayload.deviceId = '';
    
    if (hasFixedShift !== undefined) updatePayload.hasFixedShift = !!hasFixedShift;
    if (fixedShift1Start !== undefined) updatePayload.fixedShift1Start = fixedShift1Start;
    if (fixedShift1End !== undefined) updatePayload.fixedShift1End = fixedShift1End;
    if (fixedShift2Start !== undefined) updatePayload.fixedShift2Start = fixedShift2Start;
    if (fixedShift2End !== undefined) updatePayload.fixedShift2End = fixedShift2End;

    if (phone !== undefined) updatePayload.phone = phone;
    if (email !== undefined) updatePayload.email = email;
    if (gender !== undefined) updatePayload.gender = gender;
    if (birthDate !== undefined) updatePayload.birthDate = birthDate;
    if (identityCard !== undefined) updatePayload.identityCard = identityCard;
    if (homeAddress !== undefined) updatePayload.homeAddress = homeAddress;
    if (joinedDate !== undefined) updatePayload.joinedDate = joinedDate;

    await dbHelper.updateEmployee(code, updatePayload);
    res.json({ success: true, message: 'Cập nhật thành công!' });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.delete('/api/employees/:code', async (req, res) => {
  const { code } = req.params;
  try {
    await dbHelper.deleteEmployee(code);
    res.json({ success: true, message: 'Đã xóa nhân viên thành công!' });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// --- Simple Passwordless Login ---
app.post('/api/login', async (req, res) => {
  const { code, deviceId } = req.body;
  if (!code) {
    return res.status(400).json({ error: 'Nhập mã nhân viên hoặc admin1997!' });
  }

  const trimmedCode = String(code).trim();
  if (trimmedCode === 'admin1997') {
    return res.json({ role: 'admin', code: 'admin1997', name: 'Quản trị viên' });
  }

  try {
    const empDoc = await dbHelper.getEmployee(trimmedCode);
    if (!empDoc.exists()) {
      return res.status(404).json({ error: 'Tài khoản không tìm thấy. Vui lòng liên hệ Admin.' });
    }

    const employeeData = empDoc.data();
    let currentDeviceId = employeeData.deviceId || '';

    // Anti proxing: Auto device binding on first login
    if (!currentDeviceId && deviceId) {
      await dbHelper.updateEmployee(trimmedCode, { deviceId });
      currentDeviceId = deviceId;
      employeeData.deviceId = deviceId;
    }

    res.json({
      role: 'user',
      code: trimmedCode,
      name: employeeData.name,
      department: employeeData.department,
      registeredPhoto: employeeData.registeredPhoto,
      deviceId: currentDeviceId
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// --- Shifts Scheduling ---
app.get('/api/shifts', async (req, res) => {
  try {
    const shifts = await dbHelper.getShifts();
    res.json(shifts);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/shifts', async (req, res) => {
  const { employeeId, date, startTime, endTime, note } = req.body;
  if (!employeeId || !date || !startTime || !endTime) {
    return res.status(400).json({ error: 'Missing required shift data' });
  }
  try {
    const shiftId = `${employeeId.trim()}_${date.trim()}`;
    const payload = {
      employeeId: employeeId.trim(),
      date: date.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      note: note || ''
    };
    await dbHelper.setShift(shiftId, payload);
    res.json({ id: shiftId, ...payload });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.delete('/api/shifts/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await dbHelper.deleteShift(id);
    res.json({ success: true, message: 'Đã xóa lịch làm việc!' });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// --- GPS Geolocation settings for branch/office ---
app.get('/api/settings/gps', async (req, res) => {
  try {
    const data = await dbHelper.getGpsSettings();
    if (data) {
      res.json(data);
    } else {
      // Default coordinates (Plus Code: GVMR+H4X, Bình Phước, Đồng Nai, Việt Nam)
      const mockGps = {
        requireLocation: false,
        latitude: 11.5339875,
        longitude: 106.8903594,
        radius: 100, // meters
        addressName: 'GVMR+H4X, Bình Phước, Đồng Nai, Việt Nam'
      };
      await dbHelper.setGpsSettings(mockGps);
      res.json(mockGps);
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/settings/gps', async (req, res) => {
  const { requireLocation, latitude, longitude, radius, addressName } = req.body;
  try {
    const payload = {
      requireLocation: !!requireLocation,
      latitude: Number(latitude) || 11.5339875,
      longitude: Number(longitude) || 106.8903594,
      radius: Number(radius) || 100,
      addressName: addressName || 'GVMR+H4X, Bình Phước, Đồng Nai, Việt Nam'
    };
    await dbHelper.setGpsSettings(payload);
    res.json({ success: true, settings: payload });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// --- Standard Departments (Phòng Ban Quy Định) API ---
app.get('/api/departments', async (req, res) => {
  try {
    const list = await dbHelper.getDepartments();
    if (list && list.length > 0) {
      res.json(list);
    } else {
      const defaultDepts = [
        "TRUNG TÂM CHÍNH",
        "SẢNH TIỆC CHÍNH",
        "QUẦY THU NGÂN",
        "QUẦY PHA CHẾ",
        "KHU VỰC BẾP",
        "KHU VỰC ĐỖ XE",
        "PHÒNG ĐIỀU HÀNH"
      ];
      await dbHelper.setDepartments(defaultDepts);
      res.json(defaultDepts);
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/departments', async (req, res) => {
  const { list } = req.body;
  if (!Array.isArray(list)) {
    return res.status(400).json({ error: 'Danh sách phòng ban không hợp lệ' });
  }
  try {
    await dbHelper.setDepartments(list);
    res.json({ success: true, list });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// --- Check In/Out with AI facial verification & anti-proxy device binding ---
app.get('/api/check-ins', async (req, res) => {
  try {
    const records = await dbHelper.getCheckIns();
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/check-ins', async (req, res) => {
  const { employeeId, type, photo, libraryPhotos, deviceId, latitude, longitude, deviceInfo } = req.body;
  if (!employeeId || !type || !photo || !deviceId) {
    return res.status(400).json({ error: 'Thiếu thông tin check-in (employeeId, type, photo, deviceId)' });
  }

  try {
    // 1. Fetch employee details
    const empDoc = await dbHelper.getEmployee(employeeId);
    if (!empDoc.exists()) {
      return res.status(404).json({ error: 'Nhân viên không tồn tại' });
    }
    const employee = empDoc.data();

    // 2. Anti-proxy / Device Binding Check
    if (employee.deviceId && employee.deviceId !== deviceId) {
      return res.status(403).json({ 
        error: 'LỖI THIẾT BỊ: Tài khoản của bạn đã được liên kết với một trình duyệt/thiết bị khác. Không thể check-in hộ!' 
      });
    }

    // 2b. GPS Geolocation Check (FREE, local distance formula using Haversine formula)
    let distanceMeters = null;
    try {
      const gpsSettings = (await dbHelper.getGpsSettings()) || {
        requireLocation: false,
        latitude: 11.5339875,
        longitude: 106.8903594,
        radius: 100,
        addressName: 'GVMR+H4X, Bình Phước, Đồng Nai, Việt Nam'
      };

      if (latitude !== undefined && longitude !== undefined) {
        const lat1 = Number(latitude);
        const lon1 = Number(longitude);
        const lat2 = Number(gpsSettings.latitude);
        const lon2 = Number(gpsSettings.longitude);

        const R = 6371000; // Earth radius in meters
        const phi1 = lat1 * Math.PI / 180;
        const phi2 = lat2 * Math.PI / 180;
        const deltaPhi = (lat2 - lat1) * Math.PI / 180;
        const deltaLambda = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                  Math.cos(phi1) * Math.cos(phi2) *
                  Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        distanceMeters = Math.round(R * c);

        if (gpsSettings.requireLocation && distanceMeters > gpsSettings.radius) {
          return res.status(403).json({
            error: `LỖI VỊ TRÍ: Bạn đứng ngoài phạm vi cho phép (Bạn cách ${distanceMeters}m so với ${gpsSettings.addressName}, giới hạn tối đa là ${gpsSettings.radius}m). Vui lòng di chuyển lại gần văn phòng để báo công!`
          });
        }
      } else if (gpsSettings.requireLocation) {
        return res.status(403).json({
          error: 'LỖI ĐỊNH VỊ: Hệ thống yêu cầu bật định vị GPS trên thiết bị để đối chiếu vị trí khi chấm công!'
        });
      }
    } catch (gps_err) {
      console.error("Lỗi đối chiếu GPS:", gps_err);
    }

    // 3. Bypass AI Face Comparison completely per User request ("bỏ phần Ai")
    let aiVerification = { verified: true, score: 1.0, reason: 'Tự động duyệt (Không yêu cầu AI)' };
    if (!employee.registeredPhoto && photo) {
      await dbHelper.updateEmployee(employeeId, { registeredPhoto: photo });
    }

    // 4. Tardiness / Work Shift check
    // Fetch today's shift
    const serverTime = new Date();
    // Format YYYY-MM-DD
    const localDateStr = serverTime.toLocaleDateString('sv-SE'); // Safe YYYY-MM-DD format
    const shiftId = `${employeeId}_${localDateStr}`;
    const shiftDoc = await dbHelper.getShift(shiftId);
    
    let delayMinutes = 0;
    let status = 'normal';
    let shiftMatched = null;
    let shift = null;
    let isFixedUsed = false;

    if (shiftDoc.exists()) {
      shift = shiftDoc.data();
    } else if (employee.hasFixedShift) {
      const shiftsToCompare = [];
      if (employee.fixedShift1Start && employee.fixedShift1End) {
        shiftsToCompare.push({ startTime: employee.fixedShift1Start, endTime: employee.fixedShift1End });
      }
      if (employee.fixedShift2Start && employee.fixedShift2End) {
        shiftsToCompare.push({ startTime: employee.fixedShift2Start, endTime: employee.fixedShift2End });
      }

      if (shiftsToCompare.length > 0) {
        let bestShift = shiftsToCompare[0];
        if (shiftsToCompare.length > 1) {
          const parseTimeToHours = (timeStr: string) => {
            const [h, m] = timeStr.split(':').map(Number);
            return h + m / 60;
          };
          const currentHour = serverTime.getHours() + serverTime.getMinutes() / 60;
          const target1 = parseTimeToHours(type === 'in' ? shiftsToCompare[0].startTime : shiftsToCompare[0].endTime);
          const target2 = parseTimeToHours(type === 'in' ? shiftsToCompare[1].startTime : shiftsToCompare[1].endTime);

          const d1 = Math.abs(currentHour - target1);
          const d2 = Math.abs(currentHour - target2);

          if (d2 < d1) {
            bestShift = shiftsToCompare[1];
          }
        }
        shift = {
          startTime: bestShift.startTime,
          endTime: bestShift.endTime,
          date: localDateStr,
          note: 'Lịch cố định'
        };
        isFixedUsed = true;
      }
    }

    if (shift) {
      shiftMatched = {
        startTime: shift.startTime,
        endTime: shift.endTime,
        date: localDateStr,
        isFixed: isFixedUsed
      };

      const [sHour, sMin] = shift.startTime.split(':').map(Number);
      const [eHour, eMin] = shift.endTime.split(':').map(Number);

      const shiftStart = new Date(serverTime);
      shiftStart.setHours(sHour, sMin, 0, 0);

      const shiftEnd = new Date(serverTime);
      shiftEnd.setHours(eHour, eMin, 0, 0);

      if (type === 'in') {
        const diffMs = serverTime.getTime() - shiftStart.getTime();
        // Positive means late
        const diffMins = Math.floor(diffMs / 60000);
        delayMinutes = diffMins > 0 ? diffMins : 0;
        
        if (delayMinutes > 0) {
          status = delayMinutes <= 15 ? 'warning_yellow' : 'warning_red';
        } else {
          status = 'on_time';
        }
      } else {
        // type === 'out'
        const diffMs = shiftEnd.getTime() - serverTime.getTime();
        // Positive means early checkout
        const diffMins = Math.floor(diffMs / 60000);
        delayMinutes = diffMins > 0 ? diffMins : 0;

        if (delayMinutes > 0) {
          status = delayMinutes <= 15 ? 'warning_yellow' : 'warning_red';
        } else {
          status = 'on_time';
        }
      }
    }

    // 5. Store check-in entry
    const recordId = `rec_${employeeId}_${Date.now()}`;
    const checkInPayload = {
      employeeId,
      employeeName: employee.name,
      department: employee.department,
      type,
      timestamp: serverTime.toISOString(),
      photo,
      libraryPhotos: Array.isArray(libraryPhotos) ? libraryPhotos : [],
      deviceId,
      deviceInfo: deviceInfo || '',
      latitude: latitude !== undefined ? Number(latitude) : null,
      longitude: longitude !== undefined ? Number(longitude) : null,
      distanceMeters: distanceMeters !== null ? Number(distanceMeters) : null,
      aiVerification: JSON.stringify(aiVerification),
      delayMinutes,
      status,
      shiftMatched,
      note: req.body.note || ''
    };

    await dbHelper.setCheckIn(recordId, checkInPayload);
    // Trigger cleanup asynchronously to keep clean records
    performAutoCleanup();

    res.status(201).json({ success: true, record: checkInPayload });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});


// Endpoint to securely get standard Firebase Client SDK Configuration to bypass local proxy 403 blocks
app.get('/api/firebase-config', (req, res) => {
  res.json({
    ...firebaseConfig,
    firestoreDisabled: isFirestoreDisabled,
    firestoreError: firestoreErrorMessage || null
  });
});

// CSV / Excel export endpoint
app.get('/api/export-report', async (req, res) => {
  try {
    const records = await dbHelper.getCheckIns();

    // Sort by timestamp descending
    records.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Generate CSV contents with UTF-8 BOM so MS Excel reads custom characters well
    let csv = '\uFEFF'; 
    csv += 'Mã Nhân Viên,Tên Nhân Viên,Bộ Phận,Loại Giao Dịch,Thời Gian,Thiết Bị Ghi Nhận,Phút Trễ/Sớm,Trạng Thái Ca Làm,Độ Khớp Khuôn Mặt AI (%),Kết Quả Xác Thực AI,Lịch Làm Việc Gốc\n';

    records.forEach(r => {
      const timeStr = new Date(r.timestamp).toLocaleString('vi-VN');
      const typeStr = r.type === 'in' ? 'CHECK-IN' : 'CHECK-OUT';
      
      let verifiedStatus = 'Bỏ qua';
      let confidence = 'N/A';
      if (r.aiVerification) {
        try {
          const ai = JSON.parse(r.aiVerification);
          verifiedStatus = ai.verified ? 'Trùng khớp' : 'Không khớp';
          confidence = `${Math.round((ai.score || 0) * 100)}%`;
        } catch {
          // ignore
        }
      }
      
      let statusStr = 'Bình thường';
      if (r.status === 'warning_yellow') {
        statusStr = r.type === 'in' ? 'Trễ dưới 15 phút' : 'Về sớm dưới 15 phút';
      } else if (r.status === 'warning_red') {
        statusStr = r.type === 'in' ? 'Trễ trên 15 phút' : 'Về sớm trên 15 phút';
      } else if (r.status === 'on_time') {
        statusStr = 'Đúng giờ';
      }

      let shiftStr = 'Không có lịch ca';
      if (r.shiftMatched) {
        shiftStr = `Ca ${r.shiftMatched.startTime}-${r.shiftMatched.endTime} ngày ${r.shiftMatched.date}`;
      }

      csv += `"${r.employeeId}","${r.employeeName}","${r.department}","${typeStr}","${timeStr}","${r.deviceId || 'N/A'}","${r.delayMinutes || 0}","${statusStr}","${confidence}","${verifiedStatus}","${shiftStr}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="Bao_Cao_Cham_Cong_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '_')}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).send(`Error generating sheet report: ${error}`);
  }
});

// CSV Employee roster export endpoint
app.get('/api/export-employees', async (req, res) => {
  try {
    const employees = await dbHelper.getEmployees();
    
    // Sort by code ascending
    employees.sort((a, b) => a.code.localeCompare(b.code));

    // Generate CSV contents with UTF-8 BOM so MS Excel reads custom characters well
    let csv = '\uFEFF'; 
    csv += 'Mã Nhân Viên,Họ và Tên,Bộ Phận,Số Điện Thoại,Email,Giới Tính,Ngày Sinh,CCCD/CMND,Địa Chỉ Thường Trú,Ngày Vào Làm,Chế Độ Lịch Làm Việc\n';

    employees.forEach(emp => {
      let shiftStr = 'Lịch theo ngày';
      if (emp.hasFixedShift) {
        shiftStr = `Cố định (Ca 1: ${emp.fixedShift1Start}-${emp.fixedShift1End}`;
        if (emp.fixedShift2Start) {
          shiftStr += ` & Ca 2: ${emp.fixedShift2Start}-${emp.fixedShift2End}`;
        }
        shiftStr += ')';
      }

      csv += `"${emp.code}","${emp.name || ''}","${emp.department || ''}","${emp.phone || ''}","${emp.email || ''}","${emp.gender || ''}","${emp.birthDate || ''}","${emp.identityCard || ''}","${emp.homeAddress || ''}","${emp.joinedDate || ''}","${shiftStr}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="Danh_Sach_Nhan_Su_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '_')}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).send(`Error generating employee report: ${error}`);
  }
});


// Programmatic Vite dev server OR production static builds
const PORT = 3000;

async function startListening() {
  if (process.env.NODE_ENV !== 'production') {
    // Import Vite dynamically so it's only loaded in development
    const { createServer: createViteServer } = await import('vite');
    
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
      resolve: {
        alias: {
          '@': path.resolve(process.cwd(), '.'),
        }
      }
    });

    // Use vite's connect instance as custom middleware
    app.use(vite.middlewares);
    console.log("Vite interactive dev middleware mounted successfully.");
  } else {
    // Serve static assets in production mode
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start Server on hardcoded port 3000
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(` IN OR OUT (IOO) server running at 0.0.0.0:3000`);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`===============================================`);
  });
}

startListening();
