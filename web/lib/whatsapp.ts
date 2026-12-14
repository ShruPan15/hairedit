import { site } from "./site";

/**
 * Builds a click-to-chat link. Messages are never sent automatically: the link only opens
 * WhatsApp with text pre-filled. A future WhatsApp Business Platform sender can implement
 * the same `WhatsAppChannel` interface without changing callers.
 */
export interface WhatsAppChannel {
  link(message: string): string | null;
}

export const clickToChat: WhatsAppChannel = {
  link(message) {
    const n = site.whatsappNumber;
    if (typeof n !== "string") return null; // number not supplied yet
    return `https://wa.me/${n.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
  },
};
