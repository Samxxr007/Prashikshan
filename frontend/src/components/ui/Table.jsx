export function TableRegion({ labelledBy, label, className = "", children }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={labelledBy}
      aria-label={!labelledBy ? label : undefined}
      className={`table-scroll-region ${className}`}
    >
      {children}
    </div>
  );
}

export function Table({ caption, className = "", children }) {
  return (
    <table className={`responsive-table w-full border-collapse text-left text-sm ${className}`}>
      {caption ? <caption className="sr-only">{caption}</caption> : null}
      {children}
    </table>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-[#E2E8F0]">{children}</tbody>;
}

export function TableRow({ className = "", children }) {
  return <tr className={`hover:bg-[#F8FAFC] ${className}`}>{children}</tr>;
}

export function Th({ scope = "col", className = "", children }) {
  return (
    <th scope={scope} className={`px-4 py-3 font-semibold ${className}`}>
      {children}
    </th>
  );
}

export function Td({ label, numeric = false, className = "", children }) {
  return (
    <td
      data-label={label}
      className={`px-4 py-3.5 ${numeric ? "tabular-nums" : ""} ${className}`}
    >
      {children}
    </td>
  );
}
