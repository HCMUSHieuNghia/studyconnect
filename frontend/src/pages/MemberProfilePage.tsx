import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  ApiError,
  fetchMemberProfile,
  MemberProfileData,
} from "../services/profileService";

interface PrivacyAwareFieldProps {
  record: MemberProfileData;
  field: "student_code" | "bio";
}

function PrivacyAwareField({ record, field }: PrivacyAwareFieldProps) {
  // Theo thỏa thuận với backend:
  // - Không có key trong object trả về => người dùng đã ẩn thông tin này.
  // - Có key nhưng giá trị là null hoặc rỗng => người dùng chưa cập nhật.
  const hasKey = Object.prototype.hasOwnProperty.call(record, field);
  const value = record[field];

  if (!hasKey) {
    return (
      <span className="text-xs italic text-[var(--text-muted)]">
        Đã ẩn thông tin
      </span>
    );
  }

  if (value === null || value === undefined || String(value).trim() === "") {
    return (
      <span className="text-xs italic text-[var(--text-muted)]">
        Chưa cập nhật
      </span>
    );
  }

  return (
    <span className="text-sm font-medium text-[var(--text-primary)]">
      {String(value)}
    </span>
  );
}

interface PlainFieldProps {
  value: string | number | null | undefined;
}

function PlainField({ value }: PlainFieldProps) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return (
      <span className="text-xs italic text-[var(--text-muted)]">
        Chưa cập nhật
      </span>
    );
  }
  return (
    <span className="text-sm font-medium text-[var(--text-primary)]">
      {String(value)}
    </span>
  );
}

function getSafeErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message && err.message !== "Failed to fetch") {
    return err.message;
  }
  return "Không thể tải hồ sơ thành viên.";
}

export default function MemberProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const targetUserId = userId?.trim() ?? "";

  const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error">(
    targetUserId ? "loading" : "empty"
  );
  const [errorState, setErrorState] = useState<{
    message: string;
    canRetry: boolean;
  }>({ message: "", canRetry: true });
  const [member, setMember] = useState<MemberProfileData | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const loadMember = useCallback(async () => {
    controllerRef.current?.abort();

    if (!targetUserId) {
      setMember(null);
      setStatus("empty");
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;

    setStatus("loading");
    setErrorState({ message: "", canRetry: true });

    try {
      const data = await fetchMemberProfile(targetUserId, controller.signal);
      if (controller.signal.aborted) return;

      if (!data || !data.id) {
        setMember(null);
        setStatus("empty");
        return;
      }

      setMember(data);
      setStatus("ready");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const isNotFound = err instanceof ApiError && err.status === 404;
      setErrorState({
        message: getSafeErrorMessage(err),
        canRetry: !isNotFound,
      });
      setStatus("error");
    }
  }, [targetUserId]);

  useEffect(() => {
    void loadMember();
    return () => {
      controllerRef.current?.abort();
    };
  }, [loadMember]);

  if (status === "loading") {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-[var(--bg-surface)] text-[var(--text-primary)]">
        <p className="text-sm text-[var(--text-muted)]">Đang tải hồ sơ thành viên...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-lg">
        <p className="text-sm text-[var(--color-danger)]">{errorState.message}</p>
        {errorState.canRetry && (
          <button
            type="button"
            onClick={() => void loadMember()}
            className="px-4 py-2 rounded bg-[var(--color-primary)] text-[var(--text-on-primary)] text-sm"
          >
            Thử lại
          </button>
        )}
      </div>
    );
  }

  if (status === "empty" || !member) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-lg">
        <p className="text-sm text-[var(--text-muted)]">
          Không có dữ liệu hồ sơ thành viên.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4 bg-[var(--bg-surface)] text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-4">
        <h1 className="text-xl font-bold">{member.full_name || "Thành viên"}</h1>
        <p className="text-sm text-[var(--text-muted)]">
          {member.department_name || "Chưa cập nhật khoa"}
        </p>
      </div>

      <div className="divide-y divide-[var(--border-color)]">
        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-[var(--text-muted)]">Mã số sinh viên</span>
          <PrivacyAwareField record={member} field="student_code" />
        </div>

        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-[var(--text-muted)]">Chuyên ngành</span>
          <PlainField value={member.major} />
        </div>

        <div className="py-3 flex justify-between gap-4">
          <span className="text-sm text-[var(--text-muted)]">Khóa học</span>
          <PlainField value={member.cohort_year} />
        </div>

        <div className="py-3 space-y-1">
          <span className="text-sm text-[var(--text-muted)] block">
            Giới thiệu bản thân
          </span>
          <PrivacyAwareField record={member} field="bio" />
        </div>
      </div>
    </div>
  );
}
