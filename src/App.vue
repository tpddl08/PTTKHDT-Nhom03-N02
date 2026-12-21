<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';

const user = ref<any>(null);
const page = ref('');
const error = ref('');
const notice = ref('');
const busy = ref(false);
const token = ref(localStorage.getItem('exam-user') || '');
const loginForm = reactive({ maNguoiDung: '', matKhau: '' });

const calls = ref<any[]>([]);
const subjects = ref<any[]>([]);
const structures = ref<any[]>([]);
const questions = ref<any[]>([]);
const users = ref<any[]>([]);
const results = ref<any[]>([]);
const reportRows = ref<any[]>([]);
const reportStats = ref<any>({});

const attempt = ref<any>(null);
const activeQuestion = ref(0);
const timer = ref('--:--');
const lastSavedAt = ref('');
const selectedCallId = ref('');
const review = ref<any>(null);

const selectedStructureId = ref('');
const selectedSubjectFilter = ref('TOAN');
const showNewStructure = ref(false);
const showQuestionForm = ref(false);
const structureForm = reactive<any>({
  maCauTruc: '',
  maMon: 'TOAN',
  tongSoCau: 10,
  thoiGianLamBai: 30,
  phanBo: [{ chuong: 'Chương 1', mucDo: 'Nhận biết', soCau: 10 }],
});

const examForm = reactive<any>({
  tenKyThi: '',
  maCauTruc: '',
  thangDiem: 10,
  thoiGianMo: '',
  thoiGianKetThuc: '',
  soLuotLamToiDa: 1,
});

const questionForm = reactive<any>({
  noiDung: '',
  maMon: 'TOAN',
  chuong: 'Chương 1',
  mucDo: 'Nhận biết',
  phuongAn: ['', '', '', ''],
  dapAnDung: 0,
});

const selectedCall = ref('');
const reportSubject = ref('');
const reportFrom = ref('');
const reportTo = ref('');

const userQuery = ref('');
const editingUser = ref(false);
const userForm = reactive<any>({
  maNguoiDung: '',
  hoTen: '',
  ngaySinh: '2000-01-01',
  loaiNguoiDung: 'HocSinh',
  trangThai: 'Hoạt động',
  lop: '',
  boMon: '',
  matKhau: '',
});

const catalogQuery = ref('');
const editingCall = ref(false);
const callForm = reactive<any>({
  maCaThi: '',
  tenKyThi: '',
  maMon: 'TOAN',
  soLuotLamToiDa: 1,
  trangThai: 'Chờ mở',
  thoiGianMo: '',
  thoiGianKetThuc: '',
});

let timerHandle: ReturnType<typeof setInterval> | undefined;
let pollHandle: ReturnType<typeof setInterval> | undefined;
let submitting = false;

const isAdmin = computed(() => user.value?.loaiNguoiDung === 'QuanTriVien');
const isTeacher = computed(() => user.value?.loaiNguoiDung === 'GiaoVien');
const isStudent = computed(() => user.value?.loaiNguoiDung === 'HocSinh');

const openCalls = computed(() => calls.value.filter(c => c.trangThai === 'Đang mở'));

const navigation = computed(() =>
  isStudent.value
    ? [
        { id: 'exam', label: 'Làm bài thi trực tuyến' },
        { id: 'results', label: 'Xem kết quả thi' },
      ]
    : isTeacher.value
      ? [
          { id: 'structure', label: 'Nhập cấu trúc bài thi' },
          { id: 'create', label: 'Tạo đề thi' },
          { id: 'reports', label: 'Lập báo cáo kết quả thi' },
        ]
      : [
          { id: 'users', label: 'Quản lý người dùng' },
          { id: 'catalog', label: 'Quản lý ca thi' },
        ]
);

const pageTitle = computed(() => navigation.value.find(x => x.id === page.value)?.label || '');

const subjectStructures = computed(() =>
  structures.value.filter(s => !selectedSubjectFilter.value || s.maMon === selectedSubjectFilter.value)
);

const activeStructure = computed(() =>
  subjectStructures.value.find(s => s.maCauTruc === selectedStructureId.value) || subjectStructures.value[0] || null
);

const createStructure = computed(() =>
  structures.value.find(s => s.maCauTruc === examForm.maCauTruc) || structures.value[0] || null
);

const filteredCalls = computed(() => {
  const q = catalogQuery.value.trim().toLowerCase();
  if (!q) return calls.value;
  return calls.value.filter(c => c.maCaThi.toLowerCase().includes(q) || c.tenKyThi.toLowerCase().includes(q));
});

watch(subjectStructures, list => {
  if (list.length && !list.some(s => s.maCauTruc === selectedStructureId.value)) {
    selectedStructureId.value = list[0].maCauTruc;
  }
});

watch(structures, list => {
  if (list.length && !examForm.maCauTruc) {
    examForm.maCauTruc = list[0].maCauTruc;
  }
});

watch(openCalls, list => {
  if (list.length && !list.some(c => c.maCaThi === selectedCallId.value)) {
    selectedCallId.value = list[0].maCaThi;
  }
});

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Yêu cầu không thành công');
  }
  return response;
}

async function get(path: string) {
  return (await request(path)).json();
}

async function post(path: string, body: any) {
  return (await request(path, { method: 'POST', body: JSON.stringify(body) })).json();
}

async function put(path: string, body: any) {
  return (await request(path, { method: 'PUT', body: JSON.stringify(body) })).json();
}

async function del(path: string) {
  return (await request(path, { method: 'DELETE' })).json();
}

function showError(e: any, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  error.value = e?.message || fallback;
}

