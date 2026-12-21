import { forwardRef, useId } from "react";

export const Input = forwardRef(function Input(
  {
    id,
    label,
    error,
    helperText,
    rightSlot,
    className = "",
    containerClassName = "",
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy =
    [helperText ? helperId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={containerClassName}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-[#182230]"
        >
          {label}
        </label>
      ) : null}
      {helperText ? (
        <p id={helperId} className="mb-1.5 text-xs text-[#475569]">
          {helperText}
        </p>
      ) : null}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`min-h-10 w-full rounded-[6px] border bg-white px-3.5 py-2 text-sm text-[#182230] placeholder:text-[#64748B] ui-transition focus:outline-none ${
            rightSlot ? "pr-11" : ""
          } ${
            error
              ? "border-[#B91C1C] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/20"
              : "border-[#CBD5E1] focus:border-[#2457D6] focus:ring-2 focus:ring-[#2457D6]/20"
          } ${className}`}
          {...props}
        />
        {rightSlot ? (
          <div className="absolute inset-y-0 right-1.5 flex items-center">
            {rightSlot}
          </div>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
