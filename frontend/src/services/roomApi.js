import { API_BASE_URL, ApiError, USE_MOCK_API, getAuthSession } from './authApi'

// Re-export cờ chế độ Mock để các màn hình TV-06 ẩn/hiện công cụ mock thống nhất với authApi.js
export { USE_MOCK_API }

// Khóa lưu trữ chỉ dùng khi VITE_USE_MOCK_API === 'true'
const CREATED_ROOMS_STORAGE_KEY = 'studyconnect_created_rooms'
const ROOMS_STATE_STORAGE_KEY = 'studyconnect_rooms_state_v1'
const MOCK_USER_PREFS_STORAGE_KEY = 'studyconnect_mock_user_prefs_v1'

// Quy tắc nghiệp vụ SRS:
// - BR-03 / AC-03: Mỗi sinh viên tham gia tối đa 10 nhóm đang hoạt động / chờ duyệt
// - OPEN-02: Danh sách chờ tối đa 5 người & tự động giữ chỗ 24 giờ cho vị trí #1
// - OPEN-03: Phòng đã đủ sĩ số (Full) ẩn khỏi tìm kiếm chung nhưng vẫn mở được qua link trực tiếp /rooms/:roomId
export const MAX_WAITLIST_SIZE = 5
export const WAITLIST_HOLD_DURATION_MS = 24 * 60 * 60 * 1000
export const MAX_JOINED_GROUPS = 10
export const FULL_DEMO_ROOM_ID = 'room-010'

const BASE_EXTERNAL_JOINED_GROUPS = 3
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Đầy đủ trạng thái phòng học theo AC-09 / OPEN-12 và enum PostgreSQL study_groups.status
export const ROOM_STATUS = {
  ACTIVE: 'Active',
  FULL: 'Full',
  PENDING_APPROVAL: 'Pending Approval',
  LOCKED: 'Locked',
  ARCHIVED: 'Archived',
  REJECTED: 'Rejected',
}

export const ROOM_PRIVACY = {
  PUBLIC: 'Public',
  PRIVATE: 'Private',
}

export const WAITLIST_STATUS = {
  WAITING: 'waiting',
  HOLDING: 'holding',
}

export const ROOM_TYPE_FILTER_OPTIONS = [
  { value: 'all', label: 'Tất cả loại phòng' },
  { value: ROOM_PRIVACY.PUBLIC, label: 'Công khai' },
  { value: ROOM_PRIVACY.PRIVATE, label: 'Riêng tư' },
]

export const FACULTY_OPTIONS = [
  'Công nghệ Thông tin',
  'Toán - Tin học',
  'Điện tử - Viễn thông',
  'Vật lý - Vật lý Kỹ thuật',
  'Hóa học',
  'Sinh học - Công nghệ Sinh học',
  'Khoa học liên ngành',
]

export const MAJORS_BY_FACULTY = {
  'Công nghệ Thông tin': [
    'Khoa học Máy tính',
    'Kỹ thuật Phần mềm',
    'Hệ thống Thông tin',
    'Trí tuệ Nhân tạo',
    'An toàn Thông tin',
  ],
  'Toán - Tin học': ['Toán học', 'Toán ứng dụng', 'Khoa học Dữ liệu'],
  'Điện tử - Viễn thông': ['Kỹ thuật Điện tử - Viễn thông', 'Thiết kế Vi mạch'],
  'Vật lý - Vật lý Kỹ thuật': ['Vật lý Kỹ thuật', 'Vật lý Tin học'],
  'Hóa học': ['Hóa học', 'Công nghệ Kỹ thuật Hóa học'],
  'Sinh học - Công nghệ Sinh học': ['Công nghệ Sinh học', 'Sinh học'],
  'Khoa học liên ngành': ['Quản trị Công nghệ', 'Khoa học Môi trường'],
}

export const ALL_MAJORS = Array.from(
  new Set(Object.values(MAJORS_BY_FACULTY).flat()),
)

export const SUBJECT_SUGGESTIONS = [
  'Cấu trúc Dữ liệu & Giải thuật',
  'Nhập môn Công nghệ Phần mềm',
  'Cơ sở Dữ liệu',
  'Học máy (Machine Learning)',
  'Mạng máy tính',
  'Xác suất Thống kê',
  'Giải tích 2',
  'Đại số Tuyến tính',
  'Kỹ thuật Số & FPGA',
  'Vật lý Đại cương',
  'Hóa hữu cơ',
  'Sinh học Phân tử',
]

const GROUP_ROLE_LABELS = {
  Leader: 'Trưởng nhóm',
  ViceLeader: 'Phó nhóm',
  Member: 'Thành viên',
}

const SAMPLE_STUDENT_POOL = [
  { fullName: 'Nguyễn Minh Khôi' },
  { fullName: 'Trần Thị Mai Anh' },
  { fullName: 'Lê Hoàng Phúc' },
  { fullName: 'Phạm Gia Bảo' },
  { fullName: 'Võ Thị Thu Trang' },
  { fullName: 'Đặng Quốc Hưng' },
  { fullName: 'Bùi Ngọc Diệp' },
  { fullName: 'Huỳnh Tấn Đạt' },
  { fullName: 'Ngô Minh Thư' },
  { fullName: 'Dương Quang Vinh' },
  { fullName: 'Lý Thảo Nguyên' },
  { fullName: 'Tạ Hoàng Long' },
  { fullName: 'Phan Thanh Thảo' },
  { fullName: 'Vũ Đức Anh' },
  { fullName: 'Hồ Khánh Vân' },
]

const EXTRA_WAITLIST_MOCK_POOL = [
  { userId: 'wl-mock-1', fullName: 'Đỗ Minh Quân' },
  { userId: 'wl-mock-2', fullName: 'Phạm Thị Ngọc Ánh' },
  { userId: 'wl-mock-3', fullName: 'Nguyễn Hữu Tín' },
  { userId: 'wl-mock-4', fullName: 'Trần Khánh Huyền' },
  { userId: 'wl-mock-5', fullName: 'Lê Quốc Khánh' },
]

/**
 * Dữ liệu mẫu chỉ dùng khi VITE_USE_MOCK_API === 'true'.
 * Nghiệp vụ (BR-07 / FR-GROUP-10 / OPEN-02 / OPEN-03):
 * - Phòng Full được ẩn khỏi kết quả tìm kiếm chung, nhưng vẫn mở được qua link trực tiếp /rooms/:roomId (OPEN-03)
 *   để đăng ký Danh sách chờ tối đa 5 người & giữ chỗ 24h (OPEN-02).
 * - Phòng mới tạo ở trạng thái Pending Approval cho đến khi Admin duyệt.
 */
export const MOCK_ROOMS = [
  {
    id: 'room-001',
    name: 'Ôn thi Cấu trúc Dữ liệu & Giải thuật — HK1',
    subject: 'Cấu trúc Dữ liệu & Giải thuật',
    faculty: 'Công nghệ Thông tin',
    major: 'Khoa học Máy tính',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 7,
    maxMembers: 12,
    description:
      'Luyện giải bài tập cây nhị phân, đồ thị, quy hoạch động và chữa đề thi cuối kỳ các năm trước vào tối thứ 3 & thứ 5.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Nguyễn Minh Khoa',
    createdAt: '2026-11-28T08:30:00.000Z',
  },
  {
    id: 'room-002',
    name: 'Nhóm Đồ án Nhập môn Công nghệ Phần mềm',
    subject: 'Nhập môn Công nghệ Phần mềm',
    faculty: 'Công nghệ Thông tin',
    major: 'Kỹ thuật Phần mềm',
    privacy: ROOM_PRIVACY.PRIVATE,
    currentMembers: 4,
    maxMembers: 8,
    description:
      'Cùng phân tích SRS, thiết kế kiến trúc hệ thống, review Pull Request và thực hành quy trình Agile/Scrum cho đồ án môn học.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: true,
    hasJoinCode: true,
    joinCode: 'CNPM2026',
    leaderName: 'Trần Hoàng Nam',
    createdAt: '2026-11-29T13:15:00.000Z',
  },
  {
    id: 'room-003',
    name: 'Thực hành Thiết kế & Tối ưu Cơ sở Dữ liệu',
    subject: 'Cơ sở Dữ liệu',
    faculty: 'Công nghệ Thông tin',
    major: 'Hệ thống Thông tin',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 11,
    maxMembers: 20,
    description:
      'Chuẩn hóa ERD, luyện viết truy vấn SQL nâng cao trên PostgreSQL, đánh chỉ mục và phân tích kế hoạch thực thi truy vấn.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Lê Thảo Vy',
    createdAt: '2026-11-30T09:00:00.000Z',
  },
  {
    id: 'room-004',
    name: 'Seminar Học máy & Mạng Nơ-ron cơ bản',
    subject: 'Học máy (Machine Learning)',
    faculty: 'Công nghệ Thông tin',
    major: 'Trí tuệ Nhân tạo',
    privacy: ROOM_PRIVACY.PRIVATE,
    currentMembers: 6,
    maxMembers: 10,
    description:
      'Đọc bài báo nhập môn, triển khai thuật toán hồi quy, phân lớp và mạng CNN bằng PyTorch theo lộ trình 8 tuần.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: true,
    hasJoinCode: true,
    joinCode: 'ML2026',
    leaderName: 'Phạm Quốc Bảo',
    createdAt: '2026-12-01T14:20:00.000Z',
  },
  {
    id: 'room-005',
    name: 'Giải bài tập Xác suất Thống kê ứng dụng',
    subject: 'Xác suất Thống kê',
    faculty: 'Toán - Tin học',
    major: 'Khoa học Dữ liệu',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 14,
    maxMembers: 25,
    description:
      'Hệ thống lại phân phối xác suất, ước lượng tham số, kiểm định giả thuyết và thực hành phân tích dữ liệu với R/Python.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Võ Ngọc Hân',
    createdAt: '2026-12-02T10:45:00.000Z',
  },
  {
    id: 'room-006',
    name: 'Ôn tập Giải tích 2 & Phương trình Vi phân',
    subject: 'Giải tích 2',
    faculty: 'Toán - Tin học',
    major: 'Toán ứng dụng',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 9,
    maxMembers: 18,
    description:
      'Tập trung giải tích hàm nhiều biến, tích phân bội, tích phân đường/mặt và tổng hợp bộ đề ôn giữa kỳ cho sinh viên năm nhất, năm hai.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Đặng Gia Huy',
    createdAt: '2026-12-03T07:50:00.000Z',
  },
  {
    id: 'room-007',
    name: 'Lab Thiết kế Mạch số & Lập trình FPGA',
    subject: 'Kỹ thuật Số & FPGA',
    faculty: 'Điện tử - Viễn thông',
    major: 'Thiết kế Vi mạch',
    privacy: ROOM_PRIVACY.PRIVATE,
    currentMembers: 5,
    maxMembers: 12,
    description:
      'Trao đổi bài lab Verilog/SystemVerilog, mô phỏng dạng sóng trên ModelSim và chuẩn bị đồ án thiết kế vi mạch số.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: true,
    hasJoinCode: true,
    joinCode: 'FPGA2026',
    leaderName: 'Bùi Thanh Tùng',
    createdAt: '2026-12-04T15:10:00.000Z',
  },
  {
    id: 'room-008',
    name: 'Học nhóm Vật lý Đại cương & Thực hành Thí nghiệm',
    subject: 'Vật lý Đại cương',
    faculty: 'Vật lý - Vật lý Kỹ thuật',
    major: 'Vật lý Kỹ thuật',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 6,
    maxMembers: 15,
    description:
      'Ôn lý thuyết điện từ học, quang học, hướng dẫn xử lý sai số báo cáo thí nghiệm và giải bài tập chương trước mỗi buổi học.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Huỳnh Anh Thư',
    createdAt: '2026-12-05T11:30:00.000Z',
  },
  {
    id: 'room-009',
    name: 'Thảo luận Cơ chế Phản ứng Hóa hữu cơ',
    subject: 'Hóa hữu cơ',
    faculty: 'Hóa học',
    major: 'Hóa học',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 8,
    maxMembers: 16,
    description:
      'Tổng hợp sơ đồ phản ứng hữu cơ, phân tích phổ IR/NMR và chuẩn bị bài thuyết trình seminar chuyên đề cuối kỳ.',
    status: ROOM_STATUS.ACTIVE,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Ngô Khánh Linh',
    createdAt: '2026-12-06T16:00:00.000Z',
  },
  {
    // Phòng mẫu ở trạng thái Full (10/10) kèm 2 người chờ sẵn trong Waitlist để kiểm thử OPEN-02 & OPEN-03 ở chế độ Mock
    id: FULL_DEMO_ROOM_ID,
    name: 'Luyện đề Mạng máy tính & Bảo mật Hệ thống',
    subject: 'Mạng máy tính',
    faculty: 'Công nghệ Thông tin',
    major: 'An toàn Thông tin',
    privacy: ROOM_PRIVACY.PUBLIC,
    currentMembers: 10,
    maxMembers: 10,
    description:
      'Phân tích gói tin Wireshark, cấu hình định tuyến, thực hành bảo mật tầng mạng và ôn tập đề thi TCP/IP (phòng đã đủ sĩ số 10/10 — mở qua link trực tiếp để đăng ký Waitlist).',
    status: ROOM_STATUS.FULL,
    requireApproval: false,
    hasJoinCode: false,
    joinCode: '',
    leaderName: 'Trương Đức Mạnh',
    createdAt: '2026-12-06T18:00:00.000Z',
  },
]

