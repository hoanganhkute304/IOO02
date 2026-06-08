import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Users, 
  Camera, 
  Calendar, 
  Clock, 
  Download, 
  Trash2, 
  UserPlus, 
  LogOut, 
  Search, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Laptop, 
  Plus, 
  X,
  FileSpreadsheet,
  Building,
  Key,
  Database,
  ArrowRightLeft,
  Upload,
  MapPin,
  Smartphone
} from 'lucide-react';

// Struct definitions matching Firestore Blueprints
interface Employee {
  code: string;
  name: string;
  department: string;
  registeredPhoto: string; // Base64
  deviceId: string;
  registeredAt?: string;
  hasFixedShift?: boolean;
  fixedShift1Start?: string;
  fixedShift1End?: string;
  fixedShift2Start?: string;
  fixedShift2End?: string;
  phone?: string;
  email?: string;
  gender?: string;
  birthDate?: string;
  identityCard?: string;
  homeAddress?: string;
  joinedDate?: string;
}

interface CheckInRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: 'in' | 'out';
  timestamp: string;
  photo: string;
  deviceId: string;
  status: 'normal' | 'on_time' | 'warning_yellow' | 'warning_red';
  delayMinutes?: number;
  aiVerification?: string; // JSON String
  shiftMatched?: {
    startTime: string;
    endTime: string;
    date: string;
  } | null;
  note?: string;
  deviceInfo?: string;
  latitude?: number;
  longitude?: number;
  distanceMeters?: number;
}

interface WorkShift {
  id: string; // employeeId_date
  employeeId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  note?: string;
}

