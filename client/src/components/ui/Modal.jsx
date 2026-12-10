import { useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import { focusRing } from "./tokens";

const SIZES = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };

// Bottom sheet on phones, centred dialog from sm up. The body scrolls; the title stays.
export function Modal({ open, onClose, title, description, size = "md", children }) {
  // Some pages remount a dialog when it closes, so return focus to the opener ourselves.
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    return () => {
      window.setTimeout(() => {
        if (document.activeElement === document.body && opener?.isConnected) opener.focus();
      }, 0);
    };
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-slate-900/50" />
        <Dialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-x-0 bottom-0 z-[60] flex max-h-[92dvh] flex-col rounded-t-xl border border-slate-200 bg-white shadow-elevated focus:outline-none",
            "sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl",
            SIZES[size]
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-slate-900">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-sm text-slate-500">{description}</Dialog.Description>}
            </div>
            <Dialog.Close
              className={cn("-mr-1 rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900", focusRing)}
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ModalActions({ children }) {
  return <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">{children}</div>;
}
