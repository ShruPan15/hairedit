import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bool, opt, ownerOnly, str } from "@/lib/admin";
import { q, tx } from "@/lib/db";
import { WEEKDAYS } from "@/lib/catalog";

export const metadata: Metadata = { title: "Admin · Artists", robots: { index: false } };

async function saveArtist(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const name = str(form, "name");
  const level = str(form, "level");
  if (!name || !level) redirect("/admin/artists?error=" + encodeURIComponent("Name and level are required."));
  await tx(async (c) => {
    const artistId = id
      ? (await c.query("update artists set name=$2, level_id=$3, active=$4 where id=$1 returning id", [id, name, level, bool(form, "active")])).rows[0].id
      : (await c.query("insert into artists (name, level_id, active) values ($1,$2,$3) returning id", [name, level, bool(form, "active")])).rows[0].id;
    await c.query("delete from artist_schedules where artist_id = $1", [artistId]);
    for (let d = 0; d < 7; d++) {
      const salon = str(form, `salon${d}`);
      const s = str(form, `starts${d}`), e = str(form, `ends${d}`);
      if (salon && s && e && e > s) {
        await c.query("insert into artist_schedules (artist_id, salon_id, weekday, starts, ends) values ($1,$2,$3,$4,$5)", [artistId, salon, d, s, e]);
      }
    }
    await c.query("delete from artist_services where artist_id = $1", [artistId]);
    for (const sv of form.getAll("services")) await c.query("insert into artist_services values ($1,$2)", [artistId, String(sv)]);
  });
  revalidatePath("/", "layout");
  redirect("/admin/artists?ok=1");
}

export default async function Artists({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await ownerOnly();
  const sp = await searchParams;
  const [artists, levels, salons, services, sched, links] = await Promise.all([
    q<{ id: string; name: string; level_id: string; active: boolean }>("select a.id, a.name, a.level_id, a.active from artists a join levels l on l.id = a.level_id order by a.active desc, l.rank desc, a.name"),
    q<{ id: string; name: string }>("select id, name from levels order by rank"),
    q<{ id: string; name: string }>("select id, name from salons order by sort, name"),
    q<{ id: string; name: string }>("select id, name from services where active order by name"),
    q<{ artist_id: string; salon_id: string; weekday: number; starts: string; ends: string }>("select artist_id, salon_id, weekday, to_char(starts,'HH24:MI') starts, to_char(ends,'HH24:MI') ends from artist_schedules"),
    q<{ artist_id: string; service_id: string }>("select artist_id, service_id from artist_services"),
  ]);
  const form = (a?: (typeof artists)[number]) => {
    const k = a?.id ?? "new";
    return (
      <form action={saveArtist} className="stack">
        {a && <input type="hidden" name="id" value={a.id} />}
        <div className="admin-grid">
          <div className="field"><label htmlFor={`n-${k}`}>Name</label><input id={`n-${k}`} name="name" className="input" defaultValue={a?.name} required /></div>
          <div className="field"><label htmlFor={`l-${k}`}>Level</label>
            <select id={`l-${k}`} name="level" className="select" defaultValue={a?.level_id ?? ""} required><option value="" disabled>Choose…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
          <label className="check"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> Taking bookings</label>
        </div>
        <div className="table-wrap"><table className="table admin-table">
          <thead><tr><th>Day</th><th>Works at</th><th>From</th><th>To</th></tr></thead>
          <tbody>{WEEKDAYS.map((d, i) => {
            const s = sched.find((x) => x.artist_id === a?.id && x.weekday === i);
            return (
              <tr key={d}>
                <td>{d}</td>
                <td><select name={`salon${i}`} className="select" defaultValue={s?.salon_id ?? ""} aria-label={`${d} salon`}><option value="">Day off</option>{salons.map((sl) => <option key={sl.id} value={sl.id}>{sl.name}</option>)}</select></td>
                <td><input type="time" name={`starts${i}`} className="input" defaultValue={s?.starts ?? "10:00"} aria-label={`${d} from`} /></td>
                <td><input type="time" name={`ends${i}`} className="input" defaultValue={s?.ends ?? "19:00"} aria-label={`${d} to`} /></td>
              </tr>
            );
          })}</tbody>
        </table></div>
        <fieldset style={{ border: 0, padding: 0 }}>
          <legend className="label">Services offered</legend>
          <div className="admin-grid">
            {services.map((sv) => (
              <label key={sv.id} className="check"><input type="checkbox" name="services" value={sv.id} defaultChecked={links.some((x) => x.artist_id === a?.id && x.service_id === sv.id)} /> {sv.name}</label>
            ))}
          </div>
        </fieldset>
        <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>{a ? "Save artist" : "Add artist"}</button>
      </form>
    );
  };
  return (
    <>
      <h1 className="admin-h">Artists &amp; schedules</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">Saved.</p>}
      {!levels.length && <p className="alert alert-info">Add artist levels first in <a href="/admin/services">Services &amp; prices</a>.</p>}
      <p className="hint">An artist can work at different salons on different days. Bookings never overlap for one artist, whichever salon they are in. Changing a schedule doesn&rsquo;t move existing bookings.</p>
      {artists.map((a) => (
        <details key={a.id} className="admin-card">
          <summary className="h3" style={{ cursor: "pointer" }}>{a.name} · {levels.find((l) => l.id === a.level_id)?.name}{!a.active && " (not taking bookings)"}</summary>
          {form(a)}
        </details>
      ))}
      <section className="admin-card"><h2 className="h3">Add an artist</h2>{form()}</section>
    </>
  );
}
