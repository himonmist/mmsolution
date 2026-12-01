"use client";
import { useState, useTransition } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { sendTestEmailAction } from "@/app/admin/actions";

export function EmailNotifications({ configured, to, sender }: { configured: boolean; to: string; sender: string | null }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-ink"><Mail className="h-4 w-4 text-brand-blue" />E-mail notifications</h2>
          <p className="mt-1 text-sm text-slate">Every website inquiry (contact, product, networking project and quotation forms) is saved here and e-mailed to the address below.</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${configured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{configured ? "SMTP connected" : "SMTP not configured"}</span>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-mist p-3"><dt className="text-xs font-bold uppercase tracking-wider text-slate">Notifications go to</dt><dd className="mt-1 font-semibold text-ink">{to}</dd></div>
        <div className="rounded-xl bg-mist p-3"><dt className="text-xs font-bold uppercase tracking-wider text-slate">Sent from</dt><dd className="mt-1 font-semibold text-ink">{sender ?? "—"}</dd></div>
      </dl>
      <p className="mt-3 text-xs text-slate">The recipient follows the Contact e-mail above (or the <code>INQUIRY_NOTIFY_TO</code> variable). SMTP credentials are set as hosting environment variables, never in the CMS.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending} onClick={() => start(async () => { const r = await sendTestEmailAction(); setMsg({ ok: r.ok, t: r.ok ? r.message! : r.error! }); })} className="btn btn-blue">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send test e-mail
        </button>
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.t}</span>}
      </div>
    </section>
  );
}