// ============================================================================
// XÁC THỰC & TẦNG GỌI API THẬT BACKEND (/api/study-groups)
// ============================================================================

/**
 * Trả về thông tin người dùng đã đăng nhập từ getAuthSession(), hoặc null nếu là khách (NFR-SEC-02).
 * Tuyệt đối KHÔNG tự tạo user giả khi chưa đăng nhập.
 */
export function getAuthenticatedUser() {
  const session = getAuthSession()
  if (!session?.accessToken || !session?.user) {
    return null
  }
  const userId = session.user.id || session.user.userId || null
  if (!userId) {
    return null
  }
  return {
    id: String(userId),
    userId: String(userId),
    fullName: session.user.fullName || session.user.full_name || 'Sinh viên',
    email: session.user.email || '',
    role: session.user.role || 'Student',
    facultyId: session.user.facultyId || session.user.faculty_id || null,
    status: session.user.status || 'Active',
  }
}

function buildAuthRequiredResult(
  message = 'Vui lòng đăng nhập bằng tài khoản sinh viên để thực hiện thao tác này.',
) {
  return {
    success: false,
    status: 401,
    code: 'AUTH_REQUIRED',
    requiresAuth: true,
    message,
  }
}

function encodeId(value) {
  return encodeURIComponent(String(value || '').trim())
}

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim())
}

export function formatGroupRoleLabel(role) {
  return GROUP_ROLE_LABELS[role] || role || 'Thành viên'
}

/**
 * Gọi REST API thật tới Backend (/api/study-groups/...), luôn dùng API_BASE_URL
 * và gắn Authorization: Bearer <accessToken> từ getAuthSession() khi có token (Optional/Required JWT).
 */
async function requestRoomApi(
  path,
  { method = 'GET', body, query, sendAuth = true } = {},
) {
  let url = `${API_BASE_URL}${path}`
  if (query) {
    const params = new URLSearchParams()
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value))
      }
    })
    const queryString = params.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  }

  const session = sendAuth ? getAuthSession() : null
  const token = session?.accessToken || null

  let response
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Không thể kết nối tới máy chủ Backend. Vui lòng kiểm tra Backend đã chạy (cổng 8000) và cấu hình CORS.',
      { status: 0, errorCode: 'NETWORK_ERROR' },
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || payload?.success === false) {
    const detailMessage =
      Array.isArray(payload?.details) && payload.details.length > 0
        ? payload.details[0]?.message
        : ''
    const fallbackMessage =
      response.status === 401
        ? 'Phiên đăng nhập đã hết hạn hoặc bạn chưa đăng nhập.'
        : 'Yêu cầu thất bại. Vui lòng thử lại.'
    throw new ApiError(
      detailMessage || payload?.message || fallbackMessage,
      {
        status: response.status,
        errorCode: payload?.errorCode || `HTTP_${response.status}`,
      },
    )
  }

  return payload
}

function mapApiErrorResult(error, fallbackMessage = 'Thao tác chưa thể hoàn tất.') {
  if (error instanceof ApiError) {
    const code = error.errorCode || 'UNKNOWN_ERROR'
    if (error.status === 401) {
      return {
        success: false,
        status: 401,
        code,
        requiresAuth: true,
        message:
          error.message ||
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.',
      }
    }
    if (code === 'INVALID_INVITE_CODE') {
      return {
        success: false,
        status: 403,
        code,
        message:
          'Mã mời phòng riêng tư không chính xác. Vui lòng kiểm tra lại với Trưởng nhóm.',
      }
    }
    if (code === 'GROUP_NOT_ACCESSIBLE') {
      return {
        success: false,
        status: 403,
        code,
        message:
          error.message ||
          'Phòng học chưa được phê duyệt hoặc đã bị khóa / lưu trữ.',
      }
    }
    if (code === 'MAX_GROUPS_REACHED') {
      return {
        success: false,
        status: 409,
        code,
        message:
          error.message ||
          `Bạn đã đạt giới hạn tối đa ${MAX_JOINED_GROUPS} nhóm (BR-03 / AC-03). Vui lòng rời ít nhất 1 nhóm trước khi tiếp tục.`,
      }
    }
    if (code === 'WAITLIST_FULL') {
      return {
        success: false,
        status: 409,
        code,
        message:
          error.message ||
          `Danh sách chờ đã đủ tối đa ${MAX_WAITLIST_SIZE} sinh viên (OPEN-02).`,
      }
    }
    return {
      success: false,
      status: error.status || 0,
      code,
      message: error.message || fallbackMessage,
    }
  }

  return {
    success: false,
    status: 0,
    code: 'UNKNOWN_ERROR',
    message: error?.message || fallbackMessage,
  }
}

function normalizeBackendGroup(item = {}) {
  const currentMembers = Number(item.currentMembers ?? 0)
  const maxMembers = Number(item.maxMembers ?? 0)
  const availableSlots =
    item.availableSlots !== undefined && item.availableSlots !== null
      ? Number(item.availableSlots)
      : Math.max(0, maxMembers - currentMembers)
  const status = item.status || ROOM_STATUS.ACTIVE
  const isPrivate = item.privacy === ROOM_PRIVACY.PRIVATE
  const waitlistCount = Number(item.waitlistCount ?? 0)
  const waitlistLimit = Number(item.waitlistLimit ?? MAX_WAITLIST_SIZE)

  return {
    id: item.groupId || item.id,
    groupId: item.groupId || item.id,
    name: item.name || '',
    subject: item.subjectName || '',
    subjectName: item.subjectName || '',
    groupType: item.groupType || 'Học nhóm',
    departmentId: item.departmentId || null,
    faculty: item.departmentName || 'Chưa phân khoa',
    departmentName: item.departmentName || null,
    major: item.major || 'Chưa cập nhật',
    purpose: item.purpose || '',
    description: item.description || item.purpose || '',
    purposeCommitted: Boolean(item.purposeCommitted ?? true),
    privacy: isPrivate ? ROOM_PRIVACY.PRIVATE : ROOM_PRIVACY.PUBLIC,
    currentMembers,
    maxMembers,
    availableSlots,
    openUnreservedSlots: status === ROOM_STATUS.FULL ? 0 : availableSlots,
    waitlistCount,
    waitlistLimit,
    requireApproval: Boolean(item.requireApproval),
    // Backend xác thực mã mời (inviteCode) cho mọi phòng Private và không bao giờ trả mã gốc về FE
    hasJoinCode: isPrivate,
    status,
    expiresAt: item.expiresAt || null,
    createdBy: item.createdBy || null,
    leaderName: item.leaderName || '',
    createdAt: item.createdAt || null,
    viewerContext: item.viewerContext || null,
  }
}

