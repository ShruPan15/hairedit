/**
 * Click-to-chat links. Nothing is ever sent automatically: the link opens WhatsApp with the
 * text pre-filled and the person presses send. A WhatsApp Business Platform sender can later
 * implement `WhatsAppChannel.send` without changing the places that build messages.
 */
export interface WhatsAppChannel {
  link(number: string | null, message: string): string | null;
  send?(number: string, message: string): Promise<void>; // future: Business Platform API
}

export const clickToChat: WhatsAppChannel = {
  link(number, message) {
    if (!number) return null;
    const digits = number.replace(/\D/g, "");
    if (digits.length < 10) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  },
};

export type BookingForMessage = {
  code: string; salon: string; service: string; artist: string; date: string; time: string; client?: string;
};

export const messages = {
  general: () => "Hello Hair Edit, I have a question.",
  /** Client → salon, from the confirmation page. */
  bookingFromClient: (b: BookingForMessage) =>
    `Hello Hair Edit, my booking ${b.code}:\n${b.service} with ${b.artist}\n${b.salon}\n${b.date} at ${b.time}`,
  /** Salon → client, from Admin. */
  confirmation: (b: BookingForMessage) =>
    `Hello ${b.client ?? ""}, your Hair Edit booking ${b.code} is confirmed:\n${b.service} with ${b.artist}\n${b.salon}\n${b.date} at ${b.time}\nFree cancellation up to 24 hours before.`,
  reminder: (b: BookingForMessage) =>
    `Hello ${b.client ?? ""}, a reminder of your Hair Edit appointment ${b.code}:\n${b.service} with ${b.artist}\n${b.salon}\n${b.date} at ${b.time}. See you soon!`,
};

/** For client-side links to the salon's own number. */
export function salonChatLink(number: string | null, message = messages.general()) {
  return clickToChat.link(number, message);
}
