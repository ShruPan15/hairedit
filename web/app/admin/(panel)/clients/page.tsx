import Link from "next/link";
import type { Metadata } from "next";
import { staffOrLogin } from "@/lib/admin";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Clients", robots: { index: false } };

export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await staffOrLogin();
  const term = ((await searchParams).q ?? "").trim();
  const digits = term.replace(/\D/g, "").slice(-10);
  const rows = term
    ? await q<{ id: string; name: string | null; phone: string | null; email: string | null; strand: string | null }>(
        `select u.id, u.name, u.phone, u.email,
                (select case when c.consultation_completed and c.strand_test = 'pass' then 'pass' else c.strand_test end
                   from consultations c where c.client_id = u.id order by c.recorded_at desc limit 1) strand
           from users u
          where u.role = 'client' and (u.name ilike $1 or u.email ilike $1 or ($2 <> '' and u.phone like '%' || $2))
          order by u.name nulls last limit 50`,
        [`%${term}%`, digits],
      )
    : [];
  return (
    <>
      <h1 className="admin-h">Clients &amp; consultations</h1>
      <form className="admin-card cluster" action="/admin/clients">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" className="input" placeholder="Name, mobile or email" defaultValue={term} style={{ maxWidth: 360 }} />
        <button className="btn btn-dark">Search</button>
      </form>
      {term && (rows.length ? (
        <div className="table-wrap admin-card">
          <table className="table">
            <thead><tr><th>Name</th><th>Mobile</th><th>Email</th><th>Strand test</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}><td><Link href={`/admin/clients/${r.id}`}>{r.name ?? "(no name)"}</Link></td><td>{r.phone ?? "—"}</td><td>{r.email ?? "—"}</td><td>{r.strand ?? "—"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="empty-state">No clients found.</p>)}
    </>
  );
}
