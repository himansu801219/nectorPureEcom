"use client";
import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactSchema } from "@/lib/validation";
import { Field, textareaClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { TurnstileBox, useTurnstile } from "@/components/ui/Turnstile";
import { contact as copy } from "@/content/site-copy";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "", message: "", website: "" },
  });

  const ts = useTurnstile();

  const onSubmit = handleSubmit(async (values) => {
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken: ts.token() }),
      });
      if (!res.ok) throw new Error();
      reset();
      setState("sent");
    } catch {
      setState("error");
    } finally {
      ts.reset(); // Turnstile tokens work once.
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-4 rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-ink/5 sm:grid-cols-2 md:p-8">
      <Field id="c-name" label={copy.form.name} autoComplete="name" error={errors.name?.message} {...register("name")} />
      <Field id="c-email" label={copy.form.email} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Field id="c-phone" label={copy.form.phone} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" error={errors.phone?.message} className="sm:col-span-2" {...register("phone")} />
      <div className="sm:col-span-2">
        <label htmlFor="c-message" className="text-sm font-semibold text-ink">{copy.form.message}</label>
        <textarea
          id="c-message"
          rows={5}
          maxLength={2000}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "c-message-error" : undefined}
          className={textareaClass}
          {...register("message")}
        />
        {errors.message && <p id="c-message-error" className="mt-1 text-sm font-medium text-purity-red">{errors.message.message}</p>}
      </div>
      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>
      <TurnstileBox ts={ts} className="sm:col-span-2" />
      <button type="submit" disabled={state === "sending"} className="min-h-12 rounded-full bg-forest px-6 font-display text-lg font-bold text-white transition hover:bg-forest-deep disabled:opacity-60 sm:col-span-2">
        {state === "sending" ? copy.form.sending : copy.form.submit}
      </button>
      <p className="text-sm text-ink/70 sm:col-span-2">
        {copy.form.notice}{" "}
        <Link href="/privacy-policy" className="font-semibold text-forest underline underline-offset-2">{copy.form.noticeLink}</Link>.
      </p>
      <div aria-live="polite" className="sm:col-span-2">
        {state === "sent" && <p className="flex items-center gap-2 font-medium text-forest"><Icon name="check" /> {copy.form.success}</p>}
        {state === "error" && <p role="alert" className="flex items-center gap-2 font-medium text-purity-red"><Icon name="alert" /> {copy.form.error}</p>}
      </div>
    </form>
  );
}
