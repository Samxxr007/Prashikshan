import { forwardRef, useId } from "react";

export const Select = forwardRef(function Select(
  {
    id,
    label,
    error,
    helperText,
    options,
    children,
    className = "",
    containerClassName = "",
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const helperId = `${selectId}-helper`;
  const errorId = `${selectId}-error`;

  const describedBy =
    [helperText ? helperId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={containerClassName}>
      {label ? (
        <label
          htmlFor={selectId}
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
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`min-h-10 w-full rounded-[6px] border bg-white px-3 py-2 text-sm text-[#182230] ui-transition focus:outline-none ${
          error
            ? "border-[#B91C1C] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/20"
            : "border-[#CBD5E1] focus:border-[#2457D6] focus:ring-2 focus:ring-[#2457D6]/20"
        } ${className}`}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
