import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { ownerOnly, str } from "@/lib/admin";
import { q } from "@/lib/db";
import { clickToChat } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Admin · Messages", robots: { index: false } };

async function remove(form: FormData) {
  "use server";
  await ownerOnly();
  await q("delete from contact_messages where id = $1", [str(form, "id")]);
  revalidatePath("/admin/messages");
}

export default async function Messages() {
  await ownerOnly();
  const list = await q<{ id: string; name: string; phone: string | null; email: string | null; message: string; at: string }>(
    "select id, name, phone, email, message, to_char(created_at at time zone 'Asia/Kolkata','DD Mon YYYY, HH12:MI am') as at from contact_messages order by created_at desc limit 200",
  );
  return (
    <>
      <h1 className="admin-h">Messages</h1>
      <p className="hint">From the contact form. Delete a message once it has been dealt with; personal details are not kept longer than needed.</p>
      {list.length === 0 && <p className="muted">No messages.</p>}
      {list.map((m) => (
        <article key={m.id} className="admin-card">
          <p><strong>{m.name}</strong> <span className="muted">· {m.at}</span></p>
          <p style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
          <div className="cluster">
            {(() => { const wa = clickToChat.link(m.phone, `Hello ${m.name}, this is Hair Edit replying to your message.`); return wa ? <a className="btn btn-outline btn-sm" href={wa} target="_blank" rel="noopener">WhatsApp {m.phone}</a> : m.phone ? <span>{m.phone}</span> : null; })()}
            {m.email && <a className="btn btn-outline btn-sm" href={`mailto:${m.email}`}>Email {m.email}</a>}
            <form action={remove}><input type="hidden" name="id" value={m.id} /><button className="btn btn-outline btn-sm">Delete</button></form>
          </div>
        </article>
      ))}
    </>
  );
}
