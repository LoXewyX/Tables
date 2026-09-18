import { AlertCircle, Check, Info } from "lucide-preact";

import type { ToastState } from "../types";

interface ToastProps {
  toast: ToastState | null;
}

export default function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const icon =
    toast.type === "success" ? (
      <Check className="h-5 w-5" aria-hidden="true" />
    ) : toast.type === "error" ? (
      <AlertCircle className="h-5 w-5" aria-hidden="true" />
    ) : (
      <Info className="h-5 w-5" aria-hidden="true" />
    );
  const iconClass =
    toast.type === "success"
      ? "bg-emerald-100 text-emerald-700"
      : toast.type === "error"
        ? "bg-red-100 text-red-700"
        : "bg-slate-100 text-slate-700";
  const borderClass =
    toast.type === "success"
      ? "border-emerald-200"
      : toast.type === "error"
        ? "border-red-200"
        : "border-slate-200";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-1000 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+16px)]"
      role="status"
      aria-live="polite"
    >
      <div
        className={[
          "flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md",
          borderClass,
        ].join(" ")}
      >
        <div
          className={[
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            iconClass,
          ].join(" ")}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-900">
            {toast.message}
          </div>
          {toast.detail && (
            <div className="mt-0.5 truncate text-xs text-slate-500">
              {toast.detail}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
