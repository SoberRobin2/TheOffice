import { useEffect, useId, useRef, type ReactNode } from 'react';
import { CozyIcon } from '../icons/CozyIcon';

interface CozyModalDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Dialogo modal nativo sobre <dialog> + showModal() + closedby="any"
 * con fallback de light-dismiss por coordenadas para Safari.
 * Garantiza que onClose se dispare exactamente una vez por cierre.
 */
export function CozyModalDialog({
  open,
  title,
  subtitle,
  onClose,
  children,
}: CozyModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  const closingProgrammaticallyRef = useRef(false);
  const titleId = useId();

  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      closingProgrammaticallyRef.current = false;
      dialog.showModal();
    } else if (!open && dialog.open) {
      closingProgrammaticallyRef.current = true;
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      if (closingProgrammaticallyRef.current) {
        closingProgrammaticallyRef.current = false;
        return;
      }
      onCloseRef.current();
    };

    dialog.addEventListener('close', handleNativeClose);

    // Fallback de light-dismiss cuando el navegador no soporta closedby="any"
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    if (supportsClosedBy) {
      return () => {
        dialog.removeEventListener('close', handleNativeClose);
      };
    }

    let pressedOutside = false;
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleNativeClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleCloseButtonClick = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    } else {
      onCloseRef.current();
    }
  };

  const closedByProps = { closedby: 'any' } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="cozy-dialog"
      {...closedByProps}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-5 py-4">
        <div>
          <h1 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleCloseButtonClick}
          aria-label="Cerrar dialogo"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-transparent text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border)] hover:text-[var(--color-ink)]"
        >
          <CozyIcon name="close" size={16} />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
