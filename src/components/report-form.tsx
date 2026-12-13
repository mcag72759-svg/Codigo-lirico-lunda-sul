import { reportAction } from "@/app/actions/social";
import { ActionForm } from "@/components/action-form";
import { REPORT_REASONS, REPORT_REASON_LABELS } from "@/lib/constants";

type Props = { targetType: "publicacao" | "comentario" | "utilizador"; targetId: string };

export function ReportForm({ targetType, targetId }: Props) {
  return (
    <ActionForm action={reportAction} submitLabel="Enviar denúncia" resetOnSuccess buttonClassName="btn small block">
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <label className="field">
        <span>Motivo</span>
        <select name="reason" defaultValue="" required>
          <option value="" disabled>Escolha um motivo</option>
          {REPORT_REASONS.map((reason) => (
            <option key={reason} value={reason}>{REPORT_REASON_LABELS[reason]}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Detalhes (opcional)</span>
        <textarea name="details" rows={2} maxLength={1000} />
      </label>
    </ActionForm>
  );
}
