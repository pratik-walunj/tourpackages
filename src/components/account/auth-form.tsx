"use client";
import { ActionForm, FInput } from "@/components/ui/action-form";
import { login, register, resetPassword } from "@/features/customers/actions";

const saved = () => { try { const v = JSON.parse(localStorage.getItem("saved-packages") ?? "[]"); return { saved: Array.isArray(v) ? v.join(",") : "" }; } catch { return { saved: "" }; } };

export const LoginForm = ({ next }: { next: string }) => (
  <ActionForm action={login} submit="Sign in" extra={saved}><input type="hidden" name="next" value={next} />
    <FInput name="email" label="Email" type="email" autoComplete="email" /><FInput name="password" label="Password" type="password" autoComplete="current-password" /></ActionForm>
);
export const RegisterForm = ({ next }: { next: string }) => (
  <ActionForm action={register} submit="Create account" extra={saved}><input type="hidden" name="next" value={next} />
    <FInput name="name" label="Full name" autoComplete="name" /><FInput name="email" label="Email" type="email" autoComplete="email" /><FInput name="phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" /><FInput name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters" /></ActionForm>
);
/** The token is read from the URL fragment, which browsers never send to a server. */
export const ResetForm = () => (
  <ActionForm action={resetPassword} submit="Set new password" extra={() => ({ token: window.location.hash.slice(1) })}>
    <FInput name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" /></ActionForm>
);
