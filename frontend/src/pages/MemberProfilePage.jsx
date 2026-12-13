import { useEffect, useState } from "react";

const API_BASE_URL = "http://localhost:8000";

function FieldValue({ allowed, value }) {
  if (!allowed) {
    return <span className="text-xs italic text-gray-500">Thành viên đã ẩn thông tin này</span>;
  }
  return <span className="text-sm font-medium">{value || "Chưa cập nhật"}</span>;
}

export default function MemberProfilePage({ userId }) {
  const [member, setMember] = useState(null);

  useEffect(() => {
    const queryId = userId || new URLSearchParams(window.location.search).get("user_id");
    if (!queryId) return;

    fetch(`${API_BASE_URL}/api/users/${encodeURIComponent(queryId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setMember(data);
      })
      .catch(() => {});
  }, [userId]);

  const profile = member?.profile || member || {};
  const privacy = profile.privacy_settings || {};

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <div className="border-b pb-4">
        <h1 className="text-xl font-bold">{member?.full_name || "Hồ sơ thành viên"}</h1>
        <p className="text-sm text-gray-500">{member?.department_name || profile.department_id || "Khoa / Bộ môn"}</p>
      </div>

      <div className="divide-y">
        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-gray-500">Mã số sinh viên</span>
          <FieldValue allowed={Boolean(privacy.show_student_code)} value={profile.student_code} />
        </div>
        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-gray-500">Email trường</span>
          <FieldValue allowed={Boolean(privacy.show_email)} value={member?.email} />
        </div>
        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-gray-500">Chuyên ngành</span>
          <FieldValue allowed={privacy.show_major !== false} value={profile.major} />
        </div>
        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-gray-500">Khóa học</span>
          <FieldValue allowed={privacy.show_major !== false} value={profile.cohort_year} />
        </div>
        <div className="py-3 space-y-1">
          <span className="text-sm text-gray-500 block">Giới thiệu bản thân</span>
          <FieldValue allowed={privacy.show_bio !== false} value={profile.bio} />
        </div>
      </div>
    </div>
  );
}
