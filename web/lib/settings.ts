import { q, type Db, pool } from "./db";

export type Settings = {
  deposit_threshold_paise: number | null;
  deposit_percent: number;
  cancel_window_hours: number;
  hold_minutes: number;
  member_discount_percent: number;
  recent_visit_discount_percent: number;
  recent_visit_days: number;
  shipping_fee_paise: number | null;
  delivery_time_text: string | null;
  return_window_days: number | null;
  whatsapp_number: string | null;
  contact_email: string | null;
  social_links: { label: string; url: string }[];
  slot_step_minutes: number;
};

export async function getSettings(db: Db = pool()): Promise<Settings> {
  const rows = await q<{ key: string; value: unknown }>("select key, value from settings", [], db);
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Settings;
}

export async function setSetting(key: keyof Settings, value: unknown, db: Db = pool()) {
  await q("insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [key, JSON.stringify(value)], db);
}
