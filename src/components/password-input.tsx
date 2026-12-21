"use client";

import { useId, useState } from "react";

type Props = {
  name: string;
  label: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
};

export function PasswordInput({
  name,
  label,
  autoComplete = "new-password",
  minLength = 8,
  maxLength = 200,
}: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <div className="password-field-row">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          aria-label={label}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required
        />
        <button
          type="button"
          className="btn small ghost"
          aria-controls={id}
          aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </label>
  );
}
