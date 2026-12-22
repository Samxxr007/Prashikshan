import { useEffect, useId, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

export function Dialog({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }, [open]);

  function handleClick(event) {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (clickedOutside) {
      onClose?.();
    }
  }

  const sizeClass =
    size === "lg"
      ? "max-w-2xl"
      : size === "sm"
      ? "max-w-sm"
      : "max-w-lg";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      onClose={() => onClose?.()}
      onClick={handleClick}
      className={`m-auto w-[calc(100%-2rem)] ${sizeClass} rounded-[8px] border border-[#E2E8F0] bg-white p-0 text-[#182230] shadow-xl backdrop:bg-slate-950/50`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
        <div>
          {title ? (
            <h1
              id={titleId}
              className="font-display text-base font-bold tracking-[-0.015em] text-[#182230]"
            >
              {title}
            </h1>
          ) : null}
          {description ? (
            <p id={descId} className="mt-1 text-xs text-[#475569]">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="Close dialog"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#182230]"
        >
          <XMarkIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
