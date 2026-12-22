import { useEffect, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

export function NavDrawer({ open, onClose, title, children }) {
  const dialogRef = useRef(null);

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

  function handleDialogClick(event) {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (clickedOutside) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={onClose}
      onClick={handleDialogClick}
      className="m-0 h-dvh max-h-none w-[min(20rem,84vw)] max-w-none border-0 bg-white p-0 text-[#182230] shadow-xl backdrop:bg-slate-950/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
          <span className="font-display text-sm font-bold text-[#182230]">
            {title}
          </span>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E2E8F0] text-[#182230] hover:bg-[#F7F8FA]"
          >
            <XMarkIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </dialog>
  );
}
