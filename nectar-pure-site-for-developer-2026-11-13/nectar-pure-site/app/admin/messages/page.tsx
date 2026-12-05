import type { Metadata } from "next";
import Link from "next/link";
import { MessageActions } from "@/components/admin/MessageActions";
import { Empty, PageTitle, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { ago, fmtDateTime, waLink } from "@/lib/admin/format";
import { listMessages, type MessageStatus } from "@/lib/messages";

export const metadata: Metadata = { title: "Messages" };

const TABS: { key: MessageStatus | "all"; label: string }[] = [
  { key: "new", label: "New" },
  { key: "replied", label: "Replied" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
];

export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = (TABS.some((t) => t.key === raw) ? raw : "new") as MessageStatus | "all";
  const messages = await listMessages(status);

  return (
    <>
      <PageTitle title="Messages" sub="Sent through the Contact page. They are also emailed to you when email is connected." />
      <nav aria-label="Message status" className="mb-4 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/messages?status=${t.key}`} aria-current={t.key === status ? "true" : undefined} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${t.key === status ? "bg-forest text-white" : "bg-white text-ink/75 ring-1 ring-ink/15"}`}>
            {t.label}
          </Link>
        ))}
      </nav>

      {messages.length === 0 ? (
        <Empty>No {status === "all" ? "" : `${status} `}messages.</Empty>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="rounded-2xl bg-white p-4 ring-1 ring-ink/10">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{m.name} {m.status === "new" && <Tag>New</Tag>}</p>
                  <p className="text-sm text-ink/65">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to Nectar Pure")}`} className="text-forest underline">{m.email}</a>
                    {m.phone && <> · <a href={waLink(m.phone)} target="_blank" rel="noopener noreferrer" className="text-forest underline">WhatsApp {m.phone}</a></>}
                  </p>
                </div>
                <p className="text-xs text-ink/55" title={fmtDateTime(m.created_at)}>{ago(m.created_at)}</p>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-ink/85">{m.message}</p>
              <div className="mt-3"><MessageActions id={m.id} status={m.status} /></div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-ink/60">Your privacy policy says messages are deleted once they&apos;re dealt with. Delete old ones you no longer need.</p>
    </>
  );
}
