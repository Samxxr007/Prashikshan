export function Card({ className = "", children, ...props }) {
  return (
    <div
      className={`rounded-[8px] border border-[#E2E8F0] bg-white ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = "", children }) {
  return (
    <div className={`border-b border-[#E2E8F0] px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({ className = "", children }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}

export function CardFooter({ className = "", children }) {
  return (
    <div className={`border-t border-[#E2E8F0] px-5 py-3.5 ${className}`}>
      {children}
    </div>
  );
}
