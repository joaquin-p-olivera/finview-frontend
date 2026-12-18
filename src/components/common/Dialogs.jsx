import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";

/*
  App-styled replacements for window.confirm / window.alert.

  <DialogProvider> (mounted once in main.jsx) renders one modal and a stack of
  toasts. Pages use the hooks:

    const confirm = useConfirm();
    if (!(await confirm({ title: "¿Eliminar la lista?", confirmLabel: "Eliminar", danger: true }))) return;

    const alert = useAlert();      // modal with one button, for results worth reading
    await alert({ title: "Listo", message: "..." });

    const toast = useToast();      // short, non-blocking message (errors, "guardado")
    toast.error("No se pudo borrar la transacción.");

  confirm() resolves true/false, alert() resolves when it's closed. Escape,
  the backdrop and "Cancelar" all count as cancel.
*/

const DialogContext = createContext(null);

const TOAST_MS = 5000;

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const open = useCallback(
    (kind, options) =>
      new Promise((resolve) => {
        const opts = typeof options === "string" ? { title: options } : options || {};
        setDialog({ kind, ...opts, resolve });
      }),
    []
  );

  const close = useCallback((result) => {
    setDialog((current) => {
      current?.resolve(result);
      return null;
    });
  }, []);

  const dismissToast = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const showToast = useCallback(
    (message, type = "info") => {
      const id = ++nextId.current;
      setToasts((list) => [...list.slice(-2), { id, message, type }]);
      setTimeout(() => dismissToast(id), TOAST_MS);
    },
    [dismissToast]
  );

  const api = useMemo(
    () => ({
      confirm: (options) => open("confirm", options),
      alert: (options) => open("alert", options),
      toast: {
        info: (message) => showToast(message, "info"),
        success: (message) => showToast(message, "success"),
        error: (message) => showToast(message, "error"),
      },
    }),
    [open, showToast]
  );

  return (
    <DialogContext.Provider value={api}>
      {children}
      {dialog && <DialogModal dialog={dialog} onClose={close} />}
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </DialogContext.Provider>
  );
}

function useDialogs() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useConfirm/useAlert/useToast need <DialogProvider>");
  return ctx;
}

export function useConfirm() {
  const ctx = useDialogs();
  return useCallback((options) => ctx.confirm(options), [ctx]);
}

export function useAlert() {
  const ctx = useDialogs();
  return useCallback((options) => ctx.alert(options), [ctx]);
}

export function useToast() {
  return useDialogs().toast;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function DialogModal({ dialog, onClose }) {
  const {
    kind,
    title,
    message,
    confirmLabel = kind === "alert" ? "Entendido" : "Aceptar",
    cancelLabel = "Cancelar",
    danger = false,
  } = dialog;
  const isConfirm = kind === "confirm";
  const panelRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  // Focus: Cancel on destructive confirms (an accidental Enter doesn't delete),
  // the main button otherwise. Focus goes back where it was on close.
  useEffect(() => {
    const previous = document.activeElement;
    (danger && isConfirm ? cancelRef.current : confirmRef.current)?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [danger, isConfirm]);

  const cancel = () => onClose(isConfirm ? false : undefined);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      cancel();
      return;
    }
    if (e.key !== "Tab") return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const tone = danger
    ? { badge: "bg-red-500/15 text-red-400", icon: "!" }
    : isConfirm
      ? { badge: "bg-indigo-500/15 text-indigo-300", icon: "?" }
      : { badge: "bg-indigo-500/15 text-indigo-300", icon: "i" };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 light:bg-black/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && cancel()}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panelRef}
        role={isConfirm ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${tone.badge}`}
            aria-hidden="true"
          >
            {tone.icon}
          </div>
          <div className="min-w-0 flex-1 pt-1.5">
            <h2 id={titleId} className="text-base font-semibold text-slate-50">
              {title}
            </h2>
            {message && (
              <p id={messageId} className="mt-1.5 whitespace-pre-line text-sm text-slate-400">
                {message}
              </p>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {isConfirm && (
            <button
              ref={cancelRef}
              type="button"
              onClick={() => onClose(false)}
              className="rounded-full border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 sm:py-2"
            >
              {cancelLabel}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            onClick={() => onClose(isConfirm ? true : undefined)}
            className={`rounded-full px-4 py-2.5 text-sm font-medium text-white sm:py-2 ${
              danger ? "bg-red-600 hover:bg-red-500" : "bg-indigo-500 hover:bg-indigo-400"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const TOAST_STYLES = {
  info: { bar: "bg-indigo-400", icon: "i", text: "text-indigo-300" },
  success: { bar: "bg-emerald-400", icon: "✓", text: "text-emerald-400" },
  error: { bar: "bg-red-400", icon: "!", text: "text-red-400" },
};

function Toasts({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-3 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:top-4 sm:items-end"
    >
      {toasts.map((t) => {
        const s = TOAST_STYLES[t.type] || TOAST_STYLES.info;
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 py-3 pl-3 pr-2 shadow-xl"
          >
            <span className={`mt-0.5 w-4 shrink-0 text-center text-sm font-bold ${s.text}`} aria-hidden="true">
              {s.icon}
            </span>
            <p className="min-w-0 flex-1 whitespace-pre-line text-sm text-slate-200">{t.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Cerrar aviso"
              className="-my-1 shrink-0 rounded-full px-2 text-lg leading-none text-slate-500 hover:text-slate-50"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
