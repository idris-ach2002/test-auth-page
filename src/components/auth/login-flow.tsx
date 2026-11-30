"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "./auth-shell";
import { localized, type Locale } from "./locale";
import { authError, messages, type Messages } from "./messages";
import { postAuth, useCooldown } from "./cooldown";
import styles from "./auth.module.css";

type Method = "totp" | "otp";
type Pending = { email: string; methods: Method[]; mode: Method; started: number };
const pendingKey = "stolos-mfa-pending";
type Credentials = { name: string; email: string; password: string; confirm: string };
const empty = { name: "", email: "", password: "", confirm: "" };

function Primary({ children, busy }: { children: React.ReactNode; busy?: boolean }) {
  return <Button type="submit" variant="primary" size="lg" alignment="center" textSize="base" className="w-full" isLoading={busy}>{children}</Button>;
}

function CodeInput({ t, disabled, onComplete, reset }: { t: Messages; disabled: boolean; onComplete: (code: string) => void; reset: number }) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { setDigits(Array(6).fill("")); refs.current[0]?.focus(); }, [reset]);
  function apply(next: string[], focus: number) {
    setDigits(next);
    if (next.every(Boolean)) onComplete(next.join(""));
    else refs.current[Math.min(5, focus)]?.focus();
  }
  function change(index: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length >= 6) { apply(clean.slice(0, 6).split(""), 5); return; }
    const next = [...digits];
    next[index] = clean.slice(-1);
    apply(next, clean ? index + 1 : index);
  }
  function paste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    event.preventDefault();
    const clean = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!clean) return;
    if (clean.length === 6) { apply(clean.split(""), 5); return; }
    const next = [...digits];
    clean.split("").forEach((value, i) => { if (index + i < 6) next[index + i] = value; });
    apply(next, index + clean.length);
  }
  function key(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === "Backspace" && !digits[index] && index > 0) { const next = [...digits]; next[index - 1] = ""; apply(next, index - 1); }
    if (event.key === "ArrowLeft") refs.current[Math.max(0, index - 1)]?.focus();
    if (event.key === "ArrowRight") refs.current[Math.min(5, index + 1)]?.focus();
  }
  return <div className={styles.otp}>{digits.map((digit, i) => <input key={i} ref={el => { refs.current[i] = el; }} value={digit} onChange={e => change(i, e.target.value)} onPaste={e => paste(e, i)} onKeyDown={e => key(e, i)} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={t.digit + " " + (i + 1)} placeholder="0" className={styles.digit}/>)}</div>;
}

