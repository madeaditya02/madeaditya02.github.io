"use client";

import { useActionState, useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { loginAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />
      <label className="flex flex-col gap-2">
        <span className="text-[14px] font-medium leading-[1.5] text-heading">Email</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="username"
          placeholder="Enter owner email"
          className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[14px] leading-[1.5] text-heading outline-none placeholder:text-body focus:border-primary"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-[14px] font-medium leading-[1.5] text-heading">Password</span>
        <span className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            required
            autoComplete="current-password"
            placeholder="Enter password"
            className="min-w-0 flex-1 bg-transparent text-[14px] leading-[1.5] text-heading outline-none placeholder:text-body"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="relative flex size-5 shrink-0 items-center justify-center text-[#545F73]"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <LuEyeOff className="h-3 w-[18.5px]" aria-hidden="true" />
            ) : (
              <LuEye className="h-3 w-[18.5px]" aria-hidden="true" />
            )}
          </button>
        </span>
      </label>
      {state.error ? (
        <p className="text-[14px] leading-[1.5] text-danger-text">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-primary px-4 py-2.5 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-40"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
