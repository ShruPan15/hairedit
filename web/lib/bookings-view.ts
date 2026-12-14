import "server-only";
import { one, q } from "./db";
import { formatDateLong, formatTime } from "./time";
import type { BookingForMessage } from "./whatsapp";

export type BookingView = {
  id: string; code: string; status: string; starts_at: Date; ends_at: Date; price_paise: number; deposit_paise: number; duration_min: number;
  deposit_refunded: boolean; service: string; service_id: string; salon: string; salon_id: string; salon_slug: string; artist: string; artist_id: string;
  client_name: string; client_phone: string | null; client_id: string | null; source: string; notes: string | null; level: string;
};

const SELECT = `
  select b.id, b.code, b.status, b.starts_at, b.ends_at, b.price_paise, b.deposit_paise, b.duration_min, b.deposit_refunded,
         sv.name service, sv.id service_id, sl.name salon, sl.id salon_id, sl.slug salon_slug, a.name artist, a.id artist_id,
         b.client_name, b.client_phone, b.client_id, b.source, b.notes, l.name level
    from bookings b join services sv on sv.id = b.service_id join salons sl on sl.id = b.salon_id
    join artists a on a.id = b.artist_id join levels l on l.id = a.level_id`;

export const bookingById = (id: string) => one<BookingView>(`${SELECT} where b.id = $1`, [id]);
export const bookingsForClient = (clientId: string) =>
  q<BookingView>(`${SELECT} where b.client_id = $1 and b.status not in ('expired') order by b.starts_at desc`, [clientId]);
export const bookingsForDay = (from: Date, to: Date, salonId: string | null) =>
  q<BookingView>(`${SELECT} where b.starts_at >= $1 and b.starts_at < $2 and ($3::uuid is null or b.salon_id = $3) and b.status <> 'expired' order by b.starts_at`, [from, to, salonId]);

export function forMessage(b: BookingView): BookingForMessage {
  return { code: b.code, salon: b.salon, service: b.service, artist: b.artist, date: formatDateLong(b.starts_at), time: formatTime(b.starts_at), client: b.client_name };
}

export const STATUS_LABEL: Record<string, string> = {
  held: "Awaiting deposit", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", no_show: "No-show", expired: "Expired",
};