function Mfa({ pending, locale, onChange, onBack }: { pending: Pending; locale: Locale; onChange: (p: Pending) => void; onBack: () => void }) {
  const t = messages(locale), router = useRouter();
  const [mode, setMode] = useState<Method | "backup">(pending.mode);
  const [backup, setBackup] = useState("");
  const [error, setError] = useState("");
  const [reset, setReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false), verifying = useRef(false), autoSent = useRef(false);
  const cooldownKey = "stolos-otp:" + pending.email;
  const { seconds, start } = useCooldown(cooldownKey);
  async function send() {
    if (sending.current || Number(localStorage.getItem(cooldownKey) || 0) > Date.now()) return;
    sending.current = true; setBusy(true); setError("");
    try {
      const result = await postAuth("two-factor/send-otp");
      if (result.error) { setError(authError(result.error, t)); if (result.error.status === 429) start(result.retryAfter || 30); }
      else { start(); setReset(r => r + 1); }
    } catch { setError(t.generic); }
    finally { sending.current = false; setBusy(false); }
  }
  // The pending cookie is supplied by Better Auth. Never store passwords or codes.
  useEffect(() => {
    if (pending.methods.length === 1 && pending.methods[0] === "otp" && !autoSent.current) {
      autoSent.current = true;
      if (!sessionStorage.getItem("stolos-otp-sent:" + pending.started)) {
        sessionStorage.setItem("stolos-otp-sent:" + pending.started, "1");
        void send();
      }
    }
    // Only auto-send once per pending challenge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.started]);
  async function verify(code: string) {
    if (verifying.current || sending.current) return;
    verifying.current = true; setBusy(true); setError("");
    try {
      const result = mode === "backup" ? await authClient.twoFactor.verifyBackupCode({ code }) : mode === "totp" ? await authClient.twoFactor.verifyTotp({ code }) : await authClient.twoFactor.verifyOtp({ code });
      if (result.error) { setError(authError(result.error, t)); setReset(n => n + 1); }
      else { sessionStorage.removeItem(pendingKey); router.replace(localized(locale, "/dashboard")); }
    } catch { setError(t.generic); setReset(n => n + 1); }
    finally { verifying.current = false; setBusy(false); }
  }
  function switchMode(next: Method) {
    setMode(next); onChange({ ...pending, mode: next }); setError(""); setReset(n => n + 1);
    if (next === "otp") void send();
  }
  return <>
    <h1 className={styles.heading}>{t.verify}</h1>
    {mode === "backup" ? <form className={styles.form} onSubmit={e => { e.preventDefault(); if (backup.trim()) void verify(backup.trim()); }}>
      <p className={styles.description}>{t.recoveryHint}</p>
      <input className={styles.field} aria-label={t.recoveryLabel} placeholder={t.recoveryLabel} value={backup} onChange={e => setBackup(e.target.value)} required autoComplete="off"/>
      <Primary busy={busy}>{t.verifyButton}</Primary>
      <button type="button" className={styles.link} onClick={() => { setMode(pending.mode); setError(""); setReset(n => n + 1); }}>{t.backCode}</button>
    </form> : <>
      <CodeInput t={t} disabled={busy} onComplete={verify} reset={reset}/>
      <div className={styles.actions}>
        {mode === "totp" && pending.methods.includes("otp") && <button className={styles.link} disabled={busy} onClick={() => switchMode("otp")}>{t.sendEmail}</button>}
        {mode === "otp" && <button className={styles.link} disabled={busy || seconds > 0} onClick={() => void send()}>{t.resend}{seconds > 0 ? " (" + seconds + " s)" : ""}</button>}
        {mode === "otp" && pending.methods.includes("totp") && <button className={styles.link} disabled={busy} onClick={() => switchMode("totp")}>{t.useApp}</button>}
        <button className={styles.link} disabled={busy} onClick={() => { setMode("backup"); setError(""); }}>{t.recovery}</button>
      </div>
      <p className={styles.description} style={{ margin: "24px 0 0" }}>{mode === "otp" ? t.emailHint : pending.methods.includes("otp") ? t.bothHint : t.appHint}</p>
    </>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <div className={styles.actions} style={{ marginTop: 16 }}><button className={styles.link} onClick={onBack}>{t.back}</button></div>
  </>;
}

export function LoginFlow({ locale }: { locale: Locale }) {
  const t = messages(locale), router = useRouter();
  const [registration, setRegistration] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const { register, handleSubmit, reset, setError: fieldError, formState: { errors, isSubmitting } } = useForm<Credentials>({ defaultValues: empty });
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(pendingKey);
      if (raw) {
        const value = JSON.parse(raw) as Pending;
        if (Date.now() - value.started < 600_000 && value.methods.length) setPending(value);
        else sessionStorage.removeItem(pendingKey);
      }
    } catch { sessionStorage.removeItem(pendingKey); }
    setReady(true);
  }, []);
  function savePending(value: Pending) { sessionStorage.setItem(pendingKey, JSON.stringify(value)); setPending(value); }
  const submit = handleSubmit(async values => {
    setError("");
    const schema = z.object({
      email: z.string().trim().email(t.invalidEmail),
      password: registration ? z.string().min(8, t.invalidPassword) : z.string().min(1, t.required),
      name: registration ? z.string().trim().min(1, t.invalidName) : z.string(),
      confirm: z.string(),
    }).refine(v => !registration || v.password === v.confirm, { path: ["confirm"], message: t.mismatch });
    const parsed = schema.safeParse(values);
    if (!parsed.success) { parsed.error.issues.forEach(issue => fieldError(issue.path[0] as keyof Credentials, { message: issue.message })); return; }
    const { email, password, name } = parsed.data;
    try {
      const result = registration ? await authClient.signUp.email({ email, password, name }) : await authClient.signIn.email({ email, password });
      if (result.error) { setError(authError(result.error, t)); return; }
      const data = result.data as { twoFactorRedirect?: boolean; twoFactorMethods?: Method[] } | null;
      if (data?.twoFactorRedirect) {
        const methods = (data.twoFactorMethods || []).filter(m => m === "totp" || m === "otp");
        if (!methods.length) { setError(t.generic); return; }
        savePending({ email: email.toLowerCase(), methods, mode: methods.includes("totp") ? "totp" : "otp", started: Date.now() });
        reset(empty);
      } else router.replace(localized(locale, "/dashboard"));
    } catch { setError(t.generic); }
  });
  return <AuthShell locale={locale}>
    {!ready ? <div aria-busy="true"/> : pending ? <Mfa pending={pending} locale={locale} onChange={savePending} onBack={() => { sessionStorage.removeItem(pendingKey); setPending(null); setError(""); }}/> : <>
      <h1 className={styles.heading}>{registration ? t.registerTitle : t.welcome}</h1>
      <p className={styles.description}>{registration ? t.registerSub : t.welcomeSub}</p>
      <div className={styles.tabs} role="tablist">
        {[false, true].map((value, i) => <button key={i} type="button" role="tab" aria-selected={registration === value} className={styles.tab + (registration === value ? " " + styles.activeTab : "")} onClick={() => { setRegistration(value); setError(""); reset(empty); }}>{value ? t.signUp : t.signIn}</button>)}
      </div>
      <form className={styles.form} onSubmit={submit} noValidate>
        {registration && <><input className={styles.field} aria-label={t.name} placeholder={t.name} autoComplete="name" aria-invalid={!!errors.name} {...register("name")}/>{errors.name && <span className={styles.error}>{errors.name.message}</span>}</>}
        <input className={styles.field} aria-label={t.email} placeholder={t.email} type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")}/>
        {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        <PasswordInput label={t.password} visibilityLabels={t} errorMessage={errors.password?.message} autoComplete={registration ? "new-password" : "current-password"} {...register("password")}/>
        {registration && <PasswordInput label={t.confirm} visibilityLabels={t} errorMessage={errors.confirm?.message} autoComplete="new-password" {...register("confirm")}/>}
        {!registration && <Link className={styles.link} style={{ alignSelf: "start" }} href={localized(locale, "/forgot-password")}>{t.forgot}</Link>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <Primary busy={isSubmitting}>{registration ? t.submitRegister : t.submitLogin}</Primary>
      </form>
      <p className={styles.footer}>{t.terms}</p>
    </>}
  </AuthShell>;
}