function normalizeBackendMember(item = {}) {
  const rawRole = item.groupRole || 'Member'
  return {
    id: String(item.userId || ''),
    userId: String(item.userId || ''),
    fullName: item.fullName || 'Sinh viên',
    avatarUrl: item.avatarUrl || null,
    groupRole: rawRole,
    role: formatGroupRoleLabel(rawRole),
    departmentName: item.departmentName || null,
    major: item.major || null,
    joinedAt: item.joinedAt || null,
  }
}

function normalizeBackendWaitlistEntry(item = {}, index = 0) {
  const isInvited = Boolean(item.isInvited)
  return {
    id: String(item.requestId || `wl-${index}`),
    requestId: String(item.requestId || ''),
    userId: String(item.userId || ''),
    fullName: item.fullName || 'Sinh viên',
    waitlistPosition: item.waitlistPosition ?? index + 1,
    isInvited,
    status: isInvited ? WAITLIST_STATUS.HOLDING : WAITLIST_STATUS.WAITING,
    holdExpiresAt: item.offerExpiresAt || null,
    joinedAt: null,
  }
}

/**
 * GET /api/study-groups/departments — lấy danh sách khoa phục vụ bộ lọc và form tạo phòng.
 */
export async function getDepartments() {
  if (USE_MOCK_API) {
    return FACULTY_OPTIONS.map((name, index) => ({
      departmentId: name,
      code: `DEPT-${index + 1}`,
      name,
    }))
  }

  const payload = await requestRoomApi('/api/study-groups/departments', {
    method: 'GET',
    sendAuth: false,
  })
  return Array.isArray(payload?.data) ? payload.data : []
}

/**
 * GET /api/study-groups/me — lấy số nhóm hiện tại (BR-03 / AC-03) và danh sách phòng đã tạo chờ duyệt/từ chối.
 */
export async function getMyStudyGroups() {
  if (USE_MOCK_API) {
    return null
  }
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return null
  }
  const payload = await requestRoomApi('/api/study-groups/me', {
    method: 'GET',
    sendAuth: true,
  })
  return payload?.data || null
}

/**
 * GET /api/study-groups/{group_id}/members — lấy danh sách thành viên (chỉ dành cho thành viên phòng hoặc Admin).
 */
export async function getRoomMembers(roomId) {
  const payload = await requestRoomApi(
    `/api/study-groups/${encodeId(roomId)}/members`,
    { method: 'GET', sendAuth: true },
  )
  const items = Array.isArray(payload?.data?.items) ? payload.data.items : []
  return {
    total: Number(payload?.data?.total ?? items.length),
    items: items.map(normalizeBackendMember),
  }
}

/**
 * GET /api/study-groups/{group_id}/waitlist — lấy danh sách chờ (chỉ dành cho thành viên phòng hoặc người trong Waitlist).
 */
export async function getRoomWaitlist(roomId) {
  const payload = await requestRoomApi(
    `/api/study-groups/${encodeId(roomId)}/waitlist`,
    { method: 'GET', sendAuth: true },
  )
  const items = Array.isArray(payload?.data) ? payload.data : []
  return items.map(normalizeBackendWaitlistEntry)
}

// ============================================================================
// HÀM HỖ TRỢ CHẾ ĐỘ MOCK (CHỈ CHẠY KHI VITE_USE_MOCK_API === 'true')
// ============================================================================

function normalizeText(value) {
  return (value || '')
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function buildInitialMembersForRoom(room, roomIndex) {
  const createdTime = new Date(
    room.createdAt || '2026-12-01T08:00:00.000Z',
  ).getTime()
  const members = [
    {
      id: `${room.id}-leader`,
      userId: `${room.id}-leader`,
      fullName: room.leaderName || 'Trưởng nhóm',
      groupRole: 'Leader',
      role: 'Trưởng nhóm',
      departmentName: room.faculty,
      major: room.major,
      joinedAt: new Date(createdTime).toISOString(),
    },
  ]

  const targetCount = Math.max(1, Number(room.currentMembers) || 1)
  for (let i = 1; i < targetCount; i += 1) {
    const sample =
      SAMPLE_STUDENT_POOL[(roomIndex * 3 + i - 1) % SAMPLE_STUDENT_POOL.length]
    const rawRole = i === 1 ? 'ViceLeader' : 'Member'
    members.push({
      id: `${room.id}-member-${i}`,
      userId: `${room.id}-member-${i}`,
      fullName: sample.fullName,
      groupRole: rawRole,
      role: formatGroupRoleLabel(rawRole),
      departmentName: room.faculty,
      major: room.major,
      joinedAt: new Date(createdTime + i * 3600 * 1000 * 6).toISOString(),
    })
  }

  return members
}

function buildInitialWaitlistForRoom(room) {
  if (room.id !== FULL_DEMO_ROOM_ID) {
    return []
  }

  const baseTime = Date.now() - 3 * 60 * 60 * 1000
  return [
    {
      id: 'wl-seed-1',
      userId: EXTRA_WAITLIST_MOCK_POOL[0].userId,
      fullName: EXTRA_WAITLIST_MOCK_POOL[0].fullName,
      joinedAt: new Date(baseTime).toISOString(),
      status: WAITLIST_STATUS.WAITING,
      isInvited: false,
      holdExpiresAt: null,
    },
    {
      id: 'wl-seed-2',
      userId: EXTRA_WAITLIST_MOCK_POOL[1].userId,
      fullName: EXTRA_WAITLIST_MOCK_POOL[1].fullName,
      joinedAt: new Date(baseTime + 45 * 60 * 1000).toISOString(),
      status: WAITLIST_STATUS.WAITING,
      isInvited: false,
      holdExpiresAt: null,
    },
  ]
}

function createSeedRoomState(room, index) {
  const members = buildInitialMembersForRoom(room, index)
  const waitlist = buildInitialWaitlistForRoom(room)
  return {
    ...room,
    members,
    currentMembers: members.length,
    waitlist,
    pendingJoinRequests: [],
  }
}

function readMockUserPrefs() {
  if (typeof window === 'undefined') {
    return { simulateGroupLimitReached: false }
  }
  try {
    const raw = window.localStorage.getItem(MOCK_USER_PREFS_STORAGE_KEY)
    if (!raw) return { simulateGroupLimitReached: false }
    const parsed = JSON.parse(raw)
    return {
      simulateGroupLimitReached: Boolean(parsed?.simulateGroupLimitReached),
    }
  } catch {
    return { simulateGroupLimitReached: false }
  }
}

function writeMockUserPrefs(prefs) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      MOCK_USER_PREFS_STORAGE_KEY,
      JSON.stringify(prefs),
    )
  } catch {
    // Bỏ qua nếu localStorage bị giới hạn quyền ghi
  }
}

function loadRoomsStateMap() {
  const seedMap = {}
  MOCK_ROOMS.forEach((room, index) => {
    seedMap[room.id] = createSeedRoomState(room, index)
  })

  if (typeof window === 'undefined') {
    return seedMap
  }

  try {
    const raw = window.localStorage.getItem(ROOMS_STATE_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        ROOMS_STATE_STORAGE_KEY,
        JSON.stringify(seedMap),
      )
      return seedMap
    }

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return seedMap
    }

    const merged = { ...seedMap, ...parsed }
    Object.keys(seedMap).forEach((roomId) => {
      if (!Array.isArray(merged[roomId]?.members)) {
        merged[roomId] = seedMap[roomId]
      }
      if (!Array.isArray(merged[roomId]?.waitlist)) {
        merged[roomId].waitlist = seedMap[roomId].waitlist
      }
      if (!Array.isArray(merged[roomId]?.pendingJoinRequests)) {
        merged[roomId].pendingJoinRequests = []
      }
    })
    return merged
  } catch {
    return seedMap
  }
}

function saveRoomsStateMap(stateMap) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      ROOMS_STATE_STORAGE_KEY,
      JSON.stringify(stateMap),
    )
  } catch {
    // Bỏ qua nếu localStorage bị giới hạn quyền ghi
  }
}

function promoteNextWaitlistEntries(room, nowMs) {
  const waitlist = Array.isArray(room.waitlist) ? [...room.waitlist] : []
  const memberCount = Array.isArray(room.members)
    ? room.members.length
    : room.currentMembers

  let activeHoldingCount = waitlist.filter(
    (entry) =>
      entry.status === WAITLIST_STATUS.HOLDING &&
      entry.holdExpiresAt &&
      new Date(entry.holdExpiresAt).getTime() > nowMs,
  ).length

  let availableForHold = Math.max(
    0,
    room.maxMembers - memberCount - activeHoldingCount,
  )

  if (availableForHold > 0) {
    for (let i = 0; i < waitlist.length && availableForHold > 0; i += 1) {
      if (waitlist[i].status === WAITLIST_STATUS.WAITING) {
        waitlist[i] = {
          ...waitlist[i],
          status: WAITLIST_STATUS.HOLDING,
          isInvited: true,
          holdExpiresAt: new Date(
            nowMs + WAITLIST_HOLD_DURATION_MS,
          ).toISOString(),
        }
        activeHoldingCount += 1
        availableForHold -= 1
      }
    }
  }

  return waitlist
}

function reconcileRoomWaitlistAndStatus(room) {
  const nowMs = Date.now()
  const members = Array.isArray(room.members) ? room.members : []
  let waitlist = Array.isArray(room.waitlist) ? [...room.waitlist] : []

  // Loại bỏ các suất giữ chỗ đã hết hạn 24h (OPEN-02)
  waitlist = waitlist.filter((entry) => {
    if (entry.status !== WAITLIST_STATUS.HOLDING) return true
    if (!entry.holdExpiresAt) return false
    return new Date(entry.holdExpiresAt).getTime() > nowMs
  })

  // Nếu phòng còn chỗ trống và vẫn có người chờ, tự động cấp suất giữ chỗ 24h cho vị trí #1 (OPEN-02)
  waitlist = promoteNextWaitlistEntries({ ...room, members, waitlist }, nowMs)

  const holdingCount = waitlist.filter(
    (entry) => entry.status === WAITLIST_STATUS.HOLDING,
  ).length
  const effectiveOccupied = members.length + holdingCount

  let nextStatus = room.status
  if (
    room.status === ROOM_STATUS.ACTIVE ||
    room.status === ROOM_STATUS.FULL
  ) {
    nextStatus =
      effectiveOccupied >= room.maxMembers
        ? ROOM_STATUS.FULL
        : ROOM_STATUS.ACTIVE
  }

  return {
    ...room,
    members,
    currentMembers: members.length,
    waitlist,
    status: nextStatus,
  }
}

