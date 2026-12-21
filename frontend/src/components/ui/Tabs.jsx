export function Tabs({ tabs, activeTab, onChange, ariaLabel = "Sections" }) {
  function handleKeyDown(event, index) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + delta + tabs.length) % tabs.length;
    onChange(tabs[nextIndex].id);
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex flex-wrap gap-1 border-b border-[#E2E8F0]"
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`-mb-px min-h-10 border-b-2 px-3.5 py-2 text-sm font-medium ui-transition ${
              selected
                ? "border-[#2457D6] font-semibold text-[#2457D6]"
                : "border-transparent text-[#475569] hover:text-[#182230]"
            }`}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span className="ml-1.5 tabular-nums text-xs text-[#64748B]">
                ({tab.count})
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
