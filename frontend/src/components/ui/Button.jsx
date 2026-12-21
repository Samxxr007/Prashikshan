import { forwardRef } from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-[#2457D6] text-white border border-transparent hover:bg-[#1D46B0] disabled:bg-[#93C5FD]",
  secondary:
    "bg-white text-[#182230] border border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:bg-[#F8FAFC] disabled:text-[#64748B]",
  ghost:
    "bg-transparent text-[#475569] border border-transparent hover:bg-[#F1F5F9] hover:text-[#182230]",
  danger:
    "bg-[#B91C1C] text-white border border-transparent hover:bg-[#991B1B] disabled:bg-[#FCA5A5]",
};

const SIZE_CLASSES = {
  sm: "min-h-8 px-3 py-1.5 text-xs",
  md: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-11 px-5 py-2.5 text-sm",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    disabled = false,
    className = "",
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading ? "true" : undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold ui-transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <svg
          className="h-4 w-4 shrink-0 ui-spin"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-90"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
          />
        </svg>
      ) : null}
      {children}
    </button>
  );
});
