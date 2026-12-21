export function EmptyState({ icon: Icon, title, description, action, className = "" }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center ${className}`}
    >
      {Icon ? (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      ) : null}
      <h2 className="font-display text-base font-semibold text-[#182230]">
        {title}
      </h2>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-[#475569]">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