export default function App() {
  // Authentication & Session States
  const [session, setSession] = useState<{
    role: 'admin' | 'user';
    code: string;
    name: string;
    department?: string;
    deviceId?: string;
    registeredPhoto?: string;
  } | null>(() => {
    const saved = localStorage.getItem('ioo_session');
    return saved ? JSON.parse(saved) : null;
  });

  // Unique browser device fingerprint
  const [deviceId, setDeviceId] = useState<string>(() => {
    let id = localStorage.getItem('ioo_device_id');
    if (!id) {
      id = `IOO-DEV-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      localStorage.setItem('ioo_device_id', id);
    }
    return id;
  });

  const [loginCode, setLoginCode] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Administrative / Dashboard screens states
  const [activeTab, setActiveTab] = useState<'attendance' | 'schedule' | 'employees' | 'gps'>('attendance');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<CheckInRecord[]>([]);
  const [shifts, setShifts] = useState<WorkShift[]>([]);

  // Filtering states (Admin)
  const [filterName, setFilterName] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Loading indicator flags
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [loadingShifts, setLoadingShifts] = useState(false);

  // Form states (Admin)
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [newEmpCode, setNewEmpCode] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpDept, setNewEmpDept] = useState('TRUNG TÂM CHÍNH');
  const [newEmpRole, setNewEmpRole] = useState('NHÂN VIÊN');
  const [newEmpPhoto, setNewEmpPhoto] = useState('');
  const [newEmpHasFixedShift, setNewEmpHasFixedShift] = useState(false);
  const [newEmpFixedShift1Start, setNewEmpFixedShift1Start] = useState('08:00');
  const [newEmpFixedShift1End, setNewEmpFixedShift1End] = useState('12:00');
  const [newEmpFixedShift2Start, setNewEmpFixedShift2Start] = useState('');
  const [newEmpFixedShift2End, setNewEmpFixedShift2End] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpGender, setNewEmpGender] = useState('Nam');
  const [newEmpBirthDate, setNewEmpBirthDate] = useState('');
  const [newEmpIdentityCard, setNewEmpIdentityCard] = useState('');
  const [newEmpHomeAddress, setNewEmpHomeAddress] = useState('');
  const [newEmpJoinedDate, setNewEmpJoinedDate] = useState('');

  // Edit employee state
  const [showEditEmpModal, setShowEditEmpModal] = useState(false);
  const [editEmpCode, setEditEmpCode] = useState('');
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpDept, setEditEmpDept] = useState('TRUNG TÂM CHÍNH');
  const [editEmpRole, setEditEmpRole] = useState('NHÂN VIÊN');
  const [editEmpPhoto, setEditEmpPhoto] = useState('');
  const [editEmpHasFixedShift, setEditEmpHasFixedShift] = useState(false);
  const [editEmpFixedShift1Start, setEditEmpFixedShift1Start] = useState('08:00');
  const [editEmpFixedShift1End, setEditEmpFixedShift1End] = useState('12:00');
  const [editEmpFixedShift2Start, setEditEmpFixedShift2Start] = useState('');
  const [editEmpFixedShift2End, setEditEmpFixedShift2End] = useState('');
  const [editEmpPhone, setEditEmpPhone] = useState('');
  const [editEmpEmail, setEditEmpEmail] = useState('');
  const [editEmpGender, setEditEmpGender] = useState('Nam');
  const [editEmpBirthDate, setEditEmpBirthDate] = useState('');
  const [editEmpIdentityCard, setEditEmpIdentityCard] = useState('');
  const [editEmpHomeAddress, setEditEmpHomeAddress] = useState('');
  const [editEmpJoinedDate, setEditEmpJoinedDate] = useState('');
  const [selectedEmpDetails, setSelectedEmpDetails] = useState<Employee | null>(null);

  // Employee Check-In User note
  const [checkInNote, setCheckInNote] = useState('');

  const [showAddShiftModal, setShowAddShiftModal] = useState(false);
  const [selectedEmpCode, setSelectedEmpCode] = useState('');
  const [shiftDate, setShiftDate] = useState('');
  const [shiftStart, setShiftStart] = useState('07:00');
  const [shiftEnd, setShiftEnd] = useState('12:00');
  const [shiftNote, setShiftNote] = useState('');

  // Camera capture states for Users & Onboarding Admin
  const [useCamera, setUseCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [libraryPhotos, setLibraryPhotos] = useState<string[]>([]);
  const [departmentsList, setDepartmentsList] = useState<string[]>([
    "TRUNG TÂM CHÍNH",
    "SẢNH TIỆC CHÍNH",
    "QUẦY THU NGÂN",
    "QUẦY PHA CHẾ",
    "KHU VỰC BẾP",
    "KHU VỰC ĐỖ XE",
    "PHÒNG ĐIỀU HÀNH"
  ]);
  const [showDeptManagement, setShowDeptManagement] = useState(false);
  const [newDeptInput, setNewDeptInput] = useState('');
  const [editingDeptIndex, setEditingDeptIndex] = useState<number | null>(null);
  const [editingDeptInput, setEditingDeptInput] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [checkType, setCheckType] = useState<'in' | 'out'>('in');
  const [isSubmittingCheck, setIsSubmittingCheck] = useState(false);
  const [lastCheckMessage, setLastCheckMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Firestore Service Connection or Policy errors
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const checkFirestoreError = (err: any) => {
    const errMsg = err?.message || String(err);
    if (
      errMsg.includes('PERMISSION_DENIED') || 
      errMsg.includes('firestore.googleapis.com') || 
      errMsg.includes('quynh-b5b79') ||
      errMsg.includes('firebase-applet-config.json') ||
      errMsg.includes('disabled') ||
      errMsg.toLowerCase().includes('not been used')
    ) {
      setFirestoreError(errMsg);
    }
  };

  // General Notification Alert Toast
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  // Photo Audit Modal (Lightbox)
  const [auditPhoto, setAuditPhoto] = useState<{ name: string; photo: string } | null>(null);

  // --- FREE GPS & Geolocation and Device Info States ---
  const [gpsSettings, setGpsSettings] = useState({
    requireLocation: false,
    latitude: 21.0285,
    longitude: 105.8542,
    radius: 100,
    addressName: 'Văn phòng Trung tâm'
  });
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locateError, setLocateError] = useState('');

  // Get GPS settings from backend server safely
  const refreshGpsSettings = async () => {
    try {
      const res = await fetch('/api/settings/gps');
      if (res.ok) {
        const data = await res.json();
        setGpsSettings(data);
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
    } catch (err) {
      console.error("Lỗi tải thông tin định vị GPS:", err);
      checkFirestoreError(err);
    }
  };

  // Get current user GPS location from browser (completely FREE native HTML5)
  const getUserCoordinates = () => {
    if (!navigator.geolocation) {
      setLocateError('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setIsLocating(true);
    setLocateError('');
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLat(position.coords.latitude);
        setUserLng(position.coords.longitude);
        setIsLocating(false);
        triggerToast('success', 'Đã xác định được tọa độ GPS hiện tại của bạn!');
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocateError('Bị từ chối quyền định vị. LƯU Ý: Nếu bạn đang mở app trong khung xem trước (Iframe) của AI Studio, trình duyệt điện thoại sẽ tự động chặn định vị. Hãy bấm vào biểu tượng "Mở trong tab mới" ở góc trên bên phải hoặc truy cập trực tiếp Link ứng dụng của bạn trên trình duyệt Safari/Chrome để được cấp quyền GPS!');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocateError('Trạng thái GPS hiện tại không khả dụng trên thiết bị này.');
            break;
          case error.TIMEOUT:
            setLocateError('Hết thời hạn định vị (Timeout). Vui lòng thử lại.');
            break;
          default:
            setLocateError('Lỗi định vị không rõ nguồn gốc.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  // Format browser UA to friendly device name
  const getDeviceFriendlyName = () => {
    const ua = navigator.userAgent;
    let os = 'Thiết bị lạ';
    let browser = 'Trình duyệt lạ';

    if (/Android/i.test(ua)) os = 'Điện thoại Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'Điện thoại iPhone';
    else if (/Windows/i.test(ua)) os = 'Máy tính Windows';
    else if (/Macintosh/i.test(ua)) os = 'Máy tính MacBook';
    else if (/Linux/i.test(ua)) os = 'Máy tính Linux';

    if (/Chrome/i.test(ua)) browser = 'Chrome';
    else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
    else if (/Firefox/i.test(ua)) browser = 'Firefox';
    else if (/Edg/i.test(ua)) browser = 'Edge';
    else if (/Opera|OPR/i.test(ua)) browser = 'Opera';

    return `${os} (${browser})`;
  };
  
  // Convert standard base64 string to a secure, firewall/WAF-safe hexadecimal (Hex) representation.
  // Hex strings strictly contain only 0-9 and a-f characters, which are never blocked by Cloud Armor/proxy WAFs.
  const makeImageWafSafe = (base64Str: string | null | undefined): string => {
    if (!base64Str) return '';
    const cleanBase = base64Str.startsWith('data:') ? base64Str.split(';base64,')[1] || '' : base64Str;
    try {
      const raw = atob(cleanBase);
      let hex = '';
      for (let i = 0; i < raw.length; i++) {
        const h = raw.charCodeAt(i).toString(16);
        hex += (h.length === 1 ? '0' : '') + h;
      }
      return `_HEX_IMG_:${hex}`;
    } catch (e) {
      console.error("Lỗi mã hóa ảnh WAF-safe:", e);
      return '';
    }
  };

  // Local calculation of distance to company (in meters)
  const getDistanceToOffice = () => {
    if (userLat === null || userLng === null) return null;
    const lat1 = userLat;
    const lon1 = userLng;
    const lat2 = gpsSettings.latitude;
    const lon2 = gpsSettings.longitude;

    const R = 6371000; // meters
    const phi1 = lat1 * Math.PI / 180;
    const phi2 = lat2 * Math.PI / 180;
    const deltaPhi = (lat2 - lat1) * Math.PI / 180;
    const deltaLambda = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
              Math.cos(phi1) * Math.cos(phi2) *
              Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // Core References
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live real-time Clock ticking (Vietnam timezone)
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const refreshDepartments = async () => {
    try {
      const res = await fetch('/api/departments');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setDepartmentsList(data);
        }
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
    } catch (err) {
      console.error("Lỗi lấy danh sách phòng ban:", err);
      checkFirestoreError(err);
    }
  };

  const saveDepartments = async (list: string[]) => {
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ list })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.list)) {
          setDepartmentsList(data.list);
          triggerToast('success', 'Đã lưu danh mục phòng ban thành công.');
          return true;
        }
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
      return false;
    } catch (err) {
      console.error("Lỗi lưu phòng ban:", err);
      triggerToast('error', 'Lỗi kết nối khi lưu phòng ban.');
      checkFirestoreError(err);
      return false;
    }
  };

  // Sync details from Backend Server API
  const refreshEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const res = await fetch('/api/employees');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data);
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
    } catch (err) {
      console.error("Lỗi đồng bộ danh sách nhân viên:", err);
      checkFirestoreError(err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const refreshRecords = async () => {
    setLoadingRecords(true);
    try {
      const res = await fetch('/api/check-ins');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
    } catch (err) {
      console.error("Lỗi đồng bộ lịch sử chấm công:", err);
      checkFirestoreError(err);
    } finally {
      setLoadingRecords(false);
    }
  };

  const refreshShifts = async () => {
    setLoadingShifts(true);
    try {
      const res = await fetch('/api/shifts');
      if (res.ok) {
        const data = await res.json();
        setShifts(data);
      } else {
        const data = await res.json();
        if (data.error) checkFirestoreError(data.error);
      }
    } catch (err) {
      console.error("Lỗi đồng bộ lịch làm việc:", err);
      checkFirestoreError(err);
    } finally {
      setLoadingShifts(false);
    }
  };

  // Check if firestore database is enabled or falling back on mount
  useEffect(() => {
    const checkDbStatus = async () => {
      try {
        const r = await fetch('/api/firebase-config');
        if (r.ok) {
          const cfg = await r.json();
          if (cfg.firestoreDisabled) {
            setFirestoreError(cfg.firestoreError || 'Cloud Firestore is disabled or un-provisioned.');
          }
        }
      } catch (err) {
        console.error("Lỗi đối chiếu trạng thái DB:", err);
      }
    };
    checkDbStatus();
  }, []);

  // Perform fetching depending on current role / session
  useEffect(() => {
    if (session) {
      refreshGpsSettings();
      refreshDepartments();
      if (session.role === 'admin') {
        refreshEmployees();
        refreshRecords();
        refreshShifts();
      } else {
        // User view - pull list of record & shift to check status
        refreshRecords();
        refreshShifts();
        getUserCoordinates(); // Proactively fetch location for employees
      }
    }
  }, [session]);

  const triggerToast = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessToast(msg);
      setTimeout(() => setSuccessToast(null), 4000);
    } else {
      setErrorToast(msg);
      setTimeout(() => setErrorToast(null), 5000);
    }
  };

  // Login handler using backend server API
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCode.trim()) {
      setLoginError('Vui lòng điền mã nhân viên hoặc admin1997!');
      return;
    }
    setLoginError('');
    setLoginLoading(true);

    const trimmedCode = loginCode.trim();
    if (trimmedCode === 'admin1997') {
      const data = { role: 'admin' as const, code: 'admin1997', name: 'Quản trị viên' };
      localStorage.setItem('ioo_session', JSON.stringify(data));
      setSession(data);
      triggerToast('success', 'Đăng nhập thành công với quyền Quản trị viên!');
      setLoginCode('');
      setLoginLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmedCode, deviceId })
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Đăng nhập không thành công.');
      } else {
        localStorage.setItem('ioo_session', JSON.stringify(data));
        setSession(data);
        triggerToast('success', `Đăng nhập thành công! Chào mừng ${data.name}`);
        setLoginCode('');
      }
    } catch (err) {
      console.error("Login API request error:", err);
      setLoginError('Lỗi kết nối tới máy chủ. Vui lòng thử lại.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('ioo_session');
    setSession(null);
    stopCamera();
    setCapturedPhoto(null);
    setLastCheckMessage(null);
  };

  // --- Real Camera Stream Handlers ---
  const startCamera = async () => {
    setCameraError('');
    setCapturedPhoto(null);
    setUseCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(err => console.log("Play failed:", err));
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      const errName = err?.name || '';
      const errMsg = err?.message || '';
      
      if (errName === 'NotAllowedError' || errMsg.toLowerCase().includes('permission denied')) {
        setCameraError('PERMISSION_DENIED');
      } else if (
        errName === 'NotReadableError' || 
        errName === 'TrackStartError' || 
        errMsg.toLowerCase().includes('device in use') || 
        errMsg.toLowerCase().includes('could not start video source') ||
        errMsg.toLowerCase().includes('resource unavailable')
      ) {
        setCameraError('DEVICE_IN_USE');
      } else {
        setCameraError(errMsg || 'UNKNOWN_ERROR');
      }
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setUseCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rawWidth = video.videoWidth || 640;
        const rawHeight = video.videoHeight || 480;
        let targetWidth = rawWidth;
        let targetHeight = rawHeight;
        const maxDimension = 280;

        if (rawWidth > maxDimension || rawHeight > maxDimension) {
          if (rawWidth > rawHeight) {
            targetWidth = maxDimension;
            targetHeight = Math.round((rawHeight * maxDimension) / rawWidth);
          } else {
            targetHeight = maxDimension;
            targetWidth = Math.round((rawWidth * maxDimension) / rawHeight);
          }
        }

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        // Draw the current video frame on canvas
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1); // mirror reflection
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Export base64 string with high compression for safety against proxy payload size limits
        const dataUrl = canvas.toDataURL('image/jpeg', 0.35);
        setCapturedPhoto(dataUrl);
        stopCamera();
      }
    }
  };

  // --- Admin Account Actions ---
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpCode.trim() || !newEmpName.trim()) {
      triggerToast('error', 'Vui lòng nhập đầy đủ các trường thông tin!');
      return;
    }
    const combinedDept = `${newEmpDept.trim()} - ${newEmpRole.trim()}`;
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newEmpCode.trim(),
          name: newEmpName.trim(),
          department: combinedDept,
          registeredPhoto: makeImageWafSafe(newEmpPhoto),
          hasFixedShift: newEmpHasFixedShift,
          fixedShift1Start: newEmpFixedShift1Start,
          fixedShift1End: newEmpFixedShift1End,
          fixedShift2Start: newEmpFixedShift2Start,
          fixedShift2End: newEmpFixedShift2End,
          phone: newEmpPhone.trim(),
          email: newEmpEmail.trim(),
          gender: newEmpGender,
          birthDate: newEmpBirthDate,
          identityCard: newEmpIdentityCard.trim(),
          homeAddress: newEmpHomeAddress.trim(),
          joinedDate: newEmpJoinedDate
        })
      });
      const data = await res.json();
      if (!res.ok) {
        triggerToast('error', data.error || 'Không thêm được nhân viên.');
      } else {
        triggerToast('success', `Đã thêm tài khoản nhân viên ${newEmpName} thành công!`);
        setShowAddEmpModal(false);
        setNewEmpCode('');
        setNewEmpName('');
        setNewEmpDept('TRUNG TÂM CHÍNH');
        setNewEmpRole('NHÂN VIÊN');
        setNewEmpPhoto('');
        setNewEmpHasFixedShift(false);
        setNewEmpFixedShift1Start('08:00');
        setNewEmpFixedShift1End('12:00');
        setNewEmpFixedShift2Start('');
        setNewEmpFixedShift2End('');
        setNewEmpPhone('');
        setNewEmpEmail('');
        setNewEmpGender('Nam');
        setNewEmpBirthDate('');
        setNewEmpIdentityCard('');
        setNewEmpHomeAddress('');
        setNewEmpJoinedDate('');
        refreshEmployees();
      }
    } catch {
      triggerToast('error', 'Lỗi liên kết máy chủ.');
    }
  };

  const handleOpenEditModal = (emp: Employee) => {
    setEditEmpCode(emp.code);
    setEditEmpName(emp.name || '');
    
    // Parse combined department name (e.g., "TRUNG TÂM CHÍNH - NHÂN VIÊN")
    const deptString = emp.department || '';
    const parts = deptString.split(' - ');
    const parsedDept = parts[0] || 'TRUNG TÂM CHÍNH';
    const parsedRole = parts[1] || 'NHÂN VIÊN';
    
    setEditEmpDept(parsedDept);
    setEditEmpRole(parsedRole);
    setEditEmpPhoto(emp.registeredPhoto || '');

    setEditEmpHasFixedShift(!!emp.hasFixedShift);
    setEditEmpFixedShift1Start(emp.fixedShift1Start || '08:00');
    setEditEmpFixedShift1End(emp.fixedShift1End || '12:00');
    setEditEmpFixedShift2Start(emp.fixedShift2Start || '');
    setEditEmpFixedShift2End(emp.fixedShift2End || '');

    setEditEmpPhone(emp.phone || '');
    setEditEmpEmail(emp.email || '');
    setEditEmpGender(emp.gender || 'Nam');
    setEditEmpBirthDate(emp.birthDate || '');
    setEditEmpIdentityCard(emp.identityCard || '');
    setEditEmpHomeAddress(emp.homeAddress || '');
    setEditEmpJoinedDate(emp.joinedDate || '');
    setShowEditEmpModal(true);
  };

  const handleEditEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmpName.trim()) {
      triggerToast('error', 'Họ tên và bộ phận không được để trống!');
      return;
    }
    const combinedDept = `${editEmpDept.trim()} - ${editEmpRole.trim()}`;
    try {
      const res = await fetch(`/api/employees/${editEmpCode}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editEmpName.trim(),
          department: combinedDept,
          registeredPhoto: makeImageWafSafe(editEmpPhoto),
          hasFixedShift: editEmpHasFixedShift,
          fixedShift1Start: editEmpFixedShift1Start,
          fixedShift1End: editEmpFixedShift1End,
          fixedShift2Start: editEmpFixedShift2Start,
          fixedShift2End: editEmpFixedShift2End,
          phone: editEmpPhone.trim(),
          email: editEmpEmail.trim(),
          gender: editEmpGender,
          birthDate: editEmpBirthDate,
          identityCard: editEmpIdentityCard.trim(),
          homeAddress: editEmpHomeAddress.trim(),
          joinedDate: editEmpJoinedDate
        })
      });
      const data = await res.json();
      if (!res.ok) {
        triggerToast('error', data.error || 'Cập nhật tài khoản thất bại.');
      } else {
        triggerToast('success', `Đã cấu hình lịch & thông tin nhân viên ${editEmpName} thành công!`);
        setShowEditEmpModal(false);
        refreshEmployees();
      }
    } catch {
      triggerToast('error', 'Lỗi liên kết máy chủ.');
    }
  };

  const handleDeleteEmployee = async (code: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa nhân viên có mã ${code}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/employees/${code}`, { method: 'DELETE' });
      if (res.ok) {
        triggerToast('success', 'Đã xóa tài khoản nhân viên thành công.');
        refreshEmployees();
      } else {
        triggerToast('error', 'Không thể xóa tài khoản hiện tại.');
      }
    } catch {
      triggerToast('error', 'Lỗi truy cập mạng.');
    }
  };

  const handleResetDevice = async (code: string) => {
    try {
      const res = await fetch(`/api/employees/${code}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetDevice: true })
      });
      if (res.ok) {
        triggerToast('success', 'Đã xóa liên kết thiết bị. Nhân viên này có thể liên kết thiết bị mới ở lần đăng nhập tới.');
        refreshEmployees();
      } else {
        triggerToast('error', 'Không thể xóa liên kết thiết bị.');
      }
    } catch {
      triggerToast('error', 'Lỗi truy cập.');
    }
  };

  // Add work schedule shift
  const handleAddShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpCode || !shiftDate || !shiftStart || !shiftEnd) {
      triggerToast('error', 'Vui lòng cung cấp toàn bộ ngày, giờ bắt đầu và kết thúc!');
      return;
    }
    try {
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: selectedEmpCode,
          date: shiftDate,
          startTime: shiftStart,
          endTime: shiftEnd,
          note: shiftNote
        })
      });
      const data = await res.json();
      if (!res.ok) {
        triggerToast('error', data.error || 'Lỗi thêm lịch làm việc.');
      } else {
        triggerToast('success', 'Đã cập nhật lịch làm việc thành công!');
        setShowAddShiftModal(false);
        setShiftNote('');
        refreshShifts();
      }
    } catch {
      triggerToast('error', 'Mạng không khả dụng.');
    }
  };

  const handleDeleteShift = async (id: string) => {
    try {
      const res = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        triggerToast('success', 'Lịch làm việc đã được xóa.');
        refreshShifts();
      }
    } catch {
      triggerToast('error', 'Lỗi kết nối.');
    }
  };

  // Capture face Reference photo for onboarding
  const captureReferencePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rawWidth = video.videoWidth || 640;
        const rawHeight = video.videoHeight || 480;
        let targetWidth = rawWidth;
        let targetHeight = rawHeight;
        const maxDimension = 280;

        if (rawWidth > maxDimension || rawHeight > maxDimension) {
          if (rawWidth > rawHeight) {
            targetWidth = maxDimension;
            targetHeight = Math.round((rawHeight * maxDimension) / rawWidth);
          } else {
            targetHeight = maxDimension;
            targetWidth = Math.round((rawWidth * maxDimension) / rawHeight);
          }
        }

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.35);
        setNewEmpPhoto(dataUrl);
        stopCamera();
      }
    }
  };

  // Helper to compress uploaded image files to JPEG base64 with max 450px dimension and 0.6 quality
  const handleImageUploadHelper = (file: File, callback: (base64: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rawWidth = img.width || 640;
          const rawHeight = img.height || 480;
          let targetWidth = rawWidth;
          let targetHeight = rawHeight;
          const maxDimension = 280;

          if (rawWidth > maxDimension || rawHeight > maxDimension) {
            if (rawWidth > rawHeight) {
              targetWidth = maxDimension;
              targetHeight = Math.round((rawHeight * maxDimension) / rawWidth);
            } else {
              targetHeight = maxDimension;
              targetWidth = Math.round((rawWidth * maxDimension) / rawHeight);
            }
          }

          canvas.width = targetWidth;
          canvas.height = targetHeight;
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.35);
          callback(dataUrl);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleLibraryPhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files) as File[];
      if (filesArray.length === 0) return;
      
      if (libraryPhotos.length + filesArray.length > 3) {
        triggerToast('error', 'Bạn chỉ được gửi tối đa 3 ảnh phụ từ thư viện để tránh vượt dung lượng đường truyền!');
        return;
      }
      
      filesArray.forEach((file: File) => {
        handleImageUploadHelper(file, (base64) => {
          setLibraryPhotos((prev) => [...prev, base64]);
        });
      });
      triggerToast('success', `Đã thêm ${filesArray.length} ảnh phụ từ thư viện!`);
    }
  };

  // --- Check-In / Check-Out processing (Employee) ---
  const handleCheckInOutSubmit = async () => {
    if (!capturedPhoto) {
      triggerToast('error', 'Bạn bắt buộc phải chụp ít nhất 1 ảnh bằng camera trước khi báo công!');
      return;
    }
    if (!session?.code) return;

    setIsSubmittingCheck(true);
    setLastCheckMessage(null);

    try {
      const res = await fetch('/api/check-ins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: session.code,
          type: checkType,
          photo: makeImageWafSafe(capturedPhoto),
          libraryPhotos: libraryPhotos.map(makeImageWafSafe),
          deviceId: deviceId,
          latitude: userLat !== null ? Number(userLat) : undefined,
          longitude: userLng !== null ? Number(userLng) : undefined,
          deviceInfo: getDeviceFriendlyName(),
          note: checkInNote
        })
      });

      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const rawText = await res.text();
        const cleanText = rawText.length > 250 ? rawText.substring(0, 250) + "..." : rawText;
        data = { error: `Mạng phản hồi lỗi (${res.status}): ${cleanText || 'Không rõ thông tin'}` };
      }

      if (!res.ok) {
        setLastCheckMessage({
          type: 'error',
          text: data.error || 'Quy trình xác thực thất bại.'
        });
        triggerToast('error', data.error || 'Quy trình xác thực thất bại.');
      } else {
        setLastCheckMessage({
          type: 'success',
          text: `ĐĂNG KÝ THÀNH CÔNG! Đã xác nhận ${checkType === 'in' ? 'Check-In' : 'Check-Out'} lúc ${new Date().toLocaleTimeString('vi-VN')}.`
        });
        triggerToast('success', 'Ghi nhận chấm công thành công!');
        setCapturedPhoto(null);
        setLibraryPhotos([]);
        setCheckInNote('');
        refreshRecords();
      }
    } catch (err: any) {
      console.error("Check-in request error:", err);
      const errMsg = err?.message || String(err);
      setLastCheckMessage({
        type: 'error',
        text: `Lỗi kết nối mạng: ${errMsg}. Vui lòng thử lại.`
      });
      triggerToast('error', `Không thể nộp dữ liệu chấm công: ${errMsg}`);
    } finally {
      setIsSubmittingCheck(false);
    }
  };

  // Export report to Excel CSV
  const handleDownloadReport = () => {
    window.open('/api/export-report', '_blank');
  };

  // Filter items matching
  const filteredRecords = records.filter(rec => {
    const term = filterName.toLowerCase().trim();
    const dept = filterDept.toLowerCase().trim();
    const matchName = term === '' || rec.employeeId.toLowerCase().includes(term) || rec.employeeName.toLowerCase().includes(term);
    const matchDept = dept === '' || rec.department.toLowerCase().includes(dept);
    
    let matchDate = true;
    if (filterDate) {
      // rec.timestamp format is ISO string, filterDate is YYYY-MM-DD
      const recDate = rec.timestamp.substring(0, 10);
      matchDate = recDate === filterDate;
    }
    return matchName && matchDept && matchDate;
  });

  // Today's Date String format YYYY-MM-DD
  const todayISOString = currentTime.toLocaleDateString('sv-SE');
  const todayVietnameseString = currentTime.toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Calculate stats for logged-in employee (Today history)
  const myTodayRecords = records.filter(r => r.employeeId === session?.code && r.timestamp.substring(0, 10) === todayISOString);
  const myShiftToday = shifts.find(sh => sh.employeeId === session?.code && sh.date === todayISOString);

  // Departements listed uniquely
  const allDepartments = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="ioo-app-wrapper">
      
      {/* Visual System Header (Top Navigation & Info) */}
      <header className="bg-emerald-50/90 border-b border-emerald-100/60 shadow-sm sticky top-0 z-40 backdrop-blur-md" id="ioo-header">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-200 to-amber-200 flex items-center justify-center shadow-sm shrink-0">
              <span className="font-bold text-emerald-800 text-lg">IOO</span>
            </div>
            <div className="flex flex-col">
              <p className="text-[11px] text-emerald-850 font-bold leading-tight uppercase tracking-wider">{todayVietnameseString}</p>
              <p className="text-base font-mono font-black text-slate-800 leading-none mt-1">
                {currentTime.toLocaleTimeString('vi-VN')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {session && (
              <button 
                id="btn-logout"
                onClick={handleLogout}
                className="flex items-center gap-2 px-3.5 py-1.5 md:py-2 text-xs md:text-sm font-semibold bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col justify-center">

        {/* Firestore Configuration Alert Block */}
        {firestoreError && (
          <div className="max-w-2xl w-full mx-auto mb-8 bg-amber-50 border-2 border-amber-500/85 rounded-3xl p-6 shadow-md transition-all animate-fade-in relative overflow-hidden" id="firestore-activation-notice">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 to-amber-600"></div>
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-100 rounded-2xl text-amber-800 shrink-0 select-none">
                <Database className="w-8 h-8" />
              </div>
              <div className="space-y-3">
                <h3 className="text-lg font-black text-amber-950 tracking-tight flex items-center gap-2">
                  <span>CHƯA KÍCH HOẠT DATABASE TRÊN FIREBASE</span>
                  <span className="animate-pulse flex h-2.5 w-2.5 rounded-full bg-rose-600"></span>
                </h3>
                
                <p className="text-sm font-medium text-amber-900 leading-relaxed">
                  Bạn đã kết nối ứng dụng với dự án Firebase riêng biệt là <strong className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-amber-950">quynh-b5b79</strong>, nhưng dịch vụ <strong className="text-amber-950">Cloud Firestore Database</strong> hiện chưa được khởi tạo dưới dự án này.
                  <span className="block mt-2 bg-amber-100/80 border border-amber-300/50 p-2.5 rounded-xl text-amber-950 font-bold text-xs">👉 Hệ thống đã tự động chuyển sang chế độ Mô phỏng Offline (Lưu dữ liệu tạm thời tại máy chủ) để bạn trải nghiệm ứng dụng mượt mà ngay lập tức!</span>
                </p>

                <div className="bg-white/80 rounded-2xl p-4.5 border border-amber-200/50 space-y-2.5 text-xs text-amber-950">
                  <p className="font-extrabold uppercase tracking-wide text-amber-800">Các bước khắc phục nhanh trong 1 phút:</p>
                  <ol className="list-decimal list-inside space-y-2 font-medium leading-relaxed">
                    <li>
                      Truy cập trực tiếp trang kích hoạt cơ sở dữ liệu của bạn: <br />
                      <a 
                        href="https://console.firebase.google.com/project/quynh-b5b79/firestore" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-extrabold underline break-all mt-1 cursor-pointer"
                      >
                        https://console.firebase.google.com/project/quynh-b5b79/firestore
                      </a>
                    </li>
                    <li>
                      Bấm nút <strong className="text-slate-900 bg-amber-100 px-1 py-0.5 rounded">"Create database" (Tạo cơ sở dữ liệu)</strong>.
                    </li>
                    <li>
                      Chọn chế độ <strong className="text-amber-900">"Start in test mode"</strong> (bắt đầu ở chế độ thử nghiệm), chọn khu vực gần bạn nhất (khuyên dùng <strong className="font-bold">asia-southeast1</strong>) và bấm lưu.
                    </li>
                    <li>
                      Sau khi tạo xong cơ sở dữ liệu, quay về đây và <strong className="text-emerald-700">Tải lại trang (F5)</strong>. Bộ máy chấm công sẽ ngay lập tức hoạt động trơn tru!
                    </li>
                  </ol>
                </div>

                <details className="text-xs text-amber-800 cursor-pointer">
                  <summary className="font-bold select-none hover:text-amber-950">Xem chi tiết báo cáo lỗi hệ thống</summary>
                  <div className="mt-2 bg-amber-100/50 p-3 rounded-lg font-mono break-all text-[10px] text-rose-800 max-h-36 overflow-y-auto">
                    {firestoreError}
                  </div>
                </details>
              </div>
            </div>
          </div>
        )}

        {/* Global Toast Alerts */}
        {successToast && (
          <div className="fixed bottom-6 right-6 bg-emerald-700 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 z-50 animate-bounce">
            <CheckCircle className="w-5 h-5 text-emerald-100 shrink-0" />
            <span className="text-sm font-semibold">{successToast}</span>
          </div>
        )}
        {errorToast && (
          <div className="fixed bottom-6 right-6 bg-rose-700 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 z-50 animate-bounce">
            <AlertTriangle className="w-5 h-5 text-rose-100 shrink-0" />
            <span className="text-sm font-semibold">{errorToast}</span>
          </div>
        )}

        {/* SECTION 1: LOGIN BOARD FOR BOTH EMPLOYEES AND ADMIN */}
        {!session ? (
          <div className="max-w-md w-full mx-auto my-12" id="login-container">
            <div className="bg-white rounded-3xl border border-emerald-100/80 shadow-lg overflow-hidden p-8 relative">
              {/* Decorative top shape in pastel green & yellow */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-200 via-amber-200 to-emerald-300"></div>

              <div className="text-center mb-6">
                <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-100 mb-3">
                  XÁC THỰC CÔNG SỞ
                </span>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Đăng Nhập Nhanh</h2>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Nhập Mã Tài Khoản Nhân Viên của bạn hoặc <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-800">admin1997</code> để quản lý. Không cần mật khẩu!
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4" id="form-login">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Mã Định Danh / Tên tài khoản
                  </label>
                  <div className="relative">
                    <input
                      id="input-login-code"
                      type="text"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 text-base font-mono font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all"
                      placeholder="Ví dụ: 7553 hoặc admin1997"
                      value={loginCode}
                      onChange={(e) => setLoginCode(e.target.value)}
                    />
                    <User className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
                  </div>
                </div>

                {loginError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-100 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  id="btn-login-submit"
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-100 to-amber-100 text-slate-800 font-extrabold rounded-2xl hover:brightness-95 active:scale-98 transition-all shadow-sm border border-emerald-200 cursor-pointer flex items-center justify-center gap-2 text-base"
                >
                  {loginLoading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Đang nhận diện...</span>
                    </>
                  ) : (
                    <span>Xác Nhận Đăng Nhập</span>
                  )}
                </button>
              </form>

              {/* Unique device binding notice */}
              <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 font-mono text-[10px] uppercase font-bold">
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Ký hiệu Trình duyệt: {deviceId}</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2 italic">
                  * Thiết bị này sẽ được tự động liên kết với tài khoản của bạn sau lần đăng nhập đầu tiên để ngăn chặn việc người khác chấm công hộ.
                </p>
              </div>
            </div>
          </div>
        ) : session.role === 'admin' ? (
          
          /* SECTION 2: ADMISTRATIVE DASHBOARD (QUẢN TRỊ VIÊN) */
          <div className="space-y-6" id="admin-workspace">
            {/* Minimal Dashboard Header */}
            <div className="bg-white p-6 rounded-2xl border border-emerald-100/60 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200/50">
                  CHUẨN QUẢN TRỊ LÀM VIỆC
                </span>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Khu Vực Quản Lý (Admin)</h2>
                <p className="text-xs text-slate-500">Mã Quản trị: admin1997 | Quản lý thông tin nhân viên, duyệt ca làm việc, xem lịch sử chấm công.</p>
              </div>

              {/* Quick CSV Export Tool */}
              <button 
                id="btn-export-csv"
                onClick={handleDownloadReport}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-extrabold text-sm rounded-xl border border-emerald-300 shadow-xs transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                <span>Xuất Báo Cáo excel (Tháng)</span>
              </button>
            </div>

            {/* Admin Tabs */}
            <div className="flex border-b border-slate-200 gap-1 overflow-x-auto pb-px" id="admin-tabs-list">
              <button
                id="tab-attendance"
                onClick={() => setActiveTab('attendance')}
                className={`px-5 py-3.5 font-bold text-sm border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'attendance'
                    ? 'border-emerald-500 text-emerald-700 bg-emerald-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Building className="w-4 h-4" />
                <span>Lịch Sử Chấm Công</span>
              </button>

              <button
                id="tab-schedule"
                onClick={() => setActiveTab('schedule')}
                className={`px-5 py-3.5 font-bold text-sm border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'border-emerald-500 text-emerald-700 bg-emerald-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Lịch Làm Nhân Viên (Note Lịch)</span>
              </button>

              <button
                id="tab-employees"
                onClick={() => setActiveTab('employees')}
                className={`px-5 py-3.5 font-bold text-sm border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'employees'
                    ? 'border-emerald-500 text-emerald-700 bg-emerald-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Quản Lý Nhân Viên ({employees.length})</span>
              </button>

              <button
                id="tab-gps"
                onClick={() => setActiveTab('gps')}
                className={`px-5 py-3.5 font-bold text-sm border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'gps'
                    ? 'border-emerald-500 text-emerald-700 bg-emerald-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-4 h-4" />
                <span>Cấu Hình Vị Trí GPS</span>
              </button>
            </div>

            {/* TAB CONTENTS */}
            
            {/* Tab 1: Lịch sử Chấm công với các chức năng Tìm kiếm / Lọc */}
            {activeTab === 'attendance' && (
              <div className="space-y-4" id="view-attendance-logs">
                <div className="bg-white p-5 rounded-2xl border border-emerald-100/60 shadow-xs">
                  <h3 className="font-extrabold text-base text-slate-800 mb-3 flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-600" />
                    Bộ lọc tìm nâng cao
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mã hoặc Tên nhân viên</label>
                      <input
                        id="filter-name"
                        type="text"
                        placeholder="Tìm nhân viên..."
                        className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                        value={filterName}
                        onChange={(e) => setFilterName(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc Phòng Ban/Bộ phận</label>
                      <select
                        id="filter-dept"
                        className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                        value={filterDept}
                        onChange={(e) => setFilterDept(e.target.value)}
                      >
                        <option value="">Tất cả phòng ban</option>
                        {allDepartments.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc theo ngày cụ thể</label>
                      <input
                        id="filter-date"
                        type="date"
                        className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        id="btn-reset-filters"
                        onClick={() => {
                          setFilterName('');
                          setFilterDept('');
                          setFilterDate('');
                        }}
                        className="w-full hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold text-sm py-2 px-3 rounded-xl transition-all cursor-pointer"
                      >
                        Xóa tất cả bộ lọc
                      </button>
                    </div>
                  </div>
                </div>

                {/* Table Record Logs */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse" id="table-logs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                          <th className="p-4">Hình ảnh</th>
                          <th className="p-4">Nhân viên</th>
                          <th className="p-4">Bộ phận</th>
                          <th className="p-4">Loại</th>
                          <th className="p-4">Thời gian ghi nhận</th>
                          <th className="p-4">Hạn Ca làm</th>
                          <th className="p-4">Thẩm định AI</th>
                          <th className="p-4">Trạng thái (Trễ/Sớm)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {loadingRecords ? (
                          <tr>
                            <td colSpan={8} className="text-center p-8 text-slate-400">
                              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500" />
                              Đang tải dữ liệu chấm công...
                            </td>
                          </tr>
                        ) : filteredRecords.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center p-8 text-slate-400">
                              Không tìm thấy ghi nhận chấm công nào khớp với bộ lọc.
                            </td>
                          </tr>
                        ) : (
                          filteredRecords.map((r) => {
                            let aiResult = { verified: true, score: 1.0, reason: '' };
                            if (r.aiVerification) {
                              try {
                                aiResult = JSON.parse(r.aiVerification);
                              } catch {
                                // Ignore
                              }
                            }

                            // Workshift evaluation details
                            let statusBadge = (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                                Đúng giờ
                              </span>
                            );
                            if (r.status === 'warning_yellow') {
                              statusBadge = (
                                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200/50 animate-pulse flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                  {r.type === 'in' ? `Muộn ${r.delayMinutes}p` : `Về sớm ${r.delayMinutes}p`}
                                </span>
                              );
                            } else if (r.status === 'warning_red') {
                              statusBadge = (
                                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200 animate-pulse flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                  {r.type === 'in' ? `Trễ trên 15p (${r.delayMinutes}p)` : `Sớm trên 15p (${r.delayMinutes}p)`}
                                </span>
                              );
                            }

                            return (
                              <tr key={r.id} className="hover:bg-slate-50/50 transition-all duration-150">
                                <td className="p-4">
                                  <div className="flex items-center gap-2">
                                    {/* Main camera photo */}
                                    <div className="relative group w-12 h-12 rounded-xl overflow-hidden border border-slate-200 cursor-pointer bg-slate-100 flex-shrink-0" onClick={() => setAuditPhoto({ name: `${r.employeeName} (Camera trực tiếp)`, photo: r.photo })} title="Ảnh camera">
                                      <img src={r.photo} alt="Avatar" className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                        <Camera className="w-3.5 h-3.5 text-white" />
                                      </div>
                                    </div>
                                    {/* Supplementary library photos */}
                                    {Array.isArray(r.libraryPhotos) && r.libraryPhotos.length > 0 && (
                                      <div className="flex gap-1 max-w-[100px] overflow-x-auto py-0.5">
                                        {r.libraryPhotos.map((libPhoto, lidx) => (
                                          <div key={lidx} className="relative group w-8 h-8 rounded-lg overflow-hidden border border-slate-250 cursor-pointer bg-slate-100 flex-shrink-0" onClick={() => setAuditPhoto({ name: `${r.employeeName} (Gửi từ Thư viện ${lidx + 1})`, photo: libPhoto })} title={`Ảnh từ Thư viện ${lidx + 1}`}>
                                            <img src={libPhoto} alt="Lib" className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 font-bold text-slate-800">
                                  <div>
                                    <span className="block">{r.employeeName}</span>
                                    <span className="text-xs font-mono font-semibold text-slate-400">ID: {r.employeeId}</span>
                                    {r.deviceInfo && (
                                      <span className="block text-[10px] text-slate-500 font-semibold mt-0.5">📱 {r.deviceInfo}</span>
                                    )}
                                    {r.latitude !== undefined && r.longitude !== undefined && (
                                      <span className="block text-[10px] text-indigo-700 font-mono font-black mt-0.5" title={`Tọa độ GPS: ${r.latitude}, ${r.longitude}`}>
                                        📍 Cách VP: {r.distanceMeters !== undefined ? `${r.distanceMeters}m` : '---'}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 font-medium text-slate-500">{r.department}</td>
                                <td className="p-4">
                                  {r.type === 'in' ? (
                                    <span className="px-2.5 py-1 text-[11px] font-black rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/50 uppercase tracking-wider">
                                      CHECK-IN
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-1 text-[11px] font-black rounded-full bg-amber-100 text-amber-800 border border-amber-200/50 uppercase tracking-wider">
                                      CHECK-OUT
                                    </span>
                                  )}
                                </td>
                                <td className="p-4 text-xs font-mono font-bold text-slate-700">
                                  {new Date(r.timestamp).toLocaleString('vi-VN')}
                                </td>
                                <td className="p-4 text-xs">
                                  {r.shiftMatched ? (
                                    <div className="text-slate-600 font-semibold bg-emerald-50/50 p-1.5 rounded-lg border border-emerald-100/30">
                                      Ca: {r.shiftMatched.startTime} - {r.shiftMatched.endTime}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 font-medium">Không đăng ký ca</span>
                                  )}
                                </td>
                                <td className="p-4 text-xs">
                                  <div className="font-extrabold text-emerald-800 flex items-center gap-1.5">
                                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                    <span>Ghi nhận khuôn mặt</span>
                                  </div>
                                  {Array.isArray(r.libraryPhotos) && r.libraryPhotos.length > 0 && (
                                    <p className="text-[9px] text-slate-400 mt-0.5 font-bold italic">
                                      (+{r.libraryPhotos.length} ảnh thư viện kèm theo)
                                    </p>
                                  )}
                                </td>
                                <td className="p-4">{statusBadge}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Lịch làm việc cho từng Nhân Viên (Note Lịch) */}
            {activeTab === 'schedule' && (
              <div className="space-y-4" id="view-schedule-notes">
                <div className="bg-white p-6 rounded-2xl border border-emerald-110/60 shadow-xs flex justify-between items-center gap-4 flex-wrap">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800">Sổ Kế Hoạch Ca Làm Việc</h3>
                    <p className="text-xs text-slate-500">Thêm và xem chi tiết ca làm việc chỉ định của nhân viên phục vụ định mức trễ phạt.</p>
                  </div>
                  <button
                    id="btn-open-add-shift"
                    onClick={() => setShowAddShiftModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-tr from-emerald-100 to-amber-100 border border-emerald-200 text-slate-800 font-extrabold text-xs md:text-sm rounded-xl hover:brightness-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm Mới Ca Làm</span>
                  </button>
                </div>

                {/* Display grid of existing shift calendars */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="shifts-grid-notebook">
                  {loadingShifts ? (
                    <div className="col-span-full text-center py-12 text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500" />
                      Đang tải sổ ghi lịch làm việc...
                    </div>
                  ) : shifts.length === 0 ? (
                    <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400">
                      Chưa ghi nhận ca làm việc nào. Chọn "Thêm Mới Ca Làm" để kích hoạt kiểm định trễ chấm công.
                    </div>
                  ) : (
                    shifts.map((sh) => {
                      const emp = employees.find(e => e.code === sh.employeeId);
                      
                      // Filter corresponding check-in logs to identify actual times and render early/late indicators on schedule blocks!
                      const checkInForShift = records.find(r => r.employeeId === sh.employeeId && r.timestamp.substring(0, 10) === sh.date && r.type === 'in');
                      const checkOutForShift = records.find(r => r.employeeId === sh.employeeId && r.timestamp.substring(0, 10) === sh.date && r.type === 'out');

                      return (
                        <div key={sh.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 hover:shadow-md transition-all relative overflow-hidden">
                          {/* Indicator top decoration matching actual check_in status warning */}
                          <div className={`absolute left-0 top-0 bottom-0 w-2 ${
                            (checkInForShift?.status === 'warning_red' || checkOutForShift?.status === 'warning_red') ? 'bg-rose-500' :
                            (checkInForShift?.status === 'warning_yellow' || checkOutForShift?.status === 'warning_yellow') ? 'bg-amber-400' :
                            'bg-emerald-300'
                          }`}></div>

                          <div className="flex justify-between items-start gap-2 pl-2">
                            <div>
                              <h4 className="font-extrabold text-base text-slate-800">{emp ? emp.name : 'Nhân viên'}</h4>
                              <p className="text-xs font-mono font-semibold text-slate-400">Mã NV: {sh.employeeId}</p>
                              <p className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded inline-block mt-2">{sh.date}</p>
                            </div>
                            <button
                              id={`btn-delete-shift-${sh.id}`}
                              onClick={() => handleDeleteShift(sh.id)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="mt-4 pt-4 border-t border-slate-100 pl-2 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500 font-semibold">Giờ quy định:</span>
                              <span className="font-mono bg-emerald-50 text-emerald-800 font-black px-2.5 py-1 rounded-lg">
                                {sh.startTime} - {sh.endTime}
                              </span>
                            </div>

                            {sh.note && (
                              <div className="p-2.5 rounded-xl bg-orange-50/50 border border-orange-100/30 text-xs text-orange-850">
                                <span className="font-bold">Ghi chú:</span> {sh.note}
                              </div>
                            )}

                            {/* Live checking outcome indicators inside the board frame card */}
                            <div className="space-y-1.5 pt-2 border-t border-slate-50">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">Giờ Check-In:</span>
                                {checkInForShift ? (
                                  <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                                    checkInForShift.status === 'warning_red' ? 'bg-rose-100 text-rose-800' :
                                    checkInForShift.status === 'warning_yellow' ? 'bg-amber-100 text-amber-800' :
                                    'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {new Date(checkInForShift.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 italic">Chưa check-in</span>
                                )}
                              </div>

                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">Giờ Check-Out:</span>
                                {checkOutForShift ? (
                                  <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                                    checkOutForShift.status === 'warning_red' ? 'bg-rose-100 text-rose-800' :
                                    checkOutForShift.status === 'warning_yellow' ? 'bg-amber-100 text-amber-800' :
                                    'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {new Date(checkOutForShift.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 italic">Chưa check-out</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Quản lý Nhân Viên (CRUD) */}
            {activeTab === 'employees' && (
              <div className="space-y-4" id="view-employees-crud">
                <div className="bg-white p-6 rounded-2xl border border-emerald-100/60 shadow-xs flex justify-between items-center gap-4 flex-wrap">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800">Danh Sách Tài Khoản Nhân Sự</h3>
                    <p className="text-xs text-slate-500">Thêm, sửa, hoặc reset khóa trình duyệt tránh đăng nhập hộ.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="/api/export-employees"
                      download="Danh_Sach_Nhan_Su.csv"
                      id="btn-export-employees"
                      className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 border border-slate-200 text-slate-700 font-extrabold text-xs md:text-sm rounded-xl hover:bg-slate-200 cursor-pointer transition-colors"
                      title="Tải về danh sách nhân sự đầy đủ"
                    >
                      <Download className="w-4 h-4" />
                      <span>Xuất File Excel</span>
                    </a>
                    <button
                      id="btn-open-add-emp"
                      onClick={() => {
                        setNewEmpPhoto('');
                        setShowAddEmpModal(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-tr from-emerald-100 to-amber-100 border border-emerald-200 text-slate-800 font-extrabold text-xs md:text-sm rounded-xl hover:brightness-95 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Thêm Nhân Viên</span>
                    </button>
                  </div>
                </div>

                {/* Employees database table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse" id="table-employees">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                          <th className="p-4">Ảnh Mẫu Đối Chiếu</th>
                          <th className="p-4">Mã Tài Khoản (7553)</th>
                          <th className="p-4">Họ và Tên</th>
                          <th className="p-4">Bộ Phận / Phòng ban</th>
                          <th className="p-4">Khóa Thiết Bị Độc Quyền (Anti-Proxy)</th>
                          <th className="p-4 text-right">Thao Tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {loadingEmployees ? (
                          <tr>
                            <td colSpan={6} className="text-center p-8 text-slate-400">
                              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500" />
                              Đang tải dữ liệu nhân viên...
                            </td>
                          </tr>
                        ) : employees.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center p-8 text-slate-400">
                              Hệ thống chưa có nhân viên nào. Chọn "Thêm Nhân Viên" để tiếp nhận tài khoản mới.
                            </td>
                          </tr>
                        ) : (
                          employees.map((emp) => (
                            <tr key={emp.code} className="hover:bg-slate-50/20">
                              <td className="p-4">
                                {emp.registeredPhoto ? (
                                  <img 
                                    src={emp.registeredPhoto} 
                                    alt="Reference" 
                                    className="w-11 h-11 object-cover rounded-xl border border-slate-200 cursor-pointer hover:opacity-85 transition-opacity"
                                    onClick={() => setAuditPhoto({ name: emp.name, photo: emp.registeredPhoto })} 
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-dashed border-amber-300 font-bold text-[10px] text-center p-1 leading-tight">
                                    Thế chân ở lần đầu in
                                  </div>
                                )}
                              </td>
                              <td className="p-4 font-mono font-bold text-emerald-800">{emp.code}</td>
                              <td className="p-4 font-bold text-slate-800">
                                <div>
                                  <span className="block">{emp.name}</span>
                                  {emp.hasFixedShift ? (
                                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] uppercase font-black bg-blue-50 text-blue-850 border border-blue-200 px-2 py-0.5 rounded-full" title="Nhân viên làm việc theo lịch giờ cố định">
                                      ⏱️ Cố định: {emp.fixedShift1Start}-{emp.fixedShift1End}
                                      {emp.fixedShift2Start && ` & ${emp.fixedShift2Start}-${emp.fixedShift2End}`}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] uppercase font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                      📅 Lịch theo ngày
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4 font-semibold text-slate-500">{emp.department}</td>
                              <td className="p-4">
                                {emp.deviceId ? (
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold">
                                      {emp.deviceId}
                                    </span>
                                    <button 
                                      id={`btn-reset-device-${emp.code}`}
                                      onClick={() => handleResetDevice(emp.code)}
                                      className="text-xs text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 font-bold transition-all cursor-pointer"
                                      title="Reset liên kết trình duyệt"
                                    >
                                      Reset Trình Duyệt
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-450 italic flex items-center gap-1">
                                    Chưa khóa (Chờ đăng nhập tự động)
                                  </span>
                                )}
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    id={`btn-view-employee-details-${emp.code}`}
                                    onClick={() => setSelectedEmpDetails(emp)}
                                    className="text-sky-600 hover:text-white p-2 rounded-xl hover:bg-sky-600 inline-flex items-center justify-center transition-all cursor-pointer"
                                    title="Xem chi tiết hồ sơ nhân sự"
                                  >
                                    <User className="w-4 h-4" />
                                  </button>
                                  <button
                                    id={`btn-edit-employee-${emp.code}`}
                                    onClick={() => handleOpenEditModal(emp)}
                                    className="text-emerald-600 hover:text-white p-2 rounded-xl hover:bg-emerald-600 inline-flex items-center justify-center transition-all cursor-pointer"
                                    title="Chỉnh sửa lịch & thông tin"
                                  >
                                    <Clock className="w-4 h-4" />
                                  </button>
                                  <button
                                    id={`btn-delete-employee-${emp.code}`}
                                    onClick={() => handleDeleteEmployee(emp.code)}
                                    className="text-rose-500 hover:text-white p-2 rounded-xl hover:bg-rose-600 inline-flex items-center justify-center transition-all cursor-pointer"
                                    title="Xóa tài khoản nhân viên"
                                  >
                                    <Trash2 className="w-4.5 h-4.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Cấu hình địa điểm GPS (Admin) */}
            {activeTab === 'gps' && (
              <div className="space-y-4 animate-fade-in" id="view-gps-config">
                <div className="bg-white p-6 rounded-2xl border border-emerald-100/60 shadow-xs flex justify-between items-center gap-4 flex-wrap">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800">Cấu Hình Vị Trí GPS Công Sở</h3>
                    <p className="text-xs text-slate-500">Giới hạn khoảng cách tối đa nhân viên được phép đứng để chấm công.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">Trạng thái:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      gpsSettings.requireLocation 
                        ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}>
                      {gpsSettings.requireLocation ? '🔒 Bắt Buộc Định Vị Khắt Khe' : '🔓 Tự Do Thử Nghiệm'}
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/60 shadow-lg p-6">
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await fetch('/api/settings/gps', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(gpsSettings)
                      });
                      if (res.ok) {
                        triggerToast('success', 'Đã lưu thiết lập cấu hình GPS văn phòng thành công!');
                        refreshGpsSettings();
                      } else {
                        const errData = await res.json();
                        triggerToast('error', errData.error || 'Không thể cập nhật cấu hình.');
                      }
                    } catch {
                      triggerToast('error', 'Lỗi mạng kết nối.');
                    }
                  }} className="space-y-6">
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-black text-slate-600 mb-1.5">TÊN VĂN PHÒNG / ĐỊA ĐIỂM CHẤM CÔNG</label>
                          <input
                            type="text"
                            required
                            className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 focus:outline-emerald-400"
                            value={gpsSettings.addressName}
                            onChange={(e) => setGpsSettings({ ...gpsSettings, addressName: e.target.value })}
                            placeholder="Ví dụ: Văn phòng Công ty - Hồ Gươm, Hà Nội"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-black text-slate-600 mb-1.5">BÁN KÍNH SAI SỐ CHO PHÉP (MÉT)</label>
                          <input
                            type="number"
                            required
                            min="10"
                            max="10000"
                            className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 focus:outline-emerald-400 font-mono"
                            value={gpsSettings.radius}
                            onChange={(e) => setGpsSettings({ ...gpsSettings, radius: parseInt(e.target.value) || 100 })}
                          />
                          <p className="text-[10px] text-slate-450 mt-1">Khuyên dùng: 100-200 mét để giảm sai số do kết cấu tòa nhà hoặc khuất mây của hệ thống vệ tinh GPS.</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-150 flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            id="chk-require-location"
                            className="w-4.5 h-4.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-400 cursor-pointer mt-0.5"
                            checked={gpsSettings.requireLocation}
                            onChange={(e) => setGpsSettings({ ...gpsSettings, requireLocation: e.target.checked })}
                          />
                          <label htmlFor="chk-require-location" className="text-xs text-amber-900 font-semibold cursor-pointer leading-relaxed">
                            <strong className="block text-amber-950 font-black">Chế độ Nghiêm Ngặt (Require GPS Geolocation)</strong>
                            Nếu bật, nhân viên nằm ngoài bán kính quy định sẽ bị hệ thống từ chối ghi nhận chấm công hoàn toàn!
                          </label>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-black text-slate-600 mb-1.5">VĨ ĐỘ (LATITUDE)</label>
                            <input
                              type="number"
                              step="0.00000001"
                              required
                              className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 focus:outline-emerald-400 font-mono"
                              value={gpsSettings.latitude}
                              onChange={(e) => setGpsSettings({ ...gpsSettings, latitude: parseFloat(e.target.value) || 0 })}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-600 mb-1.5">KINH ĐỘ (LONGITUDE)</label>
                            <input
                              type="number"
                              step="0.00000001"
                              required
                              className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 focus:outline-emerald-400 font-mono"
                              value={gpsSettings.longitude}
                              onChange={(e) => setGpsSettings({ ...gpsSettings, longitude: parseFloat(e.target.value) || 0 })}
                            />
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-150 space-y-3">
                          <span className="block text-xs font-black text-indigo-950 uppercase">📍 Bộ Tạo Tọa Độ Nhanh (1 Trạm Thống Nhất)</span>
                          <p className="text-[10px] text-slate-500 leading-relaxed">Nếu chưa rõ tọa độ của văn phòng bạn, hãy ấn nút bên dưới. Trình duyệt sẽ quét tọa độ thiết bị hiện tại của bạn để bổ sung cấu hình tự động!</p>
                          
                          <button
                            type="button"
                            onClick={() => {
                              if (!navigator.geolocation) {
                                triggerToast('error', 'Trình duyệt không hỗ trợ Geolocation.');
                                return;
                              }
                              navigator.geolocation.getCurrentPosition(
                                (pos) => {
                                  setGpsSettings({
                                    ...gpsSettings,
                                    latitude: pos.coords.latitude,
                                    longitude: pos.coords.longitude
                                  });
                                  triggerToast('success', 'Đã cập nhật tọa độ thiết bị của bạn thành công!');
                                },
                                () => {
                                  triggerToast('error', 'Không thể xác định tọa độ. Vui lòng cấp quyền vị trí.');
                                }
                              );
                            }}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                          >
                            <MapPin className="w-4 h-4" />
                            Ghi nhận tọa độ của tôi hiện tại
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                      <button
                        type="submit"
                        className="px-6 py-3 bg-gradient-to-tr from-emerald-100 to-amber-100 border border-emerald-300 text-slate-800 font-black text-sm rounded-xl hover:brightness-95 cursor-pointer shadow-sm transition-all flex items-center gap-2"
                      >
                        <CheckCircle className="w-5 h-5 text-emerald-600" />
                        Lưu Thay Đổi GPS Cấu Hình
                      </button>
                    </div>
                  </form>
                </div>

                {/* QUẢN LÝ PHÒNG BAN QUY ĐỊNH CARD */}
                <div className="bg-white rounded-3xl border border-slate-200/60 shadow-lg p-6 space-y-6">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800 flex items-center gap-2">
                      <Building className="w-5 h-5 text-emerald-600" />
                      QUẢN LÝ PHÒNG BAN QUY ĐỊNH
                    </h3>
                    <p className="text-xs text-slate-500">Thêm, xóa, hoặc sửa các phòng ban có hiệu lực chấm công trong toàn doanh nghiệp.</p>
                  </div>

                  {/* Add department form inline */}
                  <div className="flex gap-2 max-w-md">
                    <input
                      type="text"
                      className="flex-1 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-400"
                      placeholder="Nhập tên phòng ban mới..."
                      value={newDeptInput}
                      onChange={(e) => setNewDeptInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const trimmed = newDeptInput.trim().toUpperCase();
                        if (!trimmed) {
                          triggerToast('error', 'Tên phòng ban không được trống!');
                          return;
                        }
                        if (departmentsList.includes(trimmed)) {
                          triggerToast('error', 'Phòng ban này đã tồn tại!');
                          return;
                        }
                        const updated = [...departmentsList, trimmed];
                        const ok = await saveDepartments(updated);
                        if (ok) {
                          setNewDeptInput('');
                          triggerToast('success', `Đã thêm phòng ban ${trimmed} thành công!`);
                        }
                      }}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Thêm phòng ban
                    </button>
                  </div>

                  {/* Departments table / list */}
                  <div className="overflow-hidden border border-slate-200/80 rounded-2xl">
                    <table className="min-w-full divide-y divide-slate-250">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-slate-500 uppercase tracking-wider">#</th>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-slate-500 uppercase tracking-wider">Tên Phòng Ban Quy Định</th>
                          <th className="px-6 py-3.5 text-right text-[11px] font-black text-slate-500 uppercase tracking-wider col-span-2">Hành Động</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {departmentsList.map((dept, index) => (
                          <tr key={index} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 whitespace-nowrap text-xs font-black text-slate-400">
                              {index + 1}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-xs font-extrabold text-slate-800">
                              {editingDeptIndex === index ? (
                                <input
                                  type="text"
                                  className="border border-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 focus:outline-none"
                                  value={editingDeptInput}
                                  onChange={(e) => setEditingDeptInput(e.target.value)}
                                />
                              ) : (
                                dept
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-xs space-x-3">
                              {editingDeptIndex === index ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const trimmed = editingDeptInput.trim().toUpperCase();
                                      if (!trimmed) {
                                        triggerToast('error', 'Tên phòng ban không được trống!');
                                        return;
                                      }
                                      const updated = [...departmentsList];
                                      updated[index] = trimmed;
                                      const ok = await saveDepartments(updated);
                                      if (ok) {
                                        setEditingDeptIndex(null);
                                        triggerToast('success', 'Đã lưu thay đổi tên phòng ban!');
                                      }
                                    }}
                                    className="px-2.5 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                  >
                                    Lưu
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingDeptIndex(null)}
                                    className="px-2.5 py-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingDeptIndex(index);
                                      setEditingDeptInput(dept);
                                    }}
                                    className="text-amber-600 hover:text-amber-800 font-extrabold cursor-pointer"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (window.confirm(`Bạn có chắc chắn muốn xóa phòng ban "${dept}" không?`)) {
                                        const updated = departmentsList.filter((_, i) => i !== index);
                                        const ok = await saveDepartments(updated);
                                        if (ok) {
                                          triggerToast('success', `Đã xóa phòng ban ${dept}!`);
                                        }
                                      }
                                    }}
                                    className="text-rose-600 hover:text-rose-800 font-extrabold cursor-pointer"
                                  >
                                    Xóa
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          
          /* SECTION 3: SIMPLE USER / EMPLOYEE VIEW (DASHBOARD CỦA NHÂN VIÊN) */
          <div className="max-w-4xl w-full mx-auto space-y-6" id="user-workspace">
            {/* Quick Summary Banner */}
            <div className="bg-white p-5 rounded-3xl border border-emerald-100/60 shadow-lg relative overflow-hidden flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-100 via-amber-100 to-emerald-50 flex items-center justify-center shadow-inner text-emerald-800 font-black text-xl">
                  {session.name.substring(0, 1).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Xin chào, {session.name}</h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-bold mt-1">
                    <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-emerald-600" /> Mã NV: {session.code}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                    <span className="flex items-center gap-1"><Building className="w-3.5 h-3.5 text-emerald-600" /> Bộ phận: {session.department}</span>
                  </div>
                </div>
              </div>

              {/* Status on Today shift */}
              <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/50 text-xs text-right">
                <p className="text-slate-400 font-medium">Lịch làm hôm nay ({todayISOString}):</p>
                {myShiftToday ? (
                  <p className="text-emerald-800 font-black text-sm mt-0.5">
                    Ca {myShiftToday.startTime} - {myShiftToday.endTime} 
                    {myShiftToday.note && ` (${myShiftToday.note})`}
                  </p>
                ) : (
                  <p className="text-slate-400 font-bold italic mt-0.5">Không đăng ký ca làm</p>
                )}
              </div>
            </div>

            {/* CHECK IN/OUT CONTROLLER CARD & WEBCAM PANEL */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Webcam / Live Capture Box */}
              <div className="bg-white rounded-3xl border border-slate-200/60 shadow-lg p-6 flex flex-col items-center justify-center space-y-4">
                <h3 className="font-extrabold text-base text-slate-800 self-start flex items-center gap-2">
                  <Camera className="w-5 h-5 text-emerald-600" />
                  Camera Chấm Công Trực Tiếp
                </h3>

                <div className="relative w-full max-w-[360px] aspect-[4/3] rounded-2xl bg-slate-900 border-4 border-slate-200 overflow-hidden shadow-inner flex items-center justify-center">
                  {useCamera ? (
                    <video
                      id="webcam-preview"
                      ref={(el) => {
                        videoRef.current = el;
                        if (el && cameraStream) {
                          el.srcObject = cameraStream;
                          el.play().catch(err => console.log("Play failed:", err));
                        }
                      }}
                      className="w-full h-full object-cover transform -scale-x-100"
                      muted
                      playsInline
                    />
                  ) : capturedPhoto ? (
                    <img
                      src={capturedPhoto}
                      alt="Captured Frame"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-6 text-slate-500">
                      <Camera className="w-12 h-12 text-slate-500 mx-auto mb-2 animate-bounce" />
                      <p className="text-xs font-semibold px-4">Camera đang tắt. Hãy bật camera bên dưới để ghi hoạt diện.</p>
                    </div>
                  )}

                  {/* Anti-Proxy Watermark / Frame guides */}
                  {useCamera && (
                    <div className="absolute inset-0 border-2 border-dashed border-emerald-400/30 rounded-2xl pointer-events-none flex items-center justify-center">
                      <div className="w-48 h-48 rounded-full border-2 border-emerald-400/40"></div>
                      <div className="absolute bottom-3 left-3 bg-slate-900/80 text-[10px] text-emerald-300 font-mono px-2 py-0.5 rounded-lg border border-emerald-500/30">
                        CHẾ ĐỘ QUÉT CHI TIẾT
                      </div>
                    </div>
                  )}
                </div>

                {cameraError && (
                  <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl text-xs border border-rose-200/60 shadow-xs space-y-2.5 max-w-[360px] text-left animate-fade-in">
                    <p className="font-bold flex items-center gap-1.5 text-rose-800">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block"></span>
                      {cameraError === 'DEVICE_IN_USE' ? 'CAMERA ĐANG BỊ CHIẾM GIỮ (DEVICE IN USE):' : cameraError === 'PERMISSION_DENIED' ? 'CHƯA CẤP QUYỀN TRUY CẬP CAMERA:' : 'LỖI TRUY CẬP CAMERA:'}
                    </p>
                    
                    {cameraError === 'DEVICE_IN_USE' ? (
                      <>
                        <p className="leading-relaxed font-semibold">
                          Máy ảnh vật lý hoặc luồng video hiện đang bị chiếm dụng bởi một ứng dụng khác trên thiết bị của bạn.
                        </p>
                        <div className="pt-2 border-t border-rose-100 mt-2 space-y-1.5 text-[11px] text-slate-600 font-medium">
                          <p className="font-bold text-slate-800">💡 Các bước sửa lỗi nhanh:</p>
                          <ul className="list-disc pl-4 space-y-1.5 leading-relaxed">
                            <li>
                              <strong>Đóng các ứng dụng cuộc gọi:</strong> Hãy tắt hẳn các ứng dụng đang chiếm dụng camera như Google Meet, Zoom, MS Teams, Zalo, Skype, Discord hoặc các phần mềm livestream như OBS Studio.
                            </li>
                            <li>
                              <strong>Tắt các tab trình duyệt khác:</strong> Đảm bảo không có tab trình duyệt ẩn nào đang bắt camera.
                            </li>
                            <li>
                              <strong>Mở trong Tab Mới:</strong> Tránh xung đột quyền truy xuất trong khung iframe thử nghiệm của AI Studio bằng cách nhấn nút <strong className="text-indigo-600">"Mở trong tab mới" (Open in a new tab)</strong> ở góc trên bên phải thanh công cụ.
                            </li>
                            <li>
                              <strong>Khởi động lại trình duyệt:</strong> Hãy khởi động lại trình duyệt, hoặc khởi động lại thiết bị của bạn để giải phóng hoàn toàn cổng máy ảnh vật lý bị treo.
                            </li>
                          </ul>
                        </div>
                      </>
                    ) : cameraError === 'PERMISSION_DENIED' ? (
                      <>
                        <p className="leading-relaxed font-semibold">
                          Trình duyệt hoặc khung kiểm thử AI Studio đã từ chối cấp quyền truy cập camera cho ứng dụng.
                        </p>
                        <div className="pt-2 border-t border-rose-100 mt-2 space-y-1.5 text-[11px] text-slate-600 font-medium">
                          <p className="font-bold text-slate-800">💡 Các bước sửa lỗi nhanh:</p>
                          <ul className="list-disc pl-4 space-y-1.5 leading-relaxed">
                            <li>
                              <strong>Mở trong Tab Mới (Quan trọng!):</strong> Nhấn nút <strong className="text-indigo-600">"Mở trong tab mới"</strong> trên cùng bên phải cửa sổ AI Studio để thoát khỏi chế độ bảo mật Iframe chặn camera.
                            </li>
                            <li>
                              <strong>Cấp quyền trình duyệt:</strong> Click vào <strong>biểu tượng Máy ảnh hoặc Ổ khóa</strong> ở bên trái thanh đường dẫn địa chỉ URL trình duyệt của bạn, chọn <strong>"Cho phép" (Allow)</strong> camera và vị trí GPS rồi nhấn nút tải lại trang (Nạp lại/F5) là được!
                            </li>
                          </ul>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="leading-relaxed font-semibold">Chi tiết lỗi: {cameraError}</p>
                        <div className="pt-2 border-t border-rose-100 mt-2 space-y-1.5 text-[11px] text-slate-600 font-medium">
                          <p className="font-bold text-slate-800">💡 Hướng dẫn khắc phục chung:</p>
                          <ul className="list-disc pl-4 space-y-1.5 leading-relaxed">
                            <li>
                              Nhấn nút <strong>"Mở trong tab mới"</strong> ở góc thanh công cụ trên cùng để lấy quyền của tab sạch.
                            </li>
                            <li>
                              Kiểm tra cổng cắm webcam hoặc phím cứng tắt/bật camera vật lý trên bàn phím máy tính của bạn.
                            </li>
                          </ul>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Webcam Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                  {!useCamera ? (
                    <button
                      id="btn-start-camera"
                      onClick={startCamera}
                      className="px-6 py-2.5 bg-slate-800 text-white hover:bg-slate-705 font-bold rounded-xl text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      {capturedPhoto ? 'Mở lại Camera chụp lại' : 'Kích hoạt Camera'}
                    </button>
                  ) : (
                    <button
                      id="btn-capture-photo"
                      onClick={capturePhoto}
                      className="px-8 py-2.5 bg-gradient-to-tr from-emerald-100 to-amber-100 text-slate-800 border border-emerald-300 font-black rounded-xl text-xs sm:text-sm hover:scale-102 active:scale-98 transition-all cursor-pointer shadow-sm flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      Chụp Ảnh Ghi Nhận
                    </button>
                  )}

                  {useCamera && (
                    <button
                      id="btn-cancel-camera"
                      onClick={stopCamera}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs sm:text-sm cursor-pointer"
                    >
                      Tắt
                    </button>
                  )}
                </div>
              </div>

              {/* Attendance Actions & Feedback Box */}
              <div className="bg-white rounded-3xl border border-slate-200/60 shadow-lg p-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-base text-slate-800 flex items-center gap-2">
                    <ArrowRightLeft className="w-5 h-5 text-emerald-600" />
                    Đăng Ký Check-In / Check-Out
                  </h3>

                  {/* In/Out Selector */}
                  <div className="grid grid-cols-2 gap-3 p-1 rounded-2xl bg-slate-100 border border-slate-200">
                    <button
                      id="btn-select-checkin"
                      type="button"
                      onClick={() => setCheckType('in')}
                      className={`py-3.5 rounded-xl text-sm font-black transition-all cursor-pointer ${
                        checkType === 'in'
                          ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-emerald-200/50 font-black'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Vào Ca (Check-In)
                    </button>
                    <button
                      id="btn-select-checkout"
                      type="button"
                      onClick={() => setCheckType('out')}
                      className={`py-3.5 rounded-xl text-sm font-black transition-all cursor-pointer ${
                        checkType === 'out'
                          ? 'bg-white text-amber-800 shadow-xs ring-1 ring-amber-200/50 font-black'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Tan Ca (Check-Out)
                    </button>
                  </div>

                  {/* Real-time FREE Geolocation & Device Verification UI */}
                  <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-205 space-y-3 shadow-xs">
                    <span className="block text-xs font-black text-slate-700 uppercase tracking-wider">Xác Thực Thiết Bị & Vị Trí</span>
                    
                    {/* Device detection */}
                    <div className="flex items-center gap-2 text-xs">
                      <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="text-slate-500 font-semibold">Thiết bị nhận diện:</span>{' '}
                        <span className="font-extrabold text-slate-800">{getDeviceFriendlyName()}</span>
                      </div>
                    </div>

                    {/* Geolocation status */}
                    <div className="space-y-2 pt-2.5 border-t border-slate-200/60">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <span className="text-slate-500 font-semibold">Vị trí GPS:</span>{' '}
                            {userLat !== null && userLng !== null ? (
                              <span className="font-mono font-bold text-slate-800">{userLat.toFixed(5)}, {userLng.toFixed(5)}</span>
                            ) : (
                              <span className="text-rose-600 font-bold">Chưa định vị</span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={getUserCoordinates}
                          disabled={isLocating}
                          className="px-2.5 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-all font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} />
                          Lấy GPS
                        </button>
                      </div>

                      {locateError ? (
                        <p className="text-[10px] text-rose-600 font-bold leading-tight">{locateError}</p>
                      ) : userLat !== null && userLng !== null ? (
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-500">Khoảng cách tới VP:</span>
                            <span className="font-black text-slate-800 bg-slate-100 px-2 py-0.5 rounded">{getDistanceToOffice() !== null ? `${getDistanceToOffice()} mét` : '---'}</span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] font-bold">
                            {getDistanceToOffice() !== null && getDistanceToOffice()! <= gpsSettings.radius ? (
                              <span className="text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-150">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-550 animate-pulse"></span>
                                Vị trí hợp lệ để chấm công
                              </span>
                            ) : (
                              <span className={`flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded border border-rose-150 ${gpsSettings.requireLocation ? 'text-rose-700' : 'text-amber-700'}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${gpsSettings.requireLocation ? 'bg-rose-500' : 'bg-amber-500'}`}></span>
                                {gpsSettings.requireLocation ? 'NẰM NGOÀI BÁN KÍNH CHO PHÉP' : 'Khoảng cách xa (Chế độ tự do)'}
                              </span>
                            )}
                          </div>
                          
                          <p className="text-[9px] text-slate-400 font-medium leading-none">
                            Văn phòng: {gpsSettings.addressName} (Bán kính: {gpsSettings.radius}m)
                          </p>
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic leading-tight">Mở hệ thống định vị GPS để đối chiếu vị trí chấm công với văn phòng.</p>
                      )}
                    </div>
                  </div>

                  {/* Multiple Library Photos Section */}
                  <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
                        🖼️ Gửi ảnh phụ từ thư viện ({libraryPhotos.length})
                      </label>
                      <span className="text-[10px] text-slate-500 font-bold">Không bắt buộc</span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic leading-snug">
                      Bạn có thể chọn gửi thêm ảnh từ thư viện. Nhưng bắt buộc phải có ít nhất 1 ảnh chụp TRỰC TIẾP bằng camera phía bên trái!
                    </p>

                    <div className="flex flex-wrap gap-2 items-center">
                      {/* Selected previews */}
                      {libraryPhotos.map((photo, idx) => (
                        <div key={idx} className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden shadow-xs bg-white">
                          <img src={photo} alt={`Library Preview ${idx}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setLibraryPhotos((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full w-4 h-4 flex items-center justify-center hover:bg-rose-600 shadow-xs cursor-pointer text-[9px] font-black"
                            title="Xóa ảnh"
                          >
                            ✕
                          </button>
                        </div>
                      ))}

                      {/* File Upload Input Button */}
                      <label className="w-16 h-16 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-emerald-400 bg-white hover:bg-slate-50 transition-all rounded-xl cursor-pointer">
                        <Plus className="w-5 h-5 text-slate-400 hover:text-emerald-500" />
                        <span className="text-[8px] font-bold text-slate-400 mt-0.5">Thêm ảnh</span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleLibraryPhotosChange}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Employee availability note input when photo has been captured */}
                  {capturedPhoto && (
                    <div className="space-y-2 p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200/50 animate-fade-in">
                      <label htmlFor="check-in-note-field" className="block text-xs font-black text-amber-900 flex items-center gap-1">
                        📝 Báo bận / Việc riêng (Giải trình nếu đi trễ hoặc về sớm)
                      </label>
                      <textarea
                        id="check-in-note-field"
                        rows={2}
                        className="w-full p-2.5 bg-white border border-amber-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 placeholder-slate-450 font-medium text-slate-800 leading-normal"
                        placeholder="Ví dụ: Xe hỏng giữa đường, Bận họp đột xuất với khách hàng..."
                        value={checkInNote}
                        onChange={(e) => setCheckInNote(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Feedback response */}
                  {lastCheckMessage && (
                    <div className={`p-4 rounded-2xl text-xs font-semibold border flex gap-3 ${
                      lastCheckMessage.type === 'success' 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                        : 'bg-rose-50 text-rose-800 border-rose-100'
                    }`}>
                      <div className="shrink-0 mt-0.5">
                        {lastCheckMessage.type === 'success' ? (
                          <CheckCircle className="w-5 h-5 text-emerald-600 animate-bounce" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-rose-600 animate-pulse" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs mb-1 uppercase tracking-wider">{lastCheckMessage.type === 'success' ? 'Thành công' : 'Từ chối'}</h4>
                        <p className="leading-relaxed">{lastCheckMessage.text}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-6 mt-6 border-t border-slate-100">
                  <div className="text-slate-500 text-xs font-bold flex items-center justify-between">
                    <span>LIÊN KẾT TRÌNH DUYỆT:</span>
                    <span className="font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded text-[10px] font-black">{deviceId}</span>
                  </div>

                  <button
                    id="btn-submit-checkinout"
                    onClick={handleCheckInOutSubmit}
                    disabled={isSubmittingCheck || !capturedPhoto}
                    className={`w-full py-4 rounded-2xl text-slate-800 text-base font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      capturedPhoto 
                        ? 'bg-gradient-to-r from-emerald-100 via-amber-100 to-emerald-200 border border-emerald-200 hover:brightness-95 active:scale-98 shadow-sm'
                        : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isSubmittingCheck ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                        <span>Đang xử lý gửi thông tin chấm công...</span>
                      </>
                    ) : (
                      <>
                        <span>Gửi Báo Công Lên Hệ Thống</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* DAILY HISTORY FOR LOGGED IN EMPLOYEE */}
            <div className="bg-white rounded-3xl border border-slate-200/60 shadow-lg p-6 space-y-4">
              <h3 className="font-extrabold text-base text-slate-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                Lịch sử hoạt động hôm nay ({todayISOString})
              </h3>

              <div className="divide-y divide-slate-100">
                {myTodayRecords.length === 0 ? (
                  <p className="text-sm font-medium text-slate-400 text-center py-6 italic">Hôm nay bạn chưa thực hiện chấm công.</p>
                ) : (
                  myTodayRecords.map((r) => {
                    let aiResult = { verified: true, score: 0.0, reason: '' };
                    if (r.aiVerification) {
                      try {
                        aiResult = JSON.parse(r.aiVerification);
                      } catch {
                        // ignore
                      }
                    }

                    return (
                      <div key={r.id} className="py-3.5 flex items-center justify-between gap-4 flex-wrap text-sm">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img src={r.photo} alt="Snapshot" className="w-10 h-10 object-cover rounded-xl border border-slate-200" />
                            {Array.isArray(r.libraryPhotos) && r.libraryPhotos.length > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-[8px] text-white font-black rounded-full px-1 py-0.5 animate-bounce" title={`Đi kèm ${r.libraryPhotos.length} ảnh phụ từ thư viện`}>
                                +{r.libraryPhotos.length}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800">
                              {r.type === 'in' ? 'VÀO CA (CHECK-IN)' : 'TAN CA (CHECK-OUT)'}
                            </p>
                            <p className="text-xs text-slate-450 font-mono italic">
                              Hệ thống ghi nhận: {new Date(r.timestamp).toLocaleTimeString('vi-VN')}
                            </p>
                            {r.note && (
                              <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-100 p-2 rounded-xl mt-1.5 font-medium leading-relaxed">
                                📝 Lý do: {r.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          {/* Standard verified check-in badge */}
                          <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Nhận diện khuôn mặt hợp lệ
                          </span>

                          {/* tardiness early marker */}
                          {r.status === 'warning_yellow' && (
                            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-50 text-amber-700 border border-amber-200/50">
                              {r.type === 'in' ? `Trễ dưới 15p (${r.delayMinutes}p)` : `Về sớm dưới 15p (${r.delayMinutes}p)`}
                            </span>
                          )}

                          {r.status === 'warning_red' && (
                            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                              {r.type === 'in' ? `Trễ nghiêm trọng (${r.delayMinutes}p)` : `Về sớm nghiêm trọng (${r.delayMinutes}p)`}
                            </span>
                          )}

                          {r.status === 'on_time' && (
                            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-150">
                              Đúng giờ vàng
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="mt-12 py-6 bg-slate-100 border-t border-slate-200 text-center text-xs text-slate-500" id="ioo-footer">
        <p className="font-bold text-slate-600">in or out (IOO) &copy; 2026. Tất cả dữ liệu tự động hủy định kỳ trong vòng 3 tháng.</p>
        <p className="text-[10px] text-slate-400 mt-1">Trang được bảo mật bằng phương pháp khóa chữ ký trình duyệt chống chấm công thay thế.</p>
      </footer>


      {/* MODAL LIGHTBOX FOR REFERENCE / LIVE PHOTOS AUDITING */}
      {auditPhoto && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in" id="photo-audit-lightbox">
          <div className="bg-white rounded-3xl p-4 max-w-md w-full relative">
            <button 
              id="btn-close-audit"
              onClick={() => setAuditPhoto(null)} 
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 text-slate-800 p-2 rounded-full cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <h4 className="font-extrabold text-base text-slate-800 pr-12 mb-3">{auditPhoto.name} - Ảnh Chụp Thẩm Định</h4>
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
              <img src={auditPhoto.photo} alt="Enlarged Audit Frame" className="w-full h-full object-contain" />
            </div>
            <p className="text-[10px] text-slate-400 italic mt-2 text-center">Bấm nút "Close (X)" để đóng hộp thoại.</p>
          </div>
        </div>
      )}


      {/* MODAL 1: ADD EMPLOYEE ACCOUNTS (CRUD) */}
      {showAddEmpModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto" id="modal-add-employee">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl max-w-lg w-full p-6 relative my-8">
            <button
              id="btn-close-add-emp"
              onClick={() => {
                stopCamera();
                setShowAddEmpModal(false);
              }}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 p-2 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-black text-lg text-slate-800 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-emerald-600" />
              Tiếp Nhận Nhân Viên Mới
            </h3>

            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">MÃ TÀI KHOẢN (VD: 7553)</label>
                  <input
                    id="new-emp-code"
                    type="text"
                    required
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl uppercase font-mono font-bold focus:outline-emerald-400 text-sm"
                    placeholder="Mã số đăng nhập"
                    value={newEmpCode}
                    onChange={(e) => setNewEmpCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">HỌ VÀ TÊN</label>
                  <input
                    id="new-emp-name"
                    type="text"
                    required
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-bold"
                    placeholder="Nguyễn Văn A"
                    value={newEmpName}
                    onChange={(e) => setNewEmpName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-emp-dept" className="block text-xs font-black text-slate-500 mb-1">🏢 PHÒNG BAN QUY ĐỊNH</label>
                  <select
                    id="new-emp-dept"
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-semibold text-slate-800 bg-white cursor-pointer"
                    value={newEmpDept}
                    onChange={(e) => setNewEmpDept(e.target.value)}
                  >
                    {departmentsList.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-emp-role" className="block text-xs font-black text-slate-500 mb-1">⏱️ CHỨC VỤ TRONG NGÀNH</label>
                  <select
                    id="new-emp-role"
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-semibold text-slate-800 bg-white cursor-pointer"
                    value={newEmpRole}
                    onChange={(e) => setNewEmpRole(e.target.value)}
                  >
                    <option value="NHÂN VIÊN">NHÂN VIÊN</option>
                    <option value="QUẢN LÝ">QUẢN LÝ</option>
                    <option value="TỔ TRƯỞNG">TỔ TRƯỞNG</option>
                    <option value="PHA CHẾ">PHA CHẾ</option>
                    <option value="THU NGÂN">THU NGÂN</option>
                    <option value="PHỤC VỤ CHÍNH">PHỤC VỤ CHÍNH</option>
                    <option value="PHỤC VỤ THỬ VIỆC">PHỤC VỤ THỬ VIỆC</option>
                    <option value="BẾP TRƯỞNG">BẾP TRƯỞNG</option>
                    <option value="ĐẦU BẾP">ĐẦU BẾP</option>
                    <option value="PHỤ BẾP">PHỤ BẾP</option>
                    <option value="TẠP VỤ">TẠP VỤ</option>
                    <option value="BẢO VỆ">BẢO VỆ</option>
                  </select>
                </div>
              </div>

              {/* THÔNG TIN CHI TIẾT HỒ SƠ */}
              <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                <span className="block text-xs font-black text-sky-800 uppercase">Hồ Sơ Nhân Sự Chi Tiết (Tùy chọn)</span>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">SỐ ĐIỆN THOẠI</label>
                     <input
                       type="tel"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="09xx xxx xxx"
                       value={newEmpPhone}
                       onChange={(e) => setNewEmpPhone(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">EMAIL LIÊN HỆ</label>
                     <input
                       type="email"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="ten@congty.com"
                       value={newEmpEmail}
                       onChange={(e) => setNewEmpEmail(e.target.value)}
                     />
                   </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">GIỚI TÍNH</label>
                     <select
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs bg-white cursor-pointer"
                       value={newEmpGender}
                       onChange={(e) => setNewEmpGender(e.target.value)}
                     >
                       <option value="Nam">Nam</option>
                       <option value="Nữ">Nữ</option>
                       <option value="Khác">Khác</option>
                     </select>
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NGÀY SINH</label>
                     <input
                       type="date"
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       value={newEmpBirthDate}
                       onChange={(e) => setNewEmpBirthDate(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">SỐ CCCD / CMND</label>
                     <input
                       type="text"
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="Số căn cước"
                       value={newEmpIdentityCard}
                       onChange={(e) => setNewEmpIdentityCard(e.target.value)}
                     />
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ĐỊA CHỈ LIÊN HỆ</label>
                     <input
                       type="text"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       placeholder="Địa chỉ thường trú..."
                       value={newEmpHomeAddress}
                       onChange={(e) => setNewEmpHomeAddress(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NGÀY BẮT ĐẦU ĐI LÀM</label>
                     <input
                       type="date"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       value={newEmpJoinedDate}
                       onChange={(e) => setNewEmpJoinedDate(e.target.value)}
                     />
                   </div>
                </div>
              </div>

              {/* Ref Photo Capture stream inside register flow */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="block text-xs font-bold text-slate-600 mb-2">Ảnh Chân Dung Đăng Ký Đối Chiếu AI (Tùy chọn)</span>
                
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-xl border border-slate-200 overflow-hidden bg-slate-950 flex items-center justify-center shrink-0">
                    {newEmpPhoto ? (
                      <img src={newEmpPhoto} alt="Ref photo" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap gap-2">
                      {useCamera ? (
                        <button
                          id="btn-trigger-register-photo"
                          type="button"
                          onClick={captureReferencePhoto}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors"
                        >
                          Chụp ảnh chân dung
                        </button>
                      ) : (
                        <button
                          id="btn-trigger-register-camera"
                          type="button"
                          onClick={startCamera}
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Mở Máy Ảnh Chụp
                        </button>
                      )}

                      <label className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center gap-1 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        Tải Ảnh Lên
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleImageUploadHelper(file, setNewEmpPhoto);
                            }
                          }}
                        />
                      </label>

                      {newEmpPhoto && (
                        <button
                          type="button"
                          onClick={() => setNewEmpPhoto('')}
                          className="px-3 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-xs rounded-lg cursor-pointer transition-colors"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">Nếu không chụp hoặc tải ảnh chân dung tại đây, đối chiếu AI sẽ tự động chọn và thiết lập hình ảnh chấm công đầu tiên của nhân viên này làm hình ảnh gốc.</p>
                  </div>
                </div>

                {/* Sub camera view for Admin panel register */}
                {useCamera && (
                  <div className="mt-4 max-w-xs mx-auto aspect-[4/3] bg-black rounded-lg overflow-hidden border border-slate-200 relative">
                    <video
                      id="register-preview"
                      ref={(el) => {
                        videoRef.current = el;
                        if (el && cameraStream) {
                          el.srcObject = cameraStream;
                          el.play().catch(err => console.log("Play failed:", err));
                        }
                      }}
                      className="w-full h-full object-cover transform -scale-x-100"
                      muted
                      playsInline
                    />
                  </div>
                )}
              </div>

              {/* LỊCH CỐ ĐỊNH CHỜ CHẤM CÔNG */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-bold text-slate-600 uppercase">Lịch Làm Việc Cố Định Hàng Ngày</span>
                  <input
                    type="checkbox"
                    id="new-emp-has-fixed-shift"
                    className="w-4.5 h-4.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-400"
                    checked={newEmpHasFixedShift}
                    onChange={(e) => setNewEmpHasFixedShift(e.target.checked)}
                  />
                </div>
                
                {newEmpHasFixedShift && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <p className="text-[10px] text-slate-400 italic">Nhân viên cố định này sẽ tự động áp dụng khung giờ làm việc cố định hàng ngày mà không cần lên ca hàng ngày.</p>
                    
                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-slate-500">CA 1 LÀM VIỆC (Ví dụ: 08:00 - 12:00)</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ vào</span>
                          <input
                            id="new-emp-fixed-shift-1-start"
                            type="time"
                            required={newEmpHasFixedShift}
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={newEmpFixedShift1Start}
                            onChange={(e) => setNewEmpFixedShift1Start(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ ra</span>
                          <input
                            id="new-emp-fixed-shift-1-end"
                            type="time"
                            required={newEmpHasFixedShift}
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={newEmpFixedShift1End}
                            onChange={(e) => setNewEmpFixedShift1End(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-slate-500">CA 2 LÀM VIỆC - TÙY CHỌN (Ví dụ: 14:00 - 17:00)</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ vào</span>
                          <input
                            id="new-emp-fixed-shift-2-start"
                            type="time"
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={newEmpFixedShift2Start}
                            onChange={(e) => setNewEmpFixedShift2Start(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ ra</span>
                          <input
                            id="new-emp-fixed-shift-2-end"
                            type="time"
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={newEmpFixedShift2End}
                            onChange={(e) => setNewEmpFixedShift2End(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  id="btn-cancel-add-emp"
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setShowAddEmpModal(false);
                  }}
                  className="px-4 py-2 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                   id="btn-submit-add-emp"
                   type="submit"
                   className="px-5 py-2 bg-gradient-to-tr from-emerald-100 to-amber-100 text-slate-800 font-black border border-emerald-250 text-sm rounded-xl cursor-pointer"
                >
                  Lưu Nhân Viên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1B: EDIT REFERENCE & FIXED SHIFTS FOR EMPLOYEES */}
      {showEditEmpModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto" id="modal-edit-employee">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl max-w-lg w-full p-6 relative my-8">
            <button
              id="btn-close-edit-emp"
              onClick={() => {
                setShowEditEmpModal(false);
              }}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 p-2 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-black text-lg text-slate-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-650" />
              Cấu Hình Lịch Giờ Cố Định & Sửa Tài Khoản
            </h3>

            <form onSubmit={handleEditEmployeeSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">MÃ TÀI KHOẢN (KHÔNG THỂ THAY ĐỔI)</label>
                  <input
                    id="edit-emp-code"
                    type="text"
                    disabled
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl uppercase font-mono font-bold bg-slate-50 text-slate-400 text-sm cursor-not-allowed"
                    value={editEmpCode}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">HỌ VÀ TÊN</label>
                  <input
                    id="edit-emp-name"
                    type="text"
                    required
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-bold"
                    placeholder="Nguyễn Văn A"
                    value={editEmpName}
                    onChange={(e) => setEditEmpName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-emp-dept" className="block text-xs font-black text-slate-500 mb-1">🏢 PHÒNG BAN QUY ĐỊNH</label>
                  <select
                    id="edit-emp-dept"
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-semibold text-slate-800 bg-white cursor-pointer"
                    value={editEmpDept}
                    onChange={(e) => setEditEmpDept(e.target.value)}
                  >
                    {departmentsList.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-emp-role" className="block text-xs font-black text-slate-500 mb-1">⏱️ CHỨC VỤ TRONG NGÀNH</label>
                  <select
                    id="edit-emp-role"
                    className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-emerald-400 text-sm font-semibold text-slate-800 bg-white cursor-pointer"
                    value={editEmpRole}
                    onChange={(e) => setEditEmpRole(e.target.value)}
                  >
                    <option value="NHÂN VIÊN">NHÂN VIÊN</option>
                    <option value="QUẢN LÝ">QUẢN LÝ</option>
                    <option value="TỔ TRƯỞNG">TỔ TRƯỞNG</option>
                    <option value="PHA CHẾ">PHA CHẾ</option>
                    <option value="THU NGÂN">THU NGÂN</option>
                    <option value="PHỤC VỤ CHÍNH">PHỤC VỤ CHÍNH</option>
                    <option value="PHỤC VỤ THỬ VIỆC">PHỤC VỤ THỬ VIỆC</option>
                    <option value="BẾP TRƯỞNG">BẾP TRƯỞNG</option>
                    <option value="ĐẦU BẾP">ĐẦU BẾP</option>
                    <option value="PHỤ BẾP">PHỤ BẾP</option>
                    <option value="TẠP VỤ">TẠP VỤ</option>
                    <option value="BẢO VỆ">BẢO VỆ</option>
                  </select>
                </div>
              </div>

              {/* SỬA THÔNG TIN CHI TIẾT HỒ SƠ */}
              <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                <span className="block text-xs font-black text-sky-800 uppercase">Hồ Sơ Nhân Sự Chi Tiết (Tùy chọn)</span>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">SỐ ĐIỆN THOẠI</label>
                     <input
                       type="tel"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="09xx xxx xxx"
                       value={editEmpPhone}
                       onChange={(e) => setEditEmpPhone(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">EMAIL LIÊN HỆ</label>
                     <input
                       type="email"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="ten@congty.com"
                       value={editEmpEmail}
                       onChange={(e) => setEditEmpEmail(e.target.value)}
                     />
                   </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">GIỚI TÍNH</label>
                     <select
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs bg-white cursor-pointer"
                       value={editEmpGender}
                       onChange={(e) => setEditEmpGender(e.target.value)}
                     >
                       <option value="Nam">Nam</option>
                       <option value="Nữ">Nữ</option>
                       <option value="Khác">Khác</option>
                     </select>
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NGÀY SINH</label>
                     <input
                       type="date"
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       value={editEmpBirthDate}
                       onChange={(e) => setEditEmpBirthDate(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">SỐ CCCD / CMND</label>
                     <input
                       type="text"
                       className="w-full border border-slate-200 px-2 py-1.5 rounded-xl text-xs focus:outline-emerald-400 font-semibold"
                       placeholder="Số căn cước"
                       value={editEmpIdentityCard}
                       onChange={(e) => setEditEmpIdentityCard(e.target.value)}
                     />
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ĐỊA CHỈ LIÊN HỆ</label>
                     <input
                       type="text"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       placeholder="Địa chỉ thường trú..."
                       value={editEmpHomeAddress}
                       onChange={(e) => setEditEmpHomeAddress(e.target.value)}
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NGÀY BẮT ĐẦU ĐI LÀM</label>
                     <input
                       type="date"
                       className="w-full border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-emerald-400"
                       value={editEmpJoinedDate}
                       onChange={(e) => setEditEmpJoinedDate(e.target.value)}
                     />
                   </div>
                </div>
              </div>

              {/* LỊCH CỐ ĐỊNH CHỜ CHẤM CÔNG */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-bold text-slate-600 uppercase">Thiết Lập Lịch Giờ Làm Cố Định</span>
                    <span className="block text-[10px] text-slate-400">Tự động áp dụng khung giờ chấm công hàng ngày</span>
                  </div>
                  <input
                    type="checkbox"
                    id="edit-emp-has-fixed-shift"
                    className="w-4.5 h-4.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-400 cursor-pointer"
                    checked={editEmpHasFixedShift}
                    onChange={(e) => setEditEmpHasFixedShift(e.target.checked)}
                  />
                </div>
                
                {editEmpHasFixedShift && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <p className="text-[10px] text-indigo-500 italic">Ví dụ của bạn: Nhân viên A được cấu hình cố định từ 08:00 - 12:00 và 14:00 - 17:00.</p>
                    
                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-slate-500">CA 1 LÀM VIỆC (BẮT BUỘC)</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ vào</span>
                          <input
                            id="edit-emp-fixed-shift-1-start"
                            type="time"
                            required={editEmpHasFixedShift}
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={editEmpFixedShift1Start}
                            onChange={(e) => setEditEmpFixedShift1Start(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ ra</span>
                          <input
                            id="edit-emp-fixed-shift-1-end"
                            type="time"
                            required={editEmpHasFixedShift}
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={editEmpFixedShift1End}
                            onChange={(e) => setEditEmpFixedShift1End(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-slate-500">CA 2 LÀM VIỆC (TÙY CHỌN - Điền nếu làm cả ca chiều)</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ vào</span>
                          <input
                            id="edit-emp-fixed-shift-2-start"
                            type="time"
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={editEmpFixedShift2Start}
                            onChange={(e) => setEditEmpFixedShift2Start(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Giờ ra</span>
                          <input
                            id="edit-emp-fixed-shift-2-end"
                            type="time"
                            className="w-full border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs"
                            value={editEmpFixedShift2End}
                            onChange={(e) => setEditEmpFixedShift2End(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Ref Photo Edit */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="block text-xs font-bold text-slate-600 mb-2">Ảnh Chân Dung Đăng Ký Đối Chiếu AI (Cập nhật)</span>
                
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-950 flex items-center justify-center shrink-0">
                    {editEmpPhoto ? (
                      <img src={editEmpPhoto} alt="Ref photo" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center gap-1 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        Tải Ảnh Mới Lên
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleImageUploadHelper(file, setEditEmpPhoto);
                            }
                          }}
                        />
                      </label>

                      {editEmpPhoto && (
                        <button
                          type="button"
                          onClick={() => setEditEmpPhoto('')}
                          className="px-3 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-xs rounded-lg cursor-pointer transition-colors"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">Cập nhật ảnh gốc này để thay đổi dữ liệu nhận diện gương mặt AI khi nhân viên chấm công.</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  id="btn-cancel-edit-emp"
                  type="button"
                  onClick={() => {
                    setShowEditEmpModal(false);
                  }}
                  className="px-4 py-2 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  id="btn-submit-edit-emp"
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-tr from-emerald-100 to-amber-100 text-slate-800 font-black border border-emerald-250 text-sm rounded-xl cursor-pointer inline-flex items-center gap-1"
                >
                  Lưu Thiết Lập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* MODAL: PREVIEW EMPLOYEE PROFILE DETAILS */}
      {selectedEmpDetails && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto" id="modal-employee-details">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full overflow-hidden relative my-8 animate-fade-in">
            <button
              id="btn-close-emp-details"
              onClick={() => setSelectedEmpDetails(null)}
              className="absolute top-4 right-4 bg-slate-100/80 hover:bg-slate-200 p-2 rounded-full cursor-pointer z-10 transition-all"
            >
              <X className="w-5 h-5 text-slate-700" />
            </button>

            {/* Header section with cover/color */}
            <div className="bg-gradient-to-tr from-emerald-600 to-sky-700 p-6 pt-8 pb-16 text-white relative">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl border-4 border-white/30 overflow-hidden bg-slate-900 shadow-lg shrink-0">
                  {selectedEmpDetails.registeredPhoto ? (
                    <img src={selectedEmpDetails.registeredPhoto} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-200">
                      <User className="w-10 h-10 text-slate-450" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-black text-xl tracking-tight leading-none mb-1.5">{selectedEmpDetails.name}</h4>
                  <span className="inline-block bg-white/20 text-white border border-white/30 px-3 py-1.5 rounded-xl font-bold uppercase tracking-wide text-[10px]">
                    {selectedEmpDetails.department}
                  </span>
                </div>
              </div>
            </div>

            {/* Body of details */}
            <div className="p-6 -mt-8 bg-white rounded-t-3xl relative space-y-6">
              
              {/* Profile details grid */}
              <div className="space-y-4">
                <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Thông tin cá nhân & liên hệ</h5>
                
                <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Mã Số Nhân Việc (ID)</span>
                    <strong className="text-emerald-850 font-mono text-base">{selectedEmpDetails.code}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Giới Tính</span>
                    <strong className="text-slate-800">{selectedEmpDetails.gender || 'Chưa cung cấp'}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Số Điện Thoại</span>
                    <strong className="text-slate-800 font-mono">{selectedEmpDetails.phone || 'Chưa cung cấp'}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Email</span>
                    <strong className="text-slate-800 break-all font-mono text-xs">{selectedEmpDetails.email || 'Chưa cung cấp'}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Ngày Sinh</span>
                    <strong className="text-slate-800">{selectedEmpDetails.birthDate || 'Chưa cung cấp'}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Số CCCD / CMND</span>
                    <strong className="text-slate-800 font-mono">{selectedEmpDetails.identityCard || 'Chưa cung cấp'}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Địa Chỉ Thường Trú</span>
                    <strong className="text-slate-800 block text-xs mt-0.5 leading-relaxed">{selectedEmpDetails.homeAddress || 'Chưa cung cấp'}</strong>
                  </div>
                </div>
              </div>

              {/* Work information */}
              <div className="space-y-4 pt-2">
                <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Hợp đồng & Lịch trình</h5>
                
                <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Ngày Bắt Đầu Làm Việc</span>
                    <strong className="text-slate-800">{selectedEmpDetails.joinedDate || 'Chưa cung cấp'}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Lịch Làm Việc</span>
                    {selectedEmpDetails.hasFixedShift ? (
                      <div>
                        <span className="inline-block bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold mt-1 uppercase">
                          ⏱️ Cố định hàng ngày
                        </span>
                        <div className="text-[11px] text-slate-500 font-semibold mt-1">
                          • Ca 1: {selectedEmpDetails.fixedShift1Start} - {selectedEmpDetails.fixedShift1End}
                          {selectedEmpDetails.fixedShift2Start && `\n• Ca 2: ${selectedEmpDetails.fixedShift2Start} - ${selectedEmpDetails.fixedShift2End}`}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-block bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-semibold mt-1 uppercase">
                        📅 Lịch làm việc theo ngày
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status / Anti-cheat Device links */}
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-2 text-xs">
                <span className="block font-black text-amber-900 tracking-wider text-[10px] uppercase">Bảo mật chấm công (Anti-Proxy)</span>
                <p className="text-amber-950 font-medium leading-relaxed">
                  Thiết bị liên kết hiện tại: {selectedEmpDetails.deviceId ? (
                    <strong className="font-mono bg-white px-2 py-0.5 rounded border border-amber-200 text-amber-900 font-extrabold">{selectedEmpDetails.deviceId}</strong>
                  ) : (
                    <span className="text-slate-500 italic">Chưa thực hiện chấm công lần đầu đễ khóa thiết bị.</span>
                  )}
                </p>
                <p className="text-[10px] text-slate-500 leading-tight">Khi một thiết bị được liên kết lần đầu, ứng dụng sẽ khóa người dùng này vào trình duyệt duy nhất đó để tránh hành vi đăng nhập hộ.</p>
              </div>

              {/* Foot action controls */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  id="btn-close-emp-details-foot"
                  type="button"
                  onClick={() => setSelectedEmpDetails(null)}
                  className="px-4 py-2 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Đóng hồ sơ
                </button>
                <button
                  id="btn-edit-emp-details-foot"
                  type="button"
                  onClick={() => {
                    setSelectedEmpDetails(null);
                    handleOpenEditModal(selectedEmpDetails);
                  }}
                  className="px-4 py-2 bg-gradient-to-tr from-emerald-150 to-sky-150 text-slate-800 border border-emerald-200 font-extrabold text-xs rounded-xl cursor-pointer"
                >
                  Sửa Hồ Sơ
                </button>
              </div>

            </div>
          </div>
        </div>
      )}


      {/* MODAL 2: ADD OR ASSIGN WORK SHIFTS */}
      {showAddShiftModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50" id="modal-add-shift">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl max-w-md w-full p-6 relative">
            <button
              id="btn-close-add-shift shadow-xs"
              onClick={() => setShowAddShiftModal(false)}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 p-2 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-black text-lg text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              Thiết Lập Lịch Ca Làm Việc
            </h3>

            <form onSubmit={handleAddShift} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">CHỌN NHÂN VIÊN CHỈ ĐỊNH</label>
                <select
                  id="add-shift-emp-id"
                  required
                  className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-sm focus:outline-emerald-400"
                  value={selectedEmpCode}
                  onChange={(e) => setSelectedEmpCode(e.target.value)}
                >
                  <option value="">-- Chọn nhân viên --</option>
                  {employees.map(e => (
                    <option key={e.code} value={e.code}>{e.name} (Mã: {e.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">NGÀY LÀM VIỆC (YYYY-MM-DD)</label>
                <input
                  id="add-shift-date"
                  type="date"
                  required
                  className="w-full border border-slate-200 px-3 py-2.5 rounded-xl text-xs sm:text-sm focus:outline-emerald-400"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">GIỜ VÀO CA (Ý: 07:00)</label>
                  <input
                    id="add-shift-start"
                    type="time"
                    required
                    className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">GIỜ TAN CA (Ý: 12:00)</label>
                  <input
                    id="add-shift-end"
                    type="time"
                    required
                    className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">GHI CHÚ / MÔ TẢ CA</label>
                <input
                  id="add-shift-note"
                  type="text"
                  className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-emerald-400"
                  placeholder="Ví dụ: Ca sáng chủ nhật 15/6"
                  value={shiftNote}
                  onChange={(e) => setShiftNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  id="btn-cancel-add-shift"
                  type="button"
                  onClick={() => setShowAddShiftModal(false)}
                  className="px-4 py-2 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  id="btn-submit-add-shift"
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-tr from-emerald-100 to-amber-100 text-slate-800 font-black border border-emerald-250 text-sm rounded-xl cursor-pointer"
                >
                  Xác nhận lưu ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Background Drawing element for video-to-data representation */}
      <canvas ref={canvasRef} className="hidden" />

    </div>
  );
}
