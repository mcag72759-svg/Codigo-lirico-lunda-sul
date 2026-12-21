"use client";
import { useActionState, useCallback, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  resetOnSuccess?: boolean;
  className?: string;
  buttonClassName?: string;
  autoComplete?: string;
  onSuccess?: () => void;
};

// Formulário ligado a uma Server Action que recebe (estado anterior, FormData).
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  resetOnSuccess = false,
  className = "stack",
  buttonClassName,
  autoComplete,
  onSuccess,
}: Props) {
  const wrappedAction = useCallback(async (previous: ActionState, formData: FormData) => {
    const result = await action(previous, formData);
    if (result?.success) onSuccess?.();
    return result;
  }, [action, onSuccess]);
  const [state, formAction] = useActionState(wrappedAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.success) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form ref={formRef} action={formAction} className={className} autoComplete={autoComplete}>
      {children}
      {state?.error && <p className="notice error" role="alert">{state.error}</p>}
      {state?.success && <p className="notice success" role="status">{state.success}</p>}
      <SubmitButton pendingText={pendingLabel} className={buttonClassName ?? "btn primary block"}>
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