function getAllReconciledRoomsMap() {
  const map = loadRoomsStateMap()
  let hasChanged = false

  Object.keys(map).forEach((roomId) => {
    const before = JSON.stringify(map[roomId])
    const updated = reconcileRoomWaitlistAndStatus(map[roomId])
    if (JSON.stringify(updated) !== before) {
      map[roomId] = updated
      hasChanged = true
    }
  })

  if (hasChanged) {
    saveRoomsStateMap(map)
  }

  return map
}

function computeMockGroupLimitState(roomsMap, currentUser) {
  if (!currentUser) {
    return null
  }
  const prefs = readMockUserPrefs()
  const joinedMockRoomsCount = Object.values(roomsMap).filter((room) =>
    (room.members || []).some((member) => member.id === currentUser.id),
  ).length

  const actualJoinedCount = BASE_EXTERNAL_JOINED_GROUPS + joinedMockRoomsCount
  const joinedCount = prefs.simulateGroupLimitReached
    ? MAX_JOINED_GROUPS
    : Math.min(MAX_JOINED_GROUPS, actualJoinedCount)

  return {
    joinedCount,
    maxGroups: MAX_JOINED_GROUPS,
    isAtLimit: joinedCount >= MAX_JOINED_GROUPS,
    simulateGroupLimitReached: prefs.simulateGroupLimitReached,
  }
}

function buildMockRoomDetailPayload(room, roomsMap, currentUser) {
  const members = Array.isArray(room.members) ? room.members : []
  const waitlist = Array.isArray(room.waitlist) ? room.waitlist : []
  const pendingJoinRequests = Array.isArray(room.pendingJoinRequests)
    ? room.pendingJoinRequests
    : []

  const isAuthenticated = Boolean(currentUser)
  const myMember = currentUser
    ? members.find((member) => member.id === currentUser.id) || null
    : null
  const isMember = Boolean(myMember)
  const isAdmin =
    currentUser?.role === 'SchoolAdmin' ||
    currentUser?.role === 'DepartmentAdmin'
  const pendingRequest = currentUser
    ? pendingJoinRequests.find((req) => req.userId === currentUser.id) || null
    : null
  const waitlistIndex = currentUser
    ? waitlist.findIndex((entry) => entry.userId === currentUser.id)
    : -1
  const myWaitlistEntry = waitlistIndex >= 0 ? waitlist[waitlistIndex] : null

  const holdingCount = waitlist.filter(
    (entry) => entry.status === WAITLIST_STATUS.HOLDING,
  ).length
  const openUnreservedSlots = Math.max(
    0,
    room.maxMembers - members.length - holdingCount,
  )
  const isEffectivelyFull =
    room.status === ROOM_STATUS.FULL || openUnreservedSlots === 0

  // Phân quyền xem danh sách thành viên & Waitlist khớp Backend (NFR-SEC-04)
  const canViewMembers = isMember || isAdmin
  const canViewWaitlistEntries = isMember || waitlistIndex >= 0

  // Không trả joinCode ra UI để tránh lộ mã mời phòng Private
  const safeRoom = { ...room }
  delete safeRoom.joinCode

  const sanitizedMembers = canViewMembers
    ? members.map((member) => ({
        id: member.id,
        userId: member.userId || member.id,
        fullName: member.fullName,
        avatarUrl: member.avatarUrl || null,
        groupRole: member.groupRole || 'Member',
        role: member.role || formatGroupRoleLabel(member.groupRole),
        departmentName: member.departmentName || room.faculty || null,
        major: member.major || room.major || null,
        joinedAt: member.joinedAt || null,
      }))
    : []

  const sanitizedWaitlist = canViewWaitlistEntries
    ? waitlist.map((entry, idx) => ({
        id: entry.id,
        requestId: entry.id,
        userId: entry.userId,
        fullName: entry.fullName,
        waitlistPosition: idx + 1,
        status: entry.status,
        isInvited: entry.status === WAITLIST_STATUS.HOLDING,
        holdExpiresAt: entry.holdExpiresAt || null,
        joinedAt: entry.joinedAt || null,
      }))
    : []

  return {
    room: {
      ...safeRoom,
      members: sanitizedMembers,
      currentMembers: members.length,
      holdingSlotsCount: holdingCount,
      openUnreservedSlots,
      isEffectivelyFull,
    },
    currentUser,
    isAuthenticated,
    membersAccess: {
      canViewMembers,
      accessNotice: canViewMembers
        ? ''
        : isAuthenticated
          ? 'Chỉ thành viên đang hoạt động của phòng mới có quyền xem danh sách thành viên chi tiết.'
          : 'Đăng nhập và tham gia phòng để xem danh sách thành viên chi tiết.',
    },
    membership: {
      isMember,
      groupRole: myMember?.groupRole || null,
      hasPendingRequest: Boolean(pendingRequest),
      pendingRequest,
    },
    waitlistInfo: {
      entries: sanitizedWaitlist,
      canViewEntries: canViewWaitlistEntries,
      accessNotice: canViewWaitlistEntries
        ? ''
        : 'Chi tiết thứ tự hàng chờ chỉ hiển thị cho thành viên phòng hoặc sinh viên đang trong danh sách chờ.',
      count: waitlist.length,
      maxSize: MAX_WAITLIST_SIZE,
      isFull: waitlist.length >= MAX_WAITLIST_SIZE,
      isUserInWaitlist: waitlistIndex >= 0,
      userPosition: waitlistIndex >= 0 ? waitlistIndex + 1 : null,
      userEntry: myWaitlistEntry
        ? {
            id: myWaitlistEntry.id,
            userId: myWaitlistEntry.userId,
            fullName: myWaitlistEntry.fullName,
            status: myWaitlistEntry.status,
            holdExpiresAt: myWaitlistEntry.holdExpiresAt || null,
          }
        : null,
      isUserHoldingSlot: myWaitlistEntry?.status === WAITLIST_STATUS.HOLDING,
      holdExpiresAt: myWaitlistEntry?.holdExpiresAt || null,
    },
    groupLimit: computeMockGroupLimitState(roomsMap, currentUser),
  }
}

