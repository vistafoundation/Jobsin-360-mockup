export function Inbox({ company }: { company?: string }) {
  return <section aria-label={company ? "Work inbox" : "My inbox"} className="rounded-2xl border border-[#dce6e3] bg-white p-6">
    <h2 className="text-xl font-bold">{company ? "Work inbox" : "My inbox"}</h2>
    <p className="mt-2 text-sm text-[#526579]">{company ? `No work conversations for ${company} yet.` : "No personal conversations yet."}</p>
  </section>;
}