function formatDateTime(value: string) {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeRange(open: string, close: string) {
  if (!open || !close) return '-';
  const o = new Date(open).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const c = new Date(close).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return `${o} - ${c}`;
}

function roleLabel(role: string) {
  return role === 'HocSinh' ? 'Học sinh' : role === 'GiaoVien' ? 'Giáo viên' : 'Quản trị viên hệ thống';
}

function defaultPage() {
  return isStudent.value ? 'exam' : isTeacher.value ? 'structure' : 'users';
}

function goBack() {
  go(defaultPage());
}

async function login() {
  busy.value = true;
  error.value = '';
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginForm),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Không thể đăng nhập');
    user.value = body;
    token.value = body.maNguoiDung;
    localStorage.setItem('exam-user', token.value);
    page.value = defaultPage();
    await loadAll();
  } catch (e) {
    showError(e, 'Không thể đăng nhập');
  } finally {
    busy.value = false;
  }
}

async function restoreSession() {
  if (!token.value) return;
  try {
    user.value = await get('me');
    page.value = defaultPage();
    await loadAll();
  } catch {
    localStorage.removeItem('exam-user');
    token.value = '';
    user.value = null;
  }
}

async function loadAll() {
  error.value = '';
  const jobs: Promise<any>[] = [
    get('calls').then(x => (calls.value = x)),
    get('subjects').then(x => (subjects.value = x)),
  ];
  if (isStudent.value) {
    jobs.push(get('results').then(x => (results.value = x)));
    try {
      const active = await get('attempts/active');
      if (active) {
        attempt.value = active;
        page.value = 'exam';
        startTimer();
      }
    } catch (e) {
      showError(e);
    }
    clearInterval(pollHandle);
    pollHandle = setInterval(() => get('calls').then(x => (calls.value = x)).catch(() => {}), 20000);
  }
  if (isTeacher.value) {
    jobs.push(
      get('structures').then(x => (structures.value = x)),
      get('questions').then(x => (questions.value = x)),
      loadReport()
    );
  }
  if (isAdmin.value) {
    jobs.push(fetchUsers());
  }
  try {
    await Promise.all(jobs);
  } catch (e) {
    showError(e);
  }
}

function go(id: string) {
  error.value = '';
  notice.value = '';
  review.value = null;
  page.value = id;
  if (id === 'reports') loadReport();
  if (id === 'users') fetchUsers();
  if (id === 'questions') get('questions').then(x => (questions.value = x)).catch(showError);
}

function logout() {
  localStorage.removeItem('exam-user');
  token.value = '';
  user.value = null;
  attempt.value = null;
  review.value = null;
  page.value = '';
  error.value = '';
  clearInterval(timerHandle);
  clearInterval(pollHandle);
}

async function joinSelectedCall() {
  if (!selectedCallId.value) return;
  error.value = '';
  try {
    attempt.value = await post(`calls/${selectedCallId.value}/join`, {});
    activeQuestion.value = 0;
    lastSavedAt.value = '';
    page.value = 'exam';
    startTimer();
  } catch (e) {
    showError(e, 'Không thể vào ca thi');
  }
}

function startTimer() {
  clearInterval(timerHandle);
  const tick = () => {
    if (!attempt.value) return;
    const due = Math.min(
      new Date(attempt.value.thoiGianKetThuc).getTime(),
      new Date(attempt.value.thoiDiemBatDau).getTime() + attempt.value.thoiGianLamBai * 60000
    );
    const left = Math.max(0, due - Date.now());
    timer.value = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
    if (!left) submitExam(true);
  };
  tick();
  timerHandle = setInterval(tick, 1000);
}

async function answer(option: any) {
  const question = attempt.value?.cauHoi[activeQuestion.value];
  if (!question) return;
  question.maPhuongAn = option.maPhuongAn;
  try {
    await post(`attempts/${attempt.value.maBaiLam}/answer`, {
      thuTuCau: question.thuTuCau,
      maPhuongAn: option.maPhuongAn,
    });
    lastSavedAt.value = new Date().toLocaleTimeString('vi-VN', { hour12: false });
  } catch (e) {
    showError(e, 'Không lưu được đáp án');
  }
}

async function submitExam(automatic = false) {
  if (!attempt.value || submitting || (!automatic && !confirm('Nộp bài thi? Sau khi nộp không thể thay đổi đáp án.'))) return;
  submitting = true;
  try {
    const result = await post(`attempts/${attempt.value.maBaiLam}/submit`, {});
    clearInterval(timerHandle);
    attempt.value = null;
    page.value = 'results';
    notice.value = `Đã nộp bài. Điểm của bạn: ${Number(result.diem).toFixed(2)}`;
    results.value = await get('results');
  } catch (e) {
    showError(e, 'Không thể nộp bài');
  } finally {
    submitting = false;
  }
}

async function saveStructure() {
  try {
    await post('structures', structureForm);
    notice.value = 'Đã lưu cấu trúc bài thi';
    showNewStructure.value = false;
    structures.value = await get('structures');
  } catch (e) {
    showError(e, 'Không thể lưu cấu trúc');
  }
}

function addAllocation() {
  structureForm.phanBo.push({ chuong: '', mucDo: 'Nhận biết', soCau: 1 });
}

function removeAllocation(index: number) {
  if (structureForm.phanBo.length > 1) structureForm.phanBo.splice(index, 1);
}

