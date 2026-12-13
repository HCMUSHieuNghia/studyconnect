import { useEffect, useState } from "react";

const API_BASE_URL = "http://localhost:8000";

const DEFAULT_PRIVACY = {
  show_student_code: false,
  show_bio: true,
  show_email: false,
  show_major: true,
};

export default function MyProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    student_code: "",
    department_id: "",
    major: "",
    cohort_year: "",
    bio: "",
  });
  const [privacy, setPrivacy] = useState(DEFAULT_PRIVACY);

  useEffect(() => {
    const token = localStorage.getItem("studyconnect_access_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch(`${API_BASE_URL}/api/users/me`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const profile = data.profile || data;
        if (Array.isArray(data.departments)) setDepartments(data.departments);
        setForm({
          full_name: data.full_name || "",
          email: data.email || "",
          student_code: profile.student_code || "",
          department_id: profile.department_id || "",
          major: profile.major || "",
          cohort_year: profile.cohort_year ?? "",
          bio: profile.bio || "",
        });
        setPrivacy({ ...DEFAULT_PRIVACY, ...(profile.privacy_settings || {}) });
      })
      .catch(() => {});
  }, []);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const payload = {
      full_name: form.full_name.trim(),
      student_code: form.student_code.trim() || null,
      department_id: form.department_id || null,
      major: form.major.trim() || null,
      cohort_year: form.cohort_year ? Number(form.cohort_year) : null,
      bio: form.bio.trim() || null,
    };

    try {
      const token = localStorage.getItem("studyconnect_access_token");
      const res = await fetch(`${API_BASE_URL}/api/users/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      setStatusMsg("Đã lưu hồ sơ.");
    } catch {
      setStatusMsg("Đã cập nhật trên giao diện (chờ API PUT /api/users/me).");
    }
    setIsEditing(false);
  };

  const handleTogglePrivacy = async (key) => {
    const nextPrivacy = { ...privacy, [key]: !privacy[key] };
    setPrivacy(nextPrivacy);

    try {
      const token = localStorage.getItem("studyconnect_access_token");
      const res = await fetch(`${API_BASE_URL}/api/users/me/privacy`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ privacy_settings: nextPrivacy }),
      });
      if (!res.ok) throw new Error();
      setStatusMsg("Đã lưu quyền riêng tư.");
    } catch {
      setStatusMsg("Đã đổi trạng thái quyền riêng tư trên UI (chờ API PATCH /api/users/me/privacy).");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">Hồ sơ cá nhân</h1>
          <p className="text-sm text-gray-500">Quản lý thông tin sinh viên và quyền riêng tư</p>
        </div>
        {!isEditing ? (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 rounded bg-blue-600 text-white text-sm"
          >
            Chỉnh sửa hồ sơ
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 rounded border text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="myProfileForm"
              className="px-4 py-2 rounded bg-blue-600 text-white text-sm"
            >
              Lưu thay đổi
            </button>
          </div>
        )}
      </div>

      {statusMsg && <div className="text-sm text-blue-700 bg-blue-50 p-3 rounded">{statusMsg}</div>}

      <form id="myProfileForm" onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">Họ và tên *</label>
          <input
            name="full_name"
            value={form.full_name}
            onChange={handleFieldChange}
            disabled={!isEditing}
            required
            className="w-full border rounded p-2 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Mã số sinh viên</label>
          <input
            name="student_code"
            value={form.student_code}
            onChange={handleFieldChange}
            disabled={!isEditing}
            className="w-full border rounded p-2 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Email trường</label>
          <input
            type="email"
            name="email"
            value={form.email}
            disabled
            className="w-full border rounded p-2 bg-gray-100"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Khoa / Bộ môn</label>
          <select
            name="department_id"
            value={form.department_id}
            onChange={handleFieldChange}
            disabled={!isEditing}
            className="w-full border rounded p-2 disabled:bg-gray-100"
          >
            <option value="">-- Chọn khoa --</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Chuyên ngành</label>
          <input
            name="major"
            value={form.major}
            onChange={handleFieldChange}
            disabled={!isEditing}
            className="w-full border rounded p-2 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Khóa học</label>
          <input
            type="number"
            name="cohort_year"
            value={form.cohort_year}
            onChange={handleFieldChange}
            disabled={!isEditing}
            className="w-full border rounded p-2 disabled:bg-gray-100"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm mb-1">Giới thiệu bản thân</label>
          <textarea
            name="bio"
            rows={3}
            value={form.bio}
            onChange={handleFieldChange}
            disabled={!isEditing}
            className="w-full border rounded p-2 disabled:bg-gray-100"
          />
        </div>
      </form>

      <div className="border-t pt-4 space-y-3">
        <h2 className="font-semibold">Cài đặt quyền riêng tư</h2>
        {[
          ["show_student_code", "Hiển thị Mã số sinh viên"],
          ["show_bio", "Hiển thị Giới thiệu bản thân"],
          ["show_email", "Hiển thị Email trường"],
          ["show_major", "Hiển thị Chuyên ngành & Khóa học"],
        ].map(([key, label]) => (
          <label key={key} className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-sm">{label}</span>
            <input
              type="checkbox"
              checked={Boolean(privacy[key])}
              onChange={() => handleTogglePrivacy(key)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
