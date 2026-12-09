"use client";

import { startTransition, useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-5"
    >
      {state.error && (
        <div role="alert" className="border-l-4 border-err bg-err-bg px-4 py-3 text-sm text-[#5E1B12]">{state.error}</div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <button type="submit" disabled={pending} className="btn-gold cursor-pointer border-0 disabled:opacity-60">
        {pending ? "Accesso…" : "Accedi"}
      </button>
    </form>
  );
}