async function createExam() {
  busy.value = true;
  error.value = '';
  try {
    const payload = {
      ...examForm,
      maCauTruc: examForm.maCauTruc || activeStructure.value?.maCauTruc || '',
    };
    const result = await post('exams', payload);
    notice.value = `Đã tạo đề ${result.maDe} và ca thi ${result.maCaThi}`;
    Object.assign(examForm, {
      tenKyThi: '',
      maCauTruc: structures.value[0]?.maCauTruc || '',
      thangDiem: 10,
      thoiGianMo: '',
      thoiGianKetThuc: '',
      soLuotLamToiDa: 1,
    });
    calls.value = await get('calls');
  } catch (e) {
    showError(e, 'Không thể tạo đề thi');
  } finally {
    busy.value = false;
  }
}

async function saveQuestion() {
  try {
    await post('questions', questionForm);
    notice.value = 'Đã thêm câu hỏi vào ngân hàng';
    showQuestionForm.value = false;
    Object.assign(questionForm, {
      noiDung: '',
      maMon: subjects.value[0]?.maMon || 'TOAN',
      chuong: 'Chương 1',
      mucDo: 'Nhận biết',
      phuongAn: ['', '', '', ''],
      dapAnDung: 0,
    });
    questions.value = await get('questions');
  } catch (e) {
    showError(e, 'Không thể lưu câu hỏi');
  }
}

async function fetchUsers() {
  try {
    users.value = await get(`users?q=${encodeURIComponent(userQuery.value)}`);
  } catch (e) {
    showError(e);
  }
}

function selectUser(u: any) {
  editingUser.value = true;
  Object.assign(userForm, { ...u, matKhau: '' });
}

function resetUserForm() {
  editingUser.value = false;
  Object.assign(userForm, {
    maNguoiDung: '',
    hoTen: '',
    ngaySinh: '2000-01-01',
    loaiNguoiDung: 'HocSinh',
    trangThai: 'Hoạt động',
    lop: '',
    boMon: '',
    matKhau: '',
  });
}

async function saveUser(isNew = false) {
  error.value = '';
  try {
    if (isNew) editingUser.value = false;
    await post('users', userForm);
    notice.value = isNew ? 'Đã thêm tài khoản mới' : 'Đã cập nhật tài khoản';
    await fetchUsers();
  } catch (e) {
    showError(e, 'Không thể lưu tài khoản');
  }
}

async function toggleSelectedUser() {
  if (!userForm.maNguoiDung) {
    error.value = 'Vui lòng chọn tài khoản trong danh sách';
    return;
  }
  try {
    const res = await post(`users/${userForm.maNguoiDung}/toggle`, {});
    userForm.trangThai = res.trangThai;
    notice.value = `Đã cập nhật trạng thái: ${res.trangThai}`;
    await fetchUsers();
  } catch (e) {
    showError(e);
  }
}

async function deleteOrLockUser() {
  if (!userForm.maNguoiDung) {
    error.value = 'Vui lòng chọn tài khoản trong danh sách';
    return;
  }
  if (confirm(`Nhấn OK để xóa tài khoản ${userForm.maNguoiDung}, hoặc Hủy để khóa/mở tài khoản.`)) {
    try {
      await del(`users/${encodeURIComponent(userForm.maNguoiDung)}`);
      notice.value = 'Đã xóa tài khoản';
      resetUserForm();
      await fetchUsers();
    } catch (e) {
      showError(e);
    }
  } else {
    await toggleSelectedUser();
  }
}

function selectCall(c: any) {
  editingCall.value = true;
  Object.assign(callForm, {
    maCaThi: c.maCaThi,
    tenKyThi: c.tenKyThi,
    maMon: c.maMon || 'TOAN',
    soLuotLamToiDa: c.soLuotLamToiDa || 1,
    trangThai: c.trangThai || 'Chờ mở',
    thoiGianMo: c.thoiGianMo ? String(c.thoiGianMo).slice(0, 16) : '',
    thoiGianKetThuc: c.thoiGianKetThuc ? String(c.thoiGianKetThuc).slice(0, 16) : '',
  });
}

function resetCallForm() {
  editingCall.value = false;
  Object.assign(callForm, {
    maCaThi: '',
    tenKyThi: '',
    maMon: subjects.value[0]?.maMon || 'TOAN',
    soLuotLamToiDa: 1,
    trangThai: 'Chờ mở',
    thoiGianMo: '',
    thoiGianKetThuc: '',
  });
}

async function addCall() {
  error.value = '';
  try {
    await post('calls', callForm);
    notice.value = 'Đã thêm ca thi mới';
    resetCallForm();
    calls.value = await get('calls');
  } catch (e) {
    showError(e, 'Không thể thêm ca thi');
  }
}

async function updateCall() {
  if (!callForm.maCaThi) {
    error.value = 'Vui lòng chọn ca thi trong danh sách';
    return;
  }
  error.value = '';
  try {
    await put(`calls/${encodeURIComponent(callForm.maCaThi)}`, callForm);
    notice.value = 'Đã cập nhật ca thi';
    calls.value = await get('calls');
  } catch (e) {
    showError(e, 'Không thể cập nhật ca thi');
  }
}

async function removeCall() {
  if (!callForm.maCaThi) {
    error.value = 'Vui lòng chọn ca thi trong danh sách';
    return;
  }
  if (!confirm(`Xóa ca thi ${callForm.maCaThi}?`)) return;
  error.value = '';
  try {
    await del(`calls/${encodeURIComponent(callForm.maCaThi)}`);
    notice.value = 'Đã xóa ca thi';
    resetCallForm();
    calls.value = await get('calls');
  } catch (e) {
    showError(e, 'Không thể xóa ca thi');
  }
}