export function getPendingCreatedRooms() {
  if (!USE_MOCK_API || typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CREATED_ROOMS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function savePendingCreatedRoom(room) {
  if (!USE_MOCK_API || typeof window === 'undefined') return
  try {
    const existing = getPendingCreatedRooms()
    const next = [room, ...existing]
    window.localStorage.setItem(CREATED_ROOMS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Bỏ qua nếu localStorage bị giới hạn quyền ghi
  }
}

export function getAvailableFilterOptions() {
  if (!USE_MOCK_API) {
    return {
      subjects: [...SUBJECT_SUGGESTIONS].sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
      faculties: FACULTY_OPTIONS,
      majorsByFaculty: MAJORS_BY_FACULTY,
      allMajors: ALL_MAJORS,
    }
  }

  const roomsMap = getAllReconciledRoomsMap()
  const activeRooms = Object.values(roomsMap).filter(
    (room) =>
      room.status === ROOM_STATUS.ACTIVE &&
      room.currentMembers < room.maxMembers,
  )

  const subjects = Array.from(
    new Set(activeRooms.map((room) => room.subject)),
  ).sort((a, b) => a.localeCompare(b, 'vi'))

  const faculties = Array.from(
    new Set([...FACULTY_OPTIONS, ...activeRooms.map((room) => room.faculty)]),
  )

  return {
    subjects,
    faculties,
    majorsByFaculty: MAJORS_BY_FACULTY,
    allMajors: ALL_MAJORS,
  }
}

// ============================================================================
// PUBLIC API CHO CÁC TRANG PHÒNG HỌC (THẬT 100% KHI VITE_USE_MOCK_API !== 'true')
// ============================================================================

/**
 * Tìm kiếm và lọc danh sách phòng học đang hoạt động & còn chỗ.
 * API thật: GET /api/study-groups?q=...&subject_name=...&department_id=...&major=...&privacy=...&page=...&limit=...
 */
export async function searchRooms(filters = {}) {
  const {
    keyword = '',
    subject = '',
    faculty = '',
    departmentId = '',
    major = '',
    privacy = 'all',
    page = 1,
    limit = 50,
  } = filters

  if (!USE_MOCK_API) {
    try {
      const resolvedDepartmentId = isValidUuid(departmentId)
        ? departmentId.trim()
        : isValidUuid(faculty)
          ? faculty.trim()
          : undefined

      const payload = await requestRoomApi('/api/study-groups', {
        method: 'GET',
        sendAuth: false,
        query: {
          q: keyword.trim() || undefined,
          subject_name: subject.trim() || undefined,
          department_id: resolvedDepartmentId,
          major: major.trim() || undefined,
          privacy: privacy && privacy !== 'all' ? privacy : undefined,
          page,
          limit,
        },
      })

      const rawItems = Array.isArray(payload?.data?.items)
        ? payload.data.items
        : []
      const rooms = rawItems.map(normalizeBackendGroup)
      const total = Number(payload?.data?.pagination?.total ?? rooms.length)

      return {
        success: true,
        data: {
          rooms,
          total,
          totalActiveAvailable: total,
          hiddenFullCount: 0,
        },
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể tải danh sách phòng học.')
    }
  }

  // Chế độ Mock (VITE_USE_MOCK_API === 'true')
  await new Promise((resolve) => setTimeout(resolve, 160))

  const normalizedKeyword = normalizeText(keyword)
  const allRooms = Object.values(getAllReconciledRoomsMap())

  // BR-07 / FR-GROUP-10 / OPEN-03: chỉ hiển thị phòng Active và còn chỗ chưa giữ (ẩn phòng Full & Pending Approval)
  const visibleActiveRooms = allRooms.filter((room) => {
    const holdingCount = (room.waitlist || []).filter(
      (entry) => entry.status === WAITLIST_STATUS.HOLDING,
    ).length
    const hasOpenSlot = room.currentMembers + holdingCount < room.maxMembers
    return room.status === ROOM_STATUS.ACTIVE && hasOpenSlot
  })

  const filteredRooms = visibleActiveRooms.filter((room) => {
    if (subject && room.subject !== subject) return false
    if (faculty && room.faculty !== faculty) return false
    if (major && room.major !== major) return false
    if (privacy && privacy !== 'all' && room.privacy !== privacy) return false

    if (normalizedKeyword) {
      const searchable = normalizeText(
        `${room.name} ${room.subject} ${room.faculty} ${room.major} ${room.description} ${room.leaderName}`,
      )
      if (!searchable.includes(normalizedKeyword)) return false
    }

    return true
  })

  const hiddenFullCount = allRooms.filter(
    (room) =>
      room.status === ROOM_STATUS.FULL ||
      room.currentMembers >= room.maxMembers,
  ).length

  return {
    success: true,
    data: {
      rooms: filteredRooms.map((item) => {
        const clean = { ...item }
        delete clean.joinCode
        return clean
      }),
      total: filteredRooms.length,
      totalActiveAvailable: visibleActiveRooms.length,
      hiddenFullCount,
    },
  }
}

/**
 * Tạo yêu cầu lập phòng học mới (mặc định Pending Approval theo BR-05 / FR-GROUP-03).
 * API thật: POST /api/study-groups (bắt buộc JWT — NFR-SEC-02).
 */
export async function createRoom(payload) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập bằng tài khoản sinh viên trước khi gửi yêu cầu tạo phòng học.',
    )
  }

  const isPrivate = payload.privacy === ROOM_PRIVACY.PRIVATE
  const trimmedInviteCode = isPrivate
    ? (payload.inviteCode ?? payload.joinCode ?? '').trim()
    : ''

  if (!USE_MOCK_API) {
    try {
      const departmentId = isValidUuid(payload.departmentId)
        ? payload.departmentId.trim()
        : null
      const descriptionText = (payload.description || '').trim()

      const apiRes = await requestRoomApi('/api/study-groups', {
        method: 'POST',
        sendAuth: true,
        body: {
          name: payload.name.trim(),
          description: descriptionText,
          subject_name: payload.subject.trim(),
          group_type: (payload.groupType || 'Học nhóm').trim(),
          department_id: departmentId,
          major: payload.major?.trim() || null,
          purpose: descriptionText,
          purpose_committed: Boolean(payload.purposeCommitted),
          privacy: isPrivate ? ROOM_PRIVACY.PRIVATE : ROOM_PRIVACY.PUBLIC,
          invite_code: isPrivate ? trimmedInviteCode || null : null,
          max_members: Number(payload.maxMembers),
          require_approval: isPrivate ? Boolean(payload.requireApproval) : false,
        },
      })

      const created = apiRes?.data || {}
      return {
        success: true,
        message:
          apiRes?.message ||
          'Yêu cầu tạo phòng học đã được ghi nhận và đang ở trạng thái Pending Approval (Chờ Admin duyệt).',
        data: {
          id: created.groupId,
          groupId: created.groupId,
          name: created.name || payload.name.trim(),
          subject: payload.subject.trim(),
          faculty: payload.faculty?.trim() || 'Chưa phân khoa',
          major: payload.major?.trim() || '',
          privacy: created.privacy || (isPrivate ? ROOM_PRIVACY.PRIVATE : ROOM_PRIVACY.PUBLIC),
          maxMembers: Number(created.maxMembers ?? payload.maxMembers),
          waitlistLimit: Number(created.waitlistLimit ?? MAX_WAITLIST_SIZE),
          currentMembers: 1,
          description: descriptionText,
          requireApproval: isPrivate ? Boolean(payload.requireApproval) : false,
          hasJoinCode: isPrivate && Boolean(trimmedInviteCode),
          purposeCommitted: Boolean(payload.purposeCommitted),
          status: created.status || ROOM_STATUS.PENDING_APPROVAL,
          leaderName: currentUser.fullName,
          createdAt: created.createdAt || new Date().toISOString(),
        },
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể gửi yêu cầu tạo phòng học.')
    }
  }

  // Chế độ Mock (VITE_USE_MOCK_API === 'true')
  await new Promise((resolve) => setTimeout(resolve, 350))

  const createdRoom = {
    id: `room-pending-${Date.now()}`,
    name: payload.name.trim(),
    subject: payload.subject.trim(),
    faculty: payload.faculty.trim(),
    major: payload.major.trim(),
    privacy: isPrivate ? ROOM_PRIVACY.PRIVATE : ROOM_PRIVACY.PUBLIC,
    maxMembers: Number(payload.maxMembers),
    currentMembers: 1,
    description: payload.description.trim(),
    requireApproval: isPrivate ? Boolean(payload.requireApproval) : false,
    hasJoinCode: Boolean(trimmedInviteCode),
    joinCode: trimmedInviteCode.toUpperCase(),
    purposeCommitted: Boolean(payload.purposeCommitted),
    status: ROOM_STATUS.PENDING_APPROVAL,
    leaderName: currentUser.fullName,
    createdAt: new Date().toISOString(),
  }

  savePendingCreatedRoom(createdRoom)

  return {
    success: true,
    message:
      'Yêu cầu tạo phòng học đã được ghi nhận và đang ở trạng thái Pending Approval (Chờ Admin duyệt).',
    data: {
      ...createdRoom,
      joinCode: undefined,
    },
  }
}

/**
 * Lấy chi tiết phòng học theo ID — hỗ trợ mở phòng Full qua link trực tiếp (OPEN-03),
 * phân quyền gọi GET .../members và GET .../waitlist theo viewerContext (NFR-SEC-04).
 * API thật:
 * - GET /api/study-groups/{group_id} (Optional JWT)
 * - GET /api/study-groups/{group_id}/members (chỉ gọi khi là thành viên hoặc Admin)
 * - GET /api/study-groups/{group_id}/waitlist (chỉ gọi khi là thành viên hoặc người trong Waitlist)
 * - GET /api/study-groups/me (chỉ gọi khi đã đăng nhập để lấy hạn mức < 10 nhóm BR-03 / AC-03)
 */
export async function getRoomById(roomId) {
  const currentUser = getAuthenticatedUser()

  if (!USE_MOCK_API) {
    if (!isValidUuid(roomId)) {
      return {
        success: false,
        status: 404,
        code: 'GROUP_NOT_FOUND',
        message: 'Không tìm thấy phòng học này hoặc đường dẫn không hợp lệ.',
      }
    }

    let detailPayload
    let activeUser = currentUser

    try {
      detailPayload = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}`,
        {
          method: 'GET',
          sendAuth: Boolean(activeUser),
        },
      )
    } catch (error) {
      // Nếu token cũ hết hạn (401) khi xem GET công khai (Optional JWT), thử tải lại với tư cách khách
      if (error instanceof ApiError && error.status === 401 && activeUser) {
        activeUser = null
        try {
          detailPayload = await requestRoomApi(
            `/api/study-groups/${encodeId(roomId)}`,
            { method: 'GET', sendAuth: false },
          )
        } catch (guestError) {
          return mapApiErrorResult(
            guestError,
            'Không thể tải thông tin phòng học.',
          )
        }
      } else {
        return mapApiErrorResult(error, 'Không thể tải thông tin phòng học.')
      }
    }

    const room = normalizeBackendGroup(detailPayload?.data || {})
    const viewerContext = room.viewerContext || null
    const isAuthenticated = Boolean(activeUser)
    const isAdmin =
      activeUser?.role === 'SchoolAdmin' ||
      activeUser?.role === 'DepartmentAdmin'
    const isMember = Boolean(viewerContext?.isMember)
    const isWaitlisted = viewerContext?.joinRequestStatus === 'Waitlisted'
    const hasPendingRequest = viewerContext?.joinRequestStatus === 'Pending'
    const isAccessibleStatus =
      room.status === ROOM_STATUS.ACTIVE || room.status === ROOM_STATUS.FULL

    // NFR-SEC-04: Không gọi bừa /members hay /waitlist nếu người xem chưa đủ quyền
    const shouldFetchMembers =
      isAuthenticated && ((isMember && isAccessibleStatus) || isAdmin)
    const shouldFetchWaitlist =
      isAuthenticated && isAccessibleStatus && (isMember || isWaitlisted)

    const [membersOutcome, waitlistOutcome, myGroupsOutcome] =
      await Promise.all([
        shouldFetchMembers
          ? getRoomMembers(roomId)
              .then((data) => ({ ok: true, data }))
              .catch((error) => ({ ok: false, error }))
          : Promise.resolve({ ok: false, skipped: true }),
        shouldFetchWaitlist
          ? getRoomWaitlist(roomId)
              .then((data) => ({ ok: true, data }))
              .catch((error) => ({ ok: false, error }))
          : Promise.resolve({ ok: false, skipped: true }),
        isAuthenticated
          ? getMyStudyGroups()
              .then((data) => ({ ok: true, data }))
              .catch((error) => ({ ok: false, error }))
          : Promise.resolve({ ok: false, skipped: true }),
      ])

    let members = []
    let canViewMembers = false
    let membersAccessNotice = ''

    if (membersOutcome.ok) {
      members = membersOutcome.data.items
      canViewMembers = true
    } else if (membersOutcome.skipped) {
      membersAccessNotice = isAuthenticated
        ? 'Chỉ thành viên đang hoạt động của phòng mới có quyền xem danh sách thành viên chi tiết.'
        : 'Đăng nhập và tham gia phòng để xem danh sách thành viên chi tiết.'
    } else {
      const errResult = mapApiErrorResult(
        membersOutcome.error,
        'Bạn không có quyền xem danh sách thành viên phòng này.',
      )
      membersAccessNotice = errResult.message
    }

    // Lấy tên Trưởng nhóm từ danh sách thành viên nếu được phép xem
    const leaderMember = members.find((item) => item.groupRole === 'Leader')
    const resolvedLeaderName = leaderMember?.fullName || room.leaderName || ''

    let waitlistEntries = []
    let canViewWaitlistEntries = false
    let waitlistAccessNotice = ''

    if (waitlistOutcome.ok) {
      waitlistEntries = waitlistOutcome.data
      canViewWaitlistEntries = true
    } else if (waitlistOutcome.skipped) {
      waitlistAccessNotice =
        'Chi tiết thứ tự hàng chờ chỉ hiển thị cho thành viên phòng hoặc sinh viên đang trong danh sách chờ.'
    } else {
      const errResult = mapApiErrorResult(
        waitlistOutcome.error,
        'Bạn không có quyền xem chi tiết danh sách chờ của phòng này.',
      )
      waitlistAccessNotice = errResult.message
    }

    const nowMs = Date.now()
    const myWaitlistEntry = activeUser
      ? waitlistEntries.find((entry) => entry.userId === activeUser.id) || null
      : null
    const holdExpiresAt =
      viewerContext?.offerExpiresAt || myWaitlistEntry?.holdExpiresAt || null
    const isUserHoldingSlot = Boolean(
      (viewerContext?.isInvited || myWaitlistEntry?.isInvited) &&
        holdExpiresAt &&
        new Date(holdExpiresAt).getTime() > nowMs,
    )

    const holdingSlotsCount = canViewWaitlistEntries
      ? waitlistEntries.filter(
          (entry) =>
            entry.status === WAITLIST_STATUS.HOLDING &&
            entry.holdExpiresAt &&
            new Date(entry.holdExpiresAt).getTime() > nowMs,
        ).length
      : isUserHoldingSlot
        ? 1
        : 0

    const waitlistCount = canViewWaitlistEntries
      ? waitlistEntries.length
      : room.waitlistCount
    const waitlistMaxSize = room.waitlistLimit || MAX_WAITLIST_SIZE
    const openUnreservedSlots =
      room.status === ROOM_STATUS.FULL
        ? 0
        : Math.max(0, room.maxMembers - room.currentMembers - holdingSlotsCount)
    const isEffectivelyFull =
      room.status === ROOM_STATUS.FULL || openUnreservedSlots === 0

    const groupLimit =
      myGroupsOutcome.ok && myGroupsOutcome.data
        ? {
            joinedCount: Number(myGroupsOutcome.data.activeGroupCount ?? 0),
            maxGroups: Number(
              myGroupsOutcome.data.maxActiveGroups ?? MAX_JOINED_GROUPS,
            ),
            isAtLimit:
              Number(myGroupsOutcome.data.activeGroupCount ?? 0) >=
              Number(myGroupsOutcome.data.maxActiveGroups ?? MAX_JOINED_GROUPS),
            simulateGroupLimitReached: false,
          }
        : null

    return {
      success: true,
      data: {
        room: {
          ...room,
          leaderName: resolvedLeaderName,
          members,
          holdingSlotsCount,
          openUnreservedSlots,
          isEffectivelyFull,
        },
        currentUser: activeUser,
        isAuthenticated,
        membersAccess: {
          canViewMembers,
          accessNotice: membersAccessNotice,
        },
        membership: {
          isMember,
          groupRole: viewerContext?.groupRole || null,
          hasPendingRequest,
          pendingRequest: hasPendingRequest ? { status: 'Pending' } : null,
        },
        waitlistInfo: {
          entries: waitlistEntries,
          canViewEntries: canViewWaitlistEntries,
          accessNotice: waitlistAccessNotice,
          count: waitlistCount,
          maxSize: waitlistMaxSize,
          isFull: waitlistCount >= waitlistMaxSize,
          isUserInWaitlist: isWaitlisted,
          userPosition:
            viewerContext?.waitlistPosition ??
            myWaitlistEntry?.waitlistPosition ??
            null,
          userEntry: myWaitlistEntry,
          isUserHoldingSlot,
          holdExpiresAt,
        },
        groupLimit,
      },
    }
  }

  // Chế độ Mock (VITE_USE_MOCK_API === 'true')
  await new Promise((resolve) => setTimeout(resolve, 140))

  const roomsMap = getAllReconciledRoomsMap()
  let targetRoom = roomsMap[roomId]

  if (!targetRoom) {
    const pendingRoom = getPendingCreatedRooms().find(
      (item) => item.id === roomId,
    )
    if (pendingRoom) {
      targetRoom = {
        ...pendingRoom,
        members: currentUser
          ? [
              {
                id: currentUser.id,
                userId: currentUser.id,
                fullName: pendingRoom.leaderName || currentUser.fullName,
                groupRole: 'Leader',
                role: 'Trưởng nhóm dự kiến',
                departmentName: pendingRoom.faculty,
                major: pendingRoom.major,
                joinedAt: pendingRoom.createdAt,
              },
            ]
          : [],
        waitlist: [],
        pendingJoinRequests: [],
      }
    }
  }

  if (!targetRoom) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học này hoặc đường dẫn không hợp lệ.',
    }
  }

  return {
    success: true,
    data: buildMockRoomDetailPayload(targetRoom, roomsMap, currentUser),
  }
}

/**
 * Tham gia phòng học còn chỗ (kiểm tra giới hạn < 10 nhóm theo BR-03 / AC-03, hỗ trợ Public & Private).
 * API thật:
 * - POST /api/study-groups/{group_id}/join-requests (khi phòng bật duyệt thành viên)
 * - POST /api/study-groups/{group_id}/join (khi phòng vào trực tiếp)
 */
export async function joinRoom(roomId, options = {}) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để tham gia phòng học.',
    )
  }

  const providedInviteCode = (
    options.inviteCode ??
    options.joinCode ??
    ''
  ).trim()

  if (!USE_MOCK_API) {
    try {
      const useJoinRequestsEndpoint =
        options.mode === 'request' || Boolean(options.requireApproval)
      const endpoint = useJoinRequestsEndpoint
        ? `/api/study-groups/${encodeId(roomId)}/join-requests`
        : `/api/study-groups/${encodeId(roomId)}/join`

      const apiRes = await requestRoomApi(endpoint, {
        method: 'POST',
        sendAuth: true,
        body: providedInviteCode ? { inviteCode: providedInviteCode } : {},
      })

      const refreshed = await getRoomById(roomId)
      const outcome = apiRes?.data?.joinOutcome || apiRes?.data?.result || ''

      return {
        success: true,
        pendingApproval:
          outcome === 'PENDING_APPROVAL' || outcome === 'Pending',
        message: apiRes?.message || 'Thao tác tham gia phòng học thành công.',
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể tham gia phòng học.')
    }
  }

  // Chế độ Mock (VITE_USE_MOCK_API === 'true')
  await new Promise((resolve) => setTimeout(resolve, 200))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  if (room.status !== ROOM_STATUS.ACTIVE && room.status !== ROOM_STATUS.FULL) {
    return {
      success: false,
      status: 409,
      code: 'GROUP_NOT_JOINABLE',
      message: 'Phòng học hiện không ở trạng thái cho phép tham gia.',
    }
  }

  if (room.members.some((member) => member.id === currentUser.id)) {
    return {
      success: false,
      status: 409,
      code: 'ALREADY_MEMBER',
      message: 'Bạn đã là thành viên của phòng học này.',
    }
  }

  const groupLimit = computeMockGroupLimitState(roomsMap, currentUser)
  if (groupLimit?.isAtLimit) {
    return {
      success: false,
      status: 409,
      code: 'MAX_GROUPS_REACHED',
      message: `Bạn đã tham gia ${groupLimit.joinedCount}/${MAX_JOINED_GROUPS} nhóm học (giới hạn < 10 nhóm — BR-03 / AC-03). Vui lòng rời bớt nhóm trước khi tham gia phòng mới.`,
    }
  }

  const holdingCount = room.waitlist.filter(
    (entry) => entry.status === WAITLIST_STATUS.HOLDING,
  ).length
  const openUnreservedSlots = Math.max(
    0,
    room.maxMembers - room.members.length - holdingCount,
  )

  if (openUnreservedSlots <= 0) {
    return {
      success: false,
      status: 409,
      code: 'GROUP_FULL_USE_WAITLIST',
      message:
        'Phòng đã đủ sĩ số (hoặc suất trống đang được giữ cho hàng chờ). Bạn có thể đăng ký vào Danh sách chờ (Waitlist).',
    }
  }

  // Phòng Riêng tư: xác thực mã mời trước, sau đó kiểm tra requireApproval (giống Backend)
  if (room.privacy === ROOM_PRIVACY.PRIVATE) {
    const expectedCode = (room.joinCode || '').trim().toUpperCase()
    if (expectedCode) {
      if (!providedInviteCode) {
        return {
          success: false,
          status: 403,
          code: 'INVALID_INVITE_CODE',
          message: 'Vui lòng nhập mã mời (Invite Code) của phòng riêng tư.',
        }
      }
      if (providedInviteCode.toUpperCase() !== expectedCode) {
        return {
          success: false,
          status: 403,
          code: 'INVALID_INVITE_CODE',
          message:
            'Mã mời phòng riêng tư không chính xác. Vui lòng kiểm tra lại với Trưởng nhóm.',
        }
      }
    }

    if (room.requireApproval) {
      const alreadyRequested = room.pendingJoinRequests.some(
        (req) => req.userId === currentUser.id,
      )
      if (alreadyRequested) {
        return {
          success: false,
          status: 409,
          code: 'JOIN_REQUEST_EXISTS',
          message:
            'Bạn đã gửi yêu cầu tham gia phòng này và đang chờ Trưởng nhóm duyệt.',
        }
      }

      const nextRoom = {
        ...room,
        pendingJoinRequests: [
          ...room.pendingJoinRequests,
          {
            userId: currentUser.id,
            fullName: currentUser.fullName,
            requestedAt: new Date().toISOString(),
          },
        ],
      }

      roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
      saveRoomsStateMap(roomsMap)

      return {
        success: true,
        pendingApproval: true,
        message:
          'Đã gửi yêu cầu tham gia thành công. Trưởng nhóm sẽ xem xét phê duyệt.',
        data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
      }
    }
  }

  const nextRoom = {
    ...room,
    members: [
      ...room.members,
      {
        id: currentUser.id,
        userId: currentUser.id,
        fullName: currentUser.fullName,
        groupRole: 'Member',
        role: 'Thành viên',
        departmentName: room.faculty,
        major: room.major,
        joinedAt: new Date().toISOString(),
      },
    ],
    pendingJoinRequests: room.pendingJoinRequests.filter(
      (req) => req.userId !== currentUser.id,
    ),
    waitlist: room.waitlist.filter((entry) => entry.userId !== currentUser.id),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message: 'Tham gia phòng học thành công! Chào mừng bạn đến với nhóm.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Hủy yêu cầu tham gia đang chờ duyệt ở phòng học.
 * API thật: DELETE /api/study-groups/{group_id}/join-requests/me
 */
export async function cancelJoinRequest(roomId) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để hủy yêu cầu tham gia.',
    )
  }

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/join-requests/me`,
        {
          method: 'DELETE',
          sendAuth: true,
        },
      )
      const refreshed = await getRoomById(roomId)
      return {
        success: true,
        message: apiRes?.message || 'Đã hủy yêu cầu tham gia phòng học.',
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể hủy yêu cầu tham gia.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 150))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  const nextRoom = {
    ...room,
    pendingJoinRequests: room.pendingJoinRequests.filter(
      (req) => req.userId !== currentUser.id,
    ),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message: 'Đã hủy yêu cầu tham gia phòng học.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Rời khỏi phòng học hiện tại. Nếu phòng có người trong Waitlist, tự động kích hoạt giữ chỗ 24h cho vị trí #1 (OPEN-02).
 * API thật: POST /api/study-groups/{group_id}/leave
 */
export async function leaveRoom(roomId, options = {}) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult('Vui lòng đăng nhập để rời phòng học.')
  }

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/leave`,
        {
          method: 'POST',
          sendAuth: true,
          body: options?.successorId
            ? { successorId: options.successorId }
            : undefined,
        },
      )

      const refreshed = await getRoomById(roomId)
      if (refreshed?.success && refreshed?.data) {
        return {
          success: true,
          message: apiRes?.message || 'Bạn đã rời khỏi phòng học thành công.',
          leaveResult: apiRes?.data || null,
          data: refreshed.data,
        }
      }

      if (apiRes?.data?.groupStatus === ROOM_STATUS.ARCHIVED) {
        return {
          success: true,
          archivedAfterLeave: true,
          message:
            'Bạn là thành viên cuối cùng rời phòng. Phòng học đã tự động chuyển sang trạng thái Lưu trữ (Archived).',
          leaveResult: apiRes.data,
          data: null,
        }
      }

      return {
        success: true,
        message: apiRes?.message || 'Bạn đã rời khỏi phòng học thành công.',
        leaveResult: apiRes?.data || null,
        data: null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể rời phòng học.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 180))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  const isMember = room.members.some((member) => member.id === currentUser.id)
  if (!isMember) {
    return {
      success: false,
      status: 403,
      code: 'NOT_GROUP_MEMBER',
      message: 'Bạn hiện không phải là thành viên của phòng này.',
    }
  }

  const nextRoom = {
    ...room,
    members: room.members.filter((member) => member.id !== currentUser.id),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message: 'Bạn đã rời khỏi phòng học thành công.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Đăng ký vào Danh sách chờ (Waitlist tối đa 5 người theo OPEN-02, giới hạn < 10 nhóm theo BR-03 / AC-03).
 * Hỗ trợ gửi { inviteCode } khi đăng ký Waitlist vào phòng Private đã đầy.
 * API thật: POST /api/study-groups/{group_id}/waitlist
 */
export async function joinWaitlist(roomId, options = {}) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để đăng ký vào Danh sách chờ.',
    )
  }

  const providedInviteCode = (
    options?.inviteCode ??
    options?.joinCode ??
    ''
  ).trim()

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/waitlist`,
        {
          method: 'POST',
          sendAuth: true,
          body: providedInviteCode ? { inviteCode: providedInviteCode } : {},
        },
      )

      const refreshed = await getRoomById(roomId)
      const pos = apiRes?.data?.waitlistPosition
      const limit = apiRes?.data?.waitlistLimit || MAX_WAITLIST_SIZE
      const message = pos
        ? `Đăng ký Danh sách chờ thành công! Bạn đang ở vị trí #${pos}/${limit}.`
        : apiRes?.message || 'Đăng ký vào danh sách chờ thành công.'

      return {
        success: true,
        message,
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể đăng ký vào Danh sách chờ.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 180))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  if (room.members.some((member) => member.id === currentUser.id)) {
    return {
      success: false,
      status: 409,
      code: 'ALREADY_MEMBER',
      message: 'Bạn đã là thành viên trong phòng này.',
    }
  }

  if (room.waitlist.some((entry) => entry.userId === currentUser.id)) {
    return {
      success: false,
      status: 409,
      code: 'JOIN_REQUEST_EXISTS',
      message: 'Bạn đã có tên trong danh sách chờ của phòng này.',
    }
  }

  if (room.privacy === ROOM_PRIVACY.PRIVATE) {
    const expectedCode = (room.joinCode || '').trim().toUpperCase()
    if (
      expectedCode &&
      (!providedInviteCode ||
        providedInviteCode.toUpperCase() !== expectedCode)
    ) {
      return {
        success: false,
        status: 403,
        code: 'INVALID_INVITE_CODE',
        message:
          'Mã mời phòng riêng tư không chính xác. Vui lòng kiểm tra lại với Trưởng nhóm.',
      }
    }
  }

  const groupLimit = computeMockGroupLimitState(roomsMap, currentUser)
  if (groupLimit?.isAtLimit) {
    return {
      success: false,
      status: 409,
      code: 'MAX_GROUPS_REACHED',
      message: `Bạn đã tham gia ${groupLimit.joinedCount}/${MAX_JOINED_GROUPS} nhóm học (giới hạn < 10 nhóm — BR-03 / AC-03), nên không thể đăng ký thêm vào Danh sách chờ.`,
    }
  }

  if (room.waitlist.length >= MAX_WAITLIST_SIZE) {
    return {
      success: false,
      status: 409,
      code: 'WAITLIST_FULL',
      message: `Danh sách chờ đã đủ tối đa ${MAX_WAITLIST_SIZE}/${MAX_WAITLIST_SIZE} người (OPEN-02).`,
    }
  }

  const holdingCount = room.waitlist.filter(
    (entry) => entry.status === WAITLIST_STATUS.HOLDING,
  ).length
  const openUnreservedSlots = Math.max(
    0,
    room.maxMembers - room.members.length - holdingCount,
  )

  if (openUnreservedSlots > 0 && room.status === ROOM_STATUS.ACTIVE) {
    return {
      success: false,
      status: 409,
      code: 'GROUP_NOT_FULL',
      message:
        'Phòng hiện vẫn còn chỗ trống, bạn có thể tham gia phòng trực tiếp.',
    }
  }

  const nextEntry = {
    id: `wl-${Date.now()}`,
    userId: currentUser.id,
    fullName: currentUser.fullName,
    joinedAt: new Date().toISOString(),
    status: WAITLIST_STATUS.WAITING,
    isInvited: false,
    holdExpiresAt: null,
  }

  const nextRoom = {
    ...room,
    waitlist: [...room.waitlist, nextEntry],
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  const position =
    roomsMap[roomId].waitlist.findIndex(
      (entry) => entry.userId === currentUser.id,
    ) + 1

  return {
    success: true,
    message: `Đăng ký Danh sách chờ thành công! Bạn đang ở vị trí #${position}/${MAX_WAITLIST_SIZE}.`,
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Rời khỏi Danh sách chờ (Hủy chờ).
 * API thật: DELETE /api/study-groups/{group_id}/join-requests/me (Backend hỗ trợ hủy cả Pending và Waitlisted).
 */
export async function leaveWaitlist(roomId) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để hủy đăng ký khỏi Danh sách chờ.',
    )
  }

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/join-requests/me`,
        {
          method: 'DELETE',
          sendAuth: true,
        },
      )
      const refreshed = await getRoomById(roomId)
      return {
        success: true,
        message: apiRes?.message || 'Đã hủy đăng ký khỏi Danh sách chờ.',
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể hủy đăng ký Danh sách chờ.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 160))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  const exists = room.waitlist.some((entry) => entry.userId === currentUser.id)
  if (!exists) {
    return {
      success: false,
      status: 404,
      code: 'JOIN_REQUEST_NOT_FOUND',
      message: 'Bạn không nằm trong danh sách chờ của phòng này.',
    }
  }

  const nextRoom = {
    ...room,
    waitlist: room.waitlist.filter((entry) => entry.userId !== currentUser.id),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message: 'Đã hủy đăng ký khỏi Danh sách chờ.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Xác nhận vào phòng trong thời hạn giữ chỗ 24 giờ (OPEN-02).
 * API thật: POST /api/study-groups/{group_id}/waitlist/accept
 */
export async function confirmWaitlistSlot(roomId) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để xác nhận suất giữ chỗ 24 giờ.',
    )
  }

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/waitlist/accept`,
        {
          method: 'POST',
          sendAuth: true,
        },
      )
      const refreshed = await getRoomById(roomId)
      return {
        success: true,
        message:
          apiRes?.message ||
          'Xác nhận suất giữ chỗ thành công! Bạn đã chính thức trở thành thành viên của phòng.',
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể xác nhận suất giữ chỗ 24 giờ.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 200))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  const entry = room.waitlist.find((item) => item.userId === currentUser.id)
  if (!entry || entry.status !== WAITLIST_STATUS.HOLDING) {
    return {
      success: false,
      status: 403,
      code: 'NO_ACTIVE_WAITLIST_OFFER',
      message:
        'Suất giữ chỗ 24 giờ của bạn chưa được kích hoạt hoặc đã hết hạn.',
    }
  }

  const groupLimit = computeMockGroupLimitState(roomsMap, currentUser)
  if (groupLimit?.isAtLimit) {
    return {
      success: false,
      status: 409,
      code: 'MAX_GROUPS_REACHED',
      message: `Bạn đã đạt giới hạn ${groupLimit.joinedCount}/${MAX_JOINED_GROUPS} nhóm (BR-03 / AC-03). Vui lòng rời ít nhất 1 nhóm trước khi xác nhận vào phòng.`,
    }
  }

  const nextRoom = {
    ...room,
    members: [
      ...room.members,
      {
        id: currentUser.id,
        userId: currentUser.id,
        fullName: currentUser.fullName,
        groupRole: 'Member',
        role: 'Thành viên',
        departmentName: room.faculty,
        major: room.major,
        joinedAt: new Date().toISOString(),
      },
    ],
    waitlist: room.waitlist.filter((item) => item.userId !== currentUser.id),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message:
      'Xác nhận suất giữ chỗ thành công! Bạn đã chính thức trở thành thành viên của phòng.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

/**
 * Từ chối suất giữ chỗ 24 giờ và nhường suất cho người tiếp theo trong hàng chờ (OPEN-02).
 * API thật: POST /api/study-groups/{group_id}/waitlist/decline
 */
export async function declineWaitlistSlot(roomId) {
  const currentUser = getAuthenticatedUser()
  if (!currentUser) {
    return buildAuthRequiredResult(
      'Vui lòng đăng nhập để phản hồi suất giữ chỗ 24 giờ.',
    )
  }

  if (!USE_MOCK_API) {
    try {
      const apiRes = await requestRoomApi(
        `/api/study-groups/${encodeId(roomId)}/waitlist/decline`,
        {
          method: 'POST',
          sendAuth: true,
        },
      )
      const refreshed = await getRoomById(roomId)
      const invitedNext = Boolean(apiRes?.data?.invitedNext)
      const fallbackMsg = invitedNext
        ? 'Bạn đã từ chối suất giữ chỗ. Hệ thống đã chuyển suất giữ chỗ 24 giờ cho sinh viên tiếp theo.'
        : 'Bạn đã từ chối suất giữ chỗ. Phòng hiện đã mở lại chỗ trống.'

      return {
        success: true,
        message: apiRes?.message || fallbackMsg,
        data: refreshed?.success ? refreshed.data : null,
      }
    } catch (error) {
      return mapApiErrorResult(error, 'Không thể từ chối suất giữ chỗ 24 giờ.')
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 180))

  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return {
      success: false,
      status: 404,
      code: 'GROUP_NOT_FOUND',
      message: 'Không tìm thấy phòng học.',
    }
  }

  const entry = room.waitlist.find((item) => item.userId === currentUser.id)
  if (!entry || entry.status !== WAITLIST_STATUS.HOLDING) {
    return {
      success: false,
      status: 403,
      code: 'NO_ACTIVE_WAITLIST_OFFER',
      message: 'Bạn hiện không có suất giữ chỗ 24 giờ để từ chối.',
    }
  }

  const nextRoom = {
    ...room,
    waitlist: room.waitlist.filter((item) => item.userId !== currentUser.id),
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  const nextHolder = roomsMap[roomId].waitlist.find(
    (item) => item.status === WAITLIST_STATUS.HOLDING,
  )

  return {
    success: true,
    message: nextHolder
      ? `Bạn đã từ chối suất giữ chỗ. Hệ thống đã tự động chuyển suất giữ chỗ 24h cho ${nextHolder.fullName}.`
      : 'Bạn đã từ chối suất giữ chỗ. Phòng hiện đã mở lại 1 chỗ trống.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

// ============================================================================
// CÔNG CỤ MÔ PHỎNG KIỂM THỬ (CHỈ HOẠT ĐỘNG KHI VITE_USE_MOCK_API === 'true')
// ============================================================================

export async function simulateMemberLeave(roomId, options = {}) {
  if (!USE_MOCK_API) {
    return {
      success: false,
      message: 'Công cụ mô phỏng chỉ khả dụng ở chế độ Mock (VITE_USE_MOCK_API=true).',
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 180))

  const currentUser = getAuthenticatedUser()
  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return { success: false, message: 'Không tìm thấy phòng học.' }
  }

  let nextMembers = [...room.members]
  let departedName = ''

  if (!options.promoteCurrentUser) {
    const removableIndex = [...room.members]
      .reverse()
      .findIndex(
        (member) =>
          member.groupRole !== 'Leader' &&
          member.role !== 'Trưởng nhóm' &&
          member.id !== currentUser?.id,
      )

    if (removableIndex !== -1) {
      const actualIndex = room.members.length - 1 - removableIndex
      departedName = nextMembers[actualIndex].fullName
      nextMembers.splice(actualIndex, 1)
    }
  }

  let nextWaitlist = [...room.waitlist]

  if (options.promoteCurrentUser) {
    if (!currentUser) {
      return buildAuthRequiredResult(
        'Vui lòng đăng nhập và đăng ký Danh sách chờ trước khi mô phỏng tới lượt giữ chỗ 24h.',
      )
    }
    const userIndex = nextWaitlist.findIndex(
      (entry) => entry.userId === currentUser.id,
    )
    if (userIndex === -1) {
      return {
        success: false,
        message:
          'Hãy đăng ký vào Danh sách chờ trước khi mô phỏng tới lượt giữ chỗ 24h.',
      }
    }

    const userEntry = {
      ...nextWaitlist[userIndex],
      status: WAITLIST_STATUS.WAITING,
      isInvited: false,
      holdExpiresAt: null,
    }
    const otherEntries = nextWaitlist
      .filter((entry) => entry.userId !== currentUser.id)
      .map((entry) => ({
        ...entry,
        status: WAITLIST_STATUS.WAITING,
        isInvited: false,
        holdExpiresAt: null,
      }))

    nextWaitlist = [userEntry, ...otherEntries]

    while (nextMembers.length >= room.maxMembers && nextMembers.length > 1) {
      const fallbackIndex = [...nextMembers]
        .reverse()
        .findIndex(
          (member) =>
            member.groupRole !== 'Leader' &&
            member.role !== 'Trưởng nhóm' &&
            member.id !== currentUser.id,
        )
      if (fallbackIndex === -1) break
      const realIndex = nextMembers.length - 1 - fallbackIndex
      departedName = departedName || nextMembers[realIndex].fullName
      nextMembers.splice(realIndex, 1)
    }
  } else if (!departedName) {
    return {
      success: false,
      message: 'Không còn thành viên mẫu nào để mô phỏng rời phòng.',
    }
  }

  const nextRoom = {
    ...room,
    members: nextMembers,
    waitlist: nextWaitlist,
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus(nextRoom)
  saveRoomsStateMap(roomsMap)

  const newHolders = roomsMap[roomId].waitlist.filter(
    (entry) => entry.status === WAITLIST_STATUS.HOLDING,
  )
  const isUserHolding = Boolean(
    currentUser &&
      newHolders.some((entry) => entry.userId === currentUser.id),
  )

  let message = departedName
    ? `Mô phỏng: ${departedName} vừa rời phòng.`
    : 'Đã cập nhật trạng thái hàng chờ.'

  if (isUserHolding) {
    message += ' Đã tới lượt bạn — suất giữ chỗ 24:00:00 đã được kích hoạt!'
  } else if (newHolders.length > 0) {
    message += ` Suất giữ chỗ 24h đã được cấp cho #1 (${newHolders[0].fullName}).`
  } else {
    message += ' Phòng hiện đã có chỗ trống.'
  }

  return {
    success: true,
    message,
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

export async function setMockGroupLimitReached(roomId, reached) {
  if (!USE_MOCK_API) {
    return {
      success: false,
      message: 'Công cụ mô phỏng chỉ khả dụng ở chế độ Mock (VITE_USE_MOCK_API=true).',
    }
  }
  writeMockUserPrefs({ simulateGroupLimitReached: Boolean(reached) })
  return getRoomById(roomId)
}

export async function simulateFillWaitlist(roomId) {
  if (!USE_MOCK_API) {
    return {
      success: false,
      message: 'Công cụ mô phỏng chỉ khả dụng ở chế độ Mock (VITE_USE_MOCK_API=true).',
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 140))

  const currentUser = getAuthenticatedUser()
  const roomsMap = getAllReconciledRoomsMap()
  const room = roomsMap[roomId]

  if (!room) {
    return { success: false, message: 'Không tìm thấy phòng học.' }
  }

  const existingIds = new Set(room.waitlist.map((entry) => entry.userId))
  const nextWaitlist = [...room.waitlist]

  for (const mockCandidate of EXTRA_WAITLIST_MOCK_POOL) {
    if (nextWaitlist.length >= MAX_WAITLIST_SIZE) break
    if (existingIds.has(mockCandidate.userId)) continue
    nextWaitlist.push({
      id: `wl-fill-${mockCandidate.userId}-${Date.now()}`,
      userId: mockCandidate.userId,
      fullName: mockCandidate.fullName,
      joinedAt: new Date().toISOString(),
      status: WAITLIST_STATUS.WAITING,
      isInvited: false,
      holdExpiresAt: null,
    })
    existingIds.add(mockCandidate.userId)
  }

  roomsMap[roomId] = reconcileRoomWaitlistAndStatus({
    ...room,
    waitlist: nextWaitlist,
  })
  saveRoomsStateMap(roomsMap)

  return {
    success: true,
    message: `Đã điền đầy Danh sách chờ (${roomsMap[roomId].waitlist.length}/${MAX_WAITLIST_SIZE}) để kiểm thử trạng thái khóa nút đăng ký.`,
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}

export async function resetMockRoomState(roomId) {
  if (!USE_MOCK_API) {
    return {
      success: false,
      message: 'Công cụ mô phỏng chỉ khả dụng ở chế độ Mock (VITE_USE_MOCK_API=true).',
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 140))

  const seedIndex = MOCK_ROOMS.findIndex((item) => item.id === roomId)
  if (seedIndex === -1) {
    return { success: false, message: 'Không thể đặt lại phòng này.' }
  }

  const roomsMap = loadRoomsStateMap()
  roomsMap[roomId] = createSeedRoomState(MOCK_ROOMS[seedIndex], seedIndex)
  saveRoomsStateMap(roomsMap)
  writeMockUserPrefs({ simulateGroupLimitReached: false })

  const currentUser = getAuthenticatedUser()
  return {
    success: true,
    message: 'Đã đặt lại dữ liệu mẫu của phòng về trạng thái ban đầu.',
    data: buildMockRoomDetailPayload(roomsMap[roomId], roomsMap, currentUser),
  }
}
