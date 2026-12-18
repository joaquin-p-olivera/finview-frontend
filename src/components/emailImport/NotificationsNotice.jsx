import { useState } from "react";
import { setEmailImportNotifications } from "../../api/emailImport";
import { useToast } from "../common/Dialogs";
import { Card, Icon } from "../common/PageParts";

const BELL_ICON = "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0";

const DONE = {
  on: "Listo, te vamos a mandar un mail cuando nos llegue el PDF.",
  off: "Listo, ya no te vamos a mandar un mail cuando nos llegue el PDF.",
};

const errorDetail = (err) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return err?.response ? null : "No hay conexión con el servidor.";
};

// Card with a switch for the "a statement arrived" notice email. The backend
// answer decides the switch's state and the message shown after the change.
function NotificationsNotice({ enabled, onChange }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    setSaving(true);
    try {
      const data = await setEmailImportNotifications(!enabled);
      onChange(data);
      toast.success(DONE[data.notifications ? "on" : "off"]);
    } catch (err) {
      const detail = errorDetail(err);
      toast.error(`No pudimos guardar tu preferencia de avisos.${detail ? ` ${detail}` : " Probá de nuevo en un rato."}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card padding="p-4">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
          <Icon d={BELL_ICON} size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p id="notifications-label" className="text-sm font-semibold">
            Avisarme por mail
          </p>
          <p className="text-xs text-slate-500">Cuando llega un estado de cuenta.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="notifications-label"
          onClick={toggle}
          disabled={saving}
          className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-60 ${
            enabled ? "bg-indigo-500" : "bg-slate-700"
          }`}
        >
          <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${enabled ? "translate-x-5" : ""}`} />
        </button>
      </div>
    </Card>
  );
}

export default NotificationsNotice;