async function loadReport() {
  try {
    const q = new URLSearchParams({
      call: selectedCall.value,
      from: reportFrom.value,
      to: reportTo.value,
    });
    const data = await get(`reports?${q}`);
    reportRows.value = reportSubject.value
      ? data.rows.filter((r: any) => r.tenMon === reportSubject.value)
      : data.rows;
    reportStats.value = data.stats;
  } catch (e) {
    showError(e);
  }
}

async function exportReport() {
  try {
    const response = await request('reports/export', {
      method: 'POST',
      body: JSON.stringify({
        maCaThi: selectedCall.value,
        tuNgay: reportFrom.value,
        denNgay: reportTo.value,
      }),
    });
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bang-diem.xlsx';
    link.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    showError(e, 'Không thể xuất báo cáo Excel');
  }
}

async function viewReview(row: any) {
  review.value = null;
  try {
    review.value = await get(`results/${encodeURIComponent(row.maBaiLam)}/review`);
  } catch (e) {
    showError(e);
  }
}

onMounted(restoreSession);
onUnmounted(() => {
  clearInterval(timerHandle);
  clearInterval(pollHandle);
});
</script>

<template>
  <!-- Page 1: Đăng nhập hệ thống -->
  <div v-if="!user" class="login-screen">
    <h1 class="login-main-title">HỆ THỐNG THI TRẮC NGHIỆM TRỰC TUYẾN</h1>
    <section class="login-card">
      <h2>ĐĂNG NHẬP HỆ THỐNG</h2>
      <form @submit.prevent="login">
        <div class="login-row">
          <label>Mã người dùng:</label>
          <input v-model="loginForm.maNguoiDung" placeholder="Nhập mã người dùng..." required autocomplete="username">
        </div>
        <div class="login-row">
          <label>Mật khẩu:</label>
          <input v-model="loginForm.matKhau" type="password" placeholder="Nhập mật khẩu..." required autocomplete="current-password">
        </div>
        <p v-if="error" class="login-error">* {{ error }}</p>
        <div class="login-actions">
          <button class="btn btn-blue" :disabled="busy">{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
        </div>
      </form>
      <div class="demo-hint">
        <b>Tài khoản demo (mật khẩu: 123456):</b> Quản trị: <code>admin</code> | Giáo viên: <code>gv001</code> | Học sinh: <code>hs001</code>, <code>hs002</code>, <code>hs003</code>
      </div>
    </section>
  </div>

  <!-- Logged-in Shell -->
  <div v-else class="app-shell">
    <header class="topbar">
      <div class="topbar-title">HỆ THỐNG THI TRẮC NGHIỆM TRỰC TUYẾN</div>
      <div class="topbar-user">
        <span>{{ roleLabel(user.loaiNguoiDung) }}: {{ user.hoTen }}</span>
        <span>|</span>
        <button class="logout-link" @click="logout">Đăng xuất</button>
      </div>
    </header>

    <div class="subbar">
      <div class="breadcrumb">Trang chủ &gt; {{ pageTitle }}</div>
      <nav class="nav-tabs">
        <button
          v-for="item in navigation"
          :key="item.id"
          class="nav-tab"
          :class="{ active: page === item.id }"
          @click="go(item.id)"
        >
          {{ item.label }}
        </button>
      </nav>
    </div>

    <main class="page-body">
      <div v-if="error" class="flash error">
        <span>* {{ error }}</span>
        <button @click="error = ''">×</button>
      </div>
      <div v-if="notice" class="flash success">
        <span>{{ notice }}</span>
        <button @click="notice = ''">×</button>
      </div>

      <!-- Page 2: Làm bài thi trực tuyến (Học sinh) -->
      <template v-if="page === 'exam'">
        <div class="toolbar-row">
          <div class="inline-group">
            <label>Ca thi đang mở:</label>
            <select v-model="selectedCallId" class="w-lg" :disabled="!!attempt">
              <option v-if="!openCalls.length" value="">Không có ca thi đang mở</option>
              <option v-for="c in openCalls" :key="c.maCaThi" :value="c.maCaThi">
                {{ c.maCaThi }} - {{ c.tenKyThi }} ({{ formatTimeRange(c.thoiGianMo, c.thoiGianKetThuc) }})
              </option>
            </select>
            <button v-if="!attempt" class="btn btn-blue" :disabled="!selectedCallId" @click="joinSelectedCall">Vào thi</button>
          </div>
          <div v-if="attempt" class="timer-banner">Thời gian còn lại: {{ timer }}</div>
        </div>

        <div v-if="attempt" class="exam-split">
          <section class="box question-box">
            <div class="box-title">Nội dung câu hỏi</div>
            <div><b>Câu {{ activeQuestion + 1 }} / {{ attempt.cauHoi.length }}:</b></div>
            <div class="question-text">{{ attempt.cauHoi[activeQuestion]?.noiDung }}</div>

            <div class="option-list">
              <label
                v-for="(opt, i) in attempt.cauHoi[activeQuestion]?.phuongAn"
                :key="opt.maPhuongAn"
                class="option-item"
              >
                <input
                  type="radio"
                  :name="`q${activeQuestion}`"
                  :checked="attempt.cauHoi[activeQuestion]?.maPhuongAn === opt.maPhuongAn"
                  @change="answer(opt)"
                >
                <span>{{ 'ABCD'[i] }}. {{ opt.noiDung }}</span>
              </label>
            </div>

            <div class="autosave-status">
              Trạng thái: {{ lastSavedAt ? `Đã tự động lưu đáp án lúc ${lastSavedAt}` : 'Tự động lưu khi chọn đáp án' }}
            </div>

            <div class="question-actions">
              <div class="inline-group">
                <button class="btn btn-blue" :disabled="activeQuestion === 0" @click="activeQuestion--">◀ Câu trước</button>
                <button class="btn btn-blue" :disabled="activeQuestion >= attempt.cauHoi.length - 1" @click="activeQuestion++">Câu sau ▶</button>
              </div>
              <button class="btn btn-red" @click="submitExam()">Nộp bài</button>
            </div>
          </section>

          <aside class="box">
            <div class="box-title">Danh sách câu hỏi</div>
            <div class="q-grid">
              <button
                v-for="(q, i) in attempt.cauHoi"
                :key="q.thuTuCau"
                class="q-num"
                :class="{ answered: !!q.maPhuongAn, current: i === activeQuestion }"
                @click="activeQuestion = i"
              >
                {{ i + 1 }}
              </button>
            </div>
            <div class="q-legend">
              <div class="q-legend-item"><span class="swatch blue"></span> Nền xanh: Đã làm</div>
              <div class="q-legend-item"><span class="swatch white"></span> Nền trắng: Chưa làm</div>
            </div>
          </aside>
        </div>

        <section v-else class="box">
          <div class="box-title">Danh sách ca thi</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Mã ca</th>
                  <th>Tên kỳ thi</th>
                  <th>Môn học</th>
                  <th>Thời gian mở</th>
                  <th>Thời gian đóng</th>
                  <th>Thời lượng</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in calls" :key="c.maCaThi">
                  <td>{{ c.maCaThi }}</td>
                  <td class="text-left">{{ c.tenKyThi }}</td>
                  <td>{{ c.tenMon }}</td>
                  <td>{{ formatDateTime(c.thoiGianMo) }}</td>
                  <td>{{ formatDateTime(c.thoiGianKetThuc) }}</td>
                  <td>{{ c.thoiGianLamBai }} phút</td>
                  <td>{{ c.trangThai }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>

      <!-- Kết quả thi (Học sinh) -->
      <template v-else-if="page === 'results'">
        <section class="box">
          <div class="box-title">Kết quả các bài thi đã hoàn thành</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Kỳ thi</th>
                  <th>Môn học</th>
                  <th>Thời gian nộp</th>
                  <th>Số câu đúng / sai</th>
                  <th>Điểm</th>
                  <th>Đáp án</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in results" :key="r.maBaiLam">
                  <td class="text-left">{{ r.tenKyThi }}</td>
                  <td>{{ r.tenMon }}</td>
                  <td>{{ formatDateTime(r.thoiDiemNop) }}</td>
                  <td>{{ r.soCauDung }} / {{ r.soCauSai }}</td>
                  <td><b>{{ Number(r.diem).toFixed(2) }}</b></td>
                  <td><button class="btn btn-blue" @click="viewReview(r)">Xem đáp án</button></td>
                </tr>
                <tr v-if="!results.length">
                  <td colspan="6">Bạn chưa có kết quả thi.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section v-if="review" class="box">
          <div class="box-title">Đáp án chi tiết · {{ review.tenKyThi }}</div>
          <p v-if="!review.allowed" class="login-error">{{ review.message }}</p>
          <div v-else>
            <div v-for="q in review.questions" :key="q.thuTuCau" class="review-item">
              <div><b>Câu {{ q.thuTuCau }}. {{ q.noiDung }}</b></div>
              <div
                v-for="opt in q.phuongAn"
                :key="opt.maPhuongAn"
                :class="{ correct: opt.laDapAnDung, chosen: opt.maPhuongAn === q.maPhuongAn && !opt.laDapAnDung }"
              >
                {{ opt.noiDung }}
                <span v-if="opt.laDapAnDung"> (Đáp án đúng)</span>
                <span v-else-if="opt.maPhuongAn === q.maPhuongAn"> (Bạn đã chọn)</span>
              </div>
            </div>
          </div>
        </section>
      </template>

      <!-- Page 3: Tiếp nhận cấu trúc bài thi (Giáo viên) -->
      <template v-else-if="page === 'structure'">
        <div class="toolbar-row">
          <div class="inline-group">
            <label>Môn thi:</label>
            <select v-model="selectedSubjectFilter" class="w-lg">
              <option v-for="s in subjects" :key="s.maMon" :value="s.maMon">{{ s.maMon }} - {{ s.tenMon }}</option>
            </select>
            <button class="btn btn-outline" @click="showNewStructure = !showNewStructure">
              {{ showNewStructure ? 'Đóng form thêm cấu trúc' : '＋ Nhập cấu trúc mới' }}
            </button>
          </div>
        </div>

        <section v-if="showNewStructure" class="box">
          <div class="box-title">Nhập cấu trúc đề thi mới</div>
          <form @submit.prevent="saveStructure">
            <div class="form-grid-2">
              <div class="form-field"><label>Mã cấu trúc:</label><input v-model="structureForm.maCauTruc" placeholder="CT03" required></div>
              <div class="form-field"><label>Môn học:</label><select v-model="structureForm.maMon"><option v-for="s in subjects" :key="s.maMon" :value="s.maMon">{{ s.tenMon }}</option></select></div>
              <div class="form-field"><label>Tổng số câu:</label><input v-model.number="structureForm.tongSoCau" type="number" min="1" required></div>
              <div class="form-field"><label>Thời gian (phút):</label><input v-model.number="structureForm.thoiGianLamBai" type="number" min="1" required></div>
            </div>
            <div class="box-title" style="margin-top: 14px">Phân bổ câu hỏi</div>
            <div v-for="(a, i) in structureForm.phanBo" :key="i" class="inline-group" style="margin-bottom: 8px">
              <input v-model="a.chuong" placeholder="Tên chương" class="w-md">
              <select v-model="a.mucDo">
                <option>Nhận biết</option>
                <option>Thông hiểu</option>
                <option>Vận dụng</option>
                <option>Vận dụng cao</option>
              </select>
              <input v-model.number="a.soCau" type="number" min="1" class="w-sm">
              <button v-if="structureForm.phanBo.length > 1" type="button" class="btn btn-red" @click="removeAllocation(i)">×</button>
            </div>
            <div class="inline-group" style="margin-top: 10px">
              <button type="button" class="btn btn-outline" @click="addAllocation">＋ Thêm dòng</button>
              <button class="btn btn-green">Lưu cấu trúc</button>
            </div>
          </form>
        </section>

        <section class="box">
          <div class="box-title">Cấu trúc đề thi (Bộ GD&amp;ĐT cung cấp)</div>
          <div v-if="activeStructure">
            <div class="inline-group" style="gap: 36px; margin-bottom: 12px">
              <span><b>Tổng số câu:</b> {{ activeStructure.tongSoCau }} câu</span>
              <span><b>Thời gian làm bài:</b> {{ activeStructure.thoiGianLamBai }} phút</span>
            </div>
            <div class="table-wrap">
              <table class="grid-table">
                <thead>
                  <tr>
                    <th>Chương</th>
                    <th>Mức độ</th>
                    <th>Số câu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, idx) in activeStructure.phanBo" :key="idx">
                    <td class="text-left">{{ row.chuong }}</td>
                    <td>{{ row.mucDo }}</td>
                    <td>{{ row.soCau }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <p v-else>Chưa có cấu trúc đề thi cho môn học này.</p>
        </section>

        <section class="box">
          <div class="box-title">Thông tin kỳ thi</div>
          <div class="form-grid-2">
            <div class="form-field" style="grid-column: 1 / -1">
              <label>Tên kỳ thi:</label>
              <input v-model="examForm.tenKyThi" class="w-full" placeholder="Kỳ thi học kì 1 - Năm học 2026-2027">
            </div>
            <div class="form-field">
              <label>Thời gian mở:</label>
              <input v-model="examForm.thoiGianMo" type="datetime-local">
            </div>
            <div class="form-field">
              <label>Thời gian đóng:</label>
              <input v-model="examForm.thoiGianKetThuc" type="datetime-local">
            </div>
          </div>
        </section>

        <div class="bottom-actions">
          <button class="btn btn-green" :disabled="busy" @click="createExam">Lưu thông tin kỳ thi</button>
          <button class="btn btn-blue" @click="go('create')">Quay lại</button>
        </div>
      </template>

      <!-- Page 4: Tạo đề thi và ca thi (Giáo viên) -->
      <template v-else-if="page === 'create'">
        <div class="toolbar-row">
          <div class="inline-group">
            <label>Cấu trúc bài thi:</label>
            <select v-model="examForm.maCauTruc" class="w-lg">
              <option v-for="s in structures" :key="s.maCauTruc" :value="s.maCauTruc">
                {{ s.maCauTruc }} - {{ s.tenMon }} ({{ s.tongSoCau }} câu - {{ s.thoiGianLamBai }} phút)
              </option>
            </select>
          </div>
          <div class="inline-group">
            <label>Thang điểm:</label>
            <input v-model.number="examForm.thangDiem" type="number" step="0.5" min="1" class="w-sm">
            <button class="btn btn-green" @click="go('questions')">Nhập câu hỏi</button>
          </div>
        </div>

        <section class="box">
          <div class="box-title">Kiểm tra số lượng câu hỏi trong ngân hàng theo phân bố</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Chương</th>
                  <th>Mức độ</th>
                  <th>Số câu cần</th>
                  <th>Hiện có</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in createStructure?.phanBo || []" :key="idx">
                  <td class="text-left">{{ row.chuong }}</td>
                  <td>{{ row.mucDo }}</td>
                  <td>{{ row.soCau }}</td>
                  <td>{{ row.hienCo }}</td>
                  <td :class="row.hienCo >= row.soCau ? 'status-active' : 'status-locked'">
                    {{ row.hienCo >= row.soCau ? 'Đủ' : 'Thiếu' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="box">
          <div class="box-title">Thông tin đề thi &amp; ca thi sẽ tạo</div>
          <div class="form-grid-2" style="margin-bottom: 12px">
            <div class="form-field"><label>Tên kỳ thi:</label><input v-model="examForm.tenKyThi" placeholder="Ví dụ: Kiểm tra giữa kỳ"></div>
            <div class="form-field"><label>Số lượt tối đa:</label><input v-model.number="examForm.soLuotLamToiDa" type="number" min="1" max="5"></div>
            <div class="form-field"><label>Thời gian mở:</label><input v-model="examForm.thoiGianMo" type="datetime-local"></div>
            <div class="form-field"><label>Thời gian đóng:</label><input v-model="examForm.thoiGianKetThuc" type="datetime-local"></div>
          </div>
          <div class="inline-group" style="gap: 36px">
            <span><b>Thời gian làm bài:</b> {{ createStructure?.thoiGianLamBai || 0 }} phút</span>
            <span><b>Trạng thái ca thi:</b> Chờ mở</span>
          </div>
          <p class="note-text">* Hệ thống sẽ sinh ngẫu nhiên câu hỏi từ ngân hàng theo đúng phân bố và lưu đáp án đúng.</p>
        </section>

        <div class="bottom-actions">
          <button class="btn btn-green" :disabled="busy" @click="createExam">{{ busy ? 'Đang tạo…' : 'Sinh đề thi và tạo ca thi' }}</button>
          <button class="btn btn-blue" @click="goBack">Quay lại</button>
        </div>
      </template>

      <!-- Ngân hàng câu hỏi (Giáo viên) -->
      <template v-else-if="page === 'questions'">
        <div class="toolbar-row">
          <div class="box-title" style="margin: 0">Ngân hàng câu hỏi ({{ questions.length }} câu)</div>
          <button class="btn btn-green" @click="showQuestionForm = !showQuestionForm">＋ Thêm câu hỏi</button>
        </div>

        <section v-if="showQuestionForm" class="box">
          <div class="box-title">Câu hỏi mới</div>
          <form @submit.prevent="saveQuestion">
            <div class="form-field" style="margin-bottom: 10px">
              <label>Nội dung:</label>
              <textarea v-model="questionForm.noiDung" rows="2" class="w-full" required></textarea>
            </div>
            <div class="form-grid-2">
              <div class="form-field"><label>Môn học:</label><select v-model="questionForm.maMon"><option v-for="s in subjects" :key="s.maMon" :value="s.maMon">{{ s.tenMon }}</option></select></div>
              <div class="form-field"><label>Chương:</label><input v-model="questionForm.chuong" required></div>
              <div class="form-field"><label>Mức độ:</label><select v-model="questionForm.mucDo"><option>Nhận biết</option><option>Thông hiểu</option><option>Vận dụng</option><option>Vận dụng cao</option></select></div>
              <div class="form-field"><label>Đáp án đúng:</label><select v-model.number="questionForm.dapAnDung"><option :value="0">Phương án A</option><option :value="1">Phương án B</option><option :value="2">Phương án C</option><option :value="3">Phương án D</option></select></div>
              <div v-for="(_, i) in questionForm.phuongAn" :key="i" class="form-field">
                <label>Phương án {{ 'ABCD'[i] }}:</label>
                <input v-model="questionForm.phuongAn[i]" required>
              </div>
            </div>
            <div class="bottom-actions"><button class="btn btn-green">Lưu câu hỏi</button></div>
          </form>
        </section>

        <section class="box">
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Mã câu hỏi</th>
                  <th>Nội dung</th>
                  <th>Môn</th>
                  <th>Chương</th>
                  <th>Mức độ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="q in questions" :key="q.maCauHoi">
                  <td>{{ q.maCauHoi }}</td>
                  <td class="text-left">{{ q.noiDung }}</td>
                  <td>{{ q.tenMon }}</td>
                  <td>{{ q.chuong }}</td>
                  <td>{{ q.mucDo }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>

      <!-- Page 5: Lập báo cáo kết quả thi (Giáo viên) -->
      <template v-else-if="page === 'reports'">
        <section class="box">
          <div class="box-title">Điều kiện lọc báo cáo</div>
          <div class="inline-group" style="margin-bottom: 12px">
            <label>Môn thi:</label>
            <select v-model="reportSubject" class="w-md" @change="loadReport">
              <option value="">Tất cả môn</option>
              <option v-for="s in subjects" :key="s.maMon" :value="s.tenMon">{{ s.tenMon }}</option>
            </select>
            <label>Ca thi:</label>
            <select v-model="selectedCall" class="w-lg" @change="loadReport">
              <option value="">Tất cả ca thi</option>
              <option v-for="c in calls" :key="c.maCaThi" :value="c.maCaThi">{{ c.maCaThi }} - {{ c.tenKyThi }}</option>
            </select>
          </div>
          <div class="toolbar-row">
            <div class="inline-group">
              <label>Từ ngày:</label>
              <input v-model="reportFrom" type="date">
              <label>Đến ngày:</label>
              <input v-model="reportTo" type="date">
            </div>
            <button class="btn btn-blue" @click="loadReport">Xem báo cáo</button>
          </div>
        </section>

        <section class="box">
          <div class="box-title">Bảng điểm tổng hợp (gom nhóm theo ca thi, sắp xếp theo họ tên)</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>MSHS</th>
                  <th>Họ và tên</th>
                  <th>Ngày sinh</th>
                  <th>Thời gian nộp bài</th>
                  <th>Điểm</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in reportRows" :key="r.maBaiLam">
                  <td>{{ r.maHS }}</td>
                  <td class="text-left">{{ r.hoTen }}</td>
                  <td>{{ r.ngaySinh }}</td>
                  <td>{{ formatDateTime(r.thoiDiemNop) }}</td>
                  <td>{{ Number(r.diem).toFixed(2) }}</td>
                </tr>
                <tr v-if="!reportRows.length">
                  <td colspan="5">Chưa có kết quả phù hợp.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="stats-line">
            Thống kê: Tổng bài thi: {{ reportStats.tongBai || 0 }} | Điểm trung bình: {{ reportStats.diemTrungBinh || 0 }} | Cao nhất: {{ reportStats.caoNhat || 0 }}
          </div>
        </section>

        <div class="bottom-actions">
          <button class="btn btn-blue" @click="exportReport">Xuất tệp .xlsx</button>
          <button class="btn btn-blue" @click="goBack">Quay lại</button>
        </div>
      </template>

      <!-- Page 6: Quản trị người dùng (Quản trị viên) -->
      <template v-else-if="page === 'users'">
        <div class="inline-group">
          <label>Tìm kiếm:</label>
          <input v-model="userQuery" class="w-lg" placeholder="Nhập mã hoặc họ tên..." @keyup.enter="fetchUsers">
          <button class="btn btn-blue" @click="fetchUsers">Tìm</button>
          <button class="btn btn-outline" @click="resetUserForm">Làm mới form</button>
        </div>

        <section class="box">
          <div class="box-title">Thông tin tài khoản</div>
          <div class="form-grid-2">
            <div class="form-field"><label>Mã người dùng:</label><input v-model="userForm.maNguoiDung" :readonly="editingUser" placeholder="ND004"></div>
            <div class="form-field"><label>Họ và tên:</label><input v-model="userForm.hoTen" placeholder="Nguyễn Văn A"></div>
            <div class="form-field"><label>Ngày sinh:</label><input v-model="userForm.ngaySinh" type="date"></div>
            <div class="form-field"><label>Vai trò:</label><select v-model="userForm.loaiNguoiDung"><option value="HocSinh">Học sinh</option><option value="GiaoVien">Giáo viên</option><option value="QuanTriVien">Quản trị viên</option></select></div>
            <div class="form-field"><label>Mật khẩu:</label><input v-model="userForm.matKhau" type="password" placeholder="Mặc định: 123456"></div>
            <div class="form-field"><label>Trạng thái:</label><select v-model="userForm.trangThai"><option value="Hoạt động">Hoạt động</option><option value="Đã khóa">Đã khóa</option></select></div>
          </div>
        </section>

        <section class="box">
          <div class="box-title">Danh sách người dùng</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Mã ND</th>
                  <th>Họ và tên</th>
                  <th>Ngày sinh</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="u in users"
                  :key="u.maNguoiDung"
                  :class="{ 'selected-row': userForm.maNguoiDung === u.maNguoiDung }"
                  style="cursor: pointer"
                  @click="selectUser(u)"
                >
                  <td>{{ u.maNguoiDung }}</td>
                  <td class="text-left">{{ u.hoTen }}</td>
                  <td>{{ u.ngaySinh }}</td>
                  <td>{{ u.loaiNguoiDung === 'HocSinh' ? 'Học sinh' : u.loaiNguoiDung === 'GiaoVien' ? 'Giáo viên' : 'Quản trị viên' }}</td>
                  <td :class="u.trangThai === 'Đã khóa' ? 'status-locked' : ''">{{ u.trangThai }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div class="bottom-actions">
          <button class="btn btn-green" @click="saveUser(true)">Thêm</button>
          <button class="btn btn-blue" @click="saveUser(false)">Sửa</button>
          <button class="btn btn-red" @click="deleteOrLockUser">Xóa / Khóa</button>
          <button class="btn btn-blue" @click="goBack">Quay lại</button>
        </div>
      </template>

      <!-- Page 8: Quản lý ca thi (Quản trị viên) -->
      <template v-else-if="page === 'catalog'">
        <div class="inline-group">
          <label>Tìm kiếm:</label>
          <input v-model="catalogQuery" class="w-lg" placeholder="Nhập mã ca thi hoặc tên kỳ thi...">
          <button class="btn btn-blue">Tìm kiếm</button>
          <button class="btn btn-outline" @click="resetCallForm">Làm mới form</button>
        </div>

        <section class="box">
          <div class="box-title">Thông tin ca thi</div>
          <div class="form-grid-2">
            <div class="form-field"><label>Mã ca thi:</label><input v-model="callForm.maCaThi" :readonly="editingCall" placeholder="CA01"></div>
            <div class="form-field"><label>Tên kỳ thi:</label><input v-model="callForm.tenKyThi" placeholder="Kỳ thi Học kì 1, năm học 2026-2027"></div>
            <div class="form-field"><label>Môn học:</label><select v-model="callForm.maMon"><option v-for="s in subjects" :key="s.maMon" :value="s.maMon">{{ s.maMon }} - {{ s.tenMon }}</option></select></div>
            <div class="form-field"><label>Số lượt tối đa:</label><input v-model.number="callForm.soLuotLamToiDa" type="number" min="1" max="5"></div>
            <div class="form-field"><label>Thời gian mở:</label><input v-model="callForm.thoiGianMo" type="datetime-local"></div>
            <div class="form-field"><label>Thời gian đóng:</label><input v-model="callForm.thoiGianKetThuc" type="datetime-local"></div>
            <div class="form-field"><label>Trạng thái:</label><select v-model="callForm.trangThai"><option value="Chờ mở">Chờ mở</option><option value="Đang mở">Đang mở</option><option value="Đã kết thúc">Đã kết thúc</option></select></div>
          </div>
        </section>

        <section class="box">
          <div class="box-title">Danh sách ca thi</div>
          <div class="table-wrap">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Mã ca</th>
                  <th>Tên kỳ thi</th>
                  <th>Môn học</th>
                  <th>Khung giờ (Mở - Đóng)</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="c in filteredCalls"
                  :key="c.maCaThi"
                  :class="{ 'selected-row': callForm.maCaThi === c.maCaThi }"
                  style="cursor: pointer"
                  @click="selectCall(c)"
                >
                  <td>{{ c.maCaThi }}</td>
                  <td class="text-left">{{ c.tenKyThi }}</td>
                  <td>{{ c.tenMon }}</td>
                  <td>{{ formatDateTime(c.thoiGianMo) }} - {{ formatDateTime(c.thoiGianKetThuc) }}</td>
                  <td>{{ c.trangThai }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div class="bottom-actions">
          <button class="btn btn-green" @click="addCall">Thêm</button>
          <button class="btn btn-blue" @click="updateCall">Sửa</button>
          <button class="btn btn-red" @click="removeCall">Xóa</button>
          <button class="btn btn-blue" @click="goBack">Quay lại</button>
        </div>
      </template>
    </main>
  </div>
</template>
