import { useCallback, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleX, Info, X } from "lucide-react";
import Modal from "../components/Modal";
import { UIContext } from "./hooks";

const ICONS = { success: CircleCheck, error: CircleX, info: Info };

// Toast notifications and confirmation dialogs (instead of alert/confirm).
export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), type === "error" ? 6000 : 3500);
    },
    [dismiss]
  );

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setDialog({ ...options, resolve });
      }),
    []
  );

  const closeDialog = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <UIContext.Provider value={value}>
      {children}

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <div key={t.id} className={`toast toast-${t.type}`}>
              <Icon size={18} aria-hidden />
              <span>{t.message}</span>
              <button className="icon-btn" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>

      {dialog && (
        <Modal title={dialog.title || "Are you sure?"} onClose={() => closeDialog(false)} size="sm">
          {dialog.message && <p className="muted">{dialog.message}</p>}
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => closeDialog(false)}>
              {dialog.cancelLabel || "Cancel"}
            </button>
            <button className={`btn ${dialog.danger ? "btn-danger" : "btn-primary"}`} onClick={() => closeDialog(true)} autoFocus>
              {dialog.confirmLabel || "Confirm"}
            </button>
          </div>
        </Modal>
      )}
    </UIContext.Provider>
  );
}
