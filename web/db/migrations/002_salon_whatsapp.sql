-- Hair Edit's WhatsApp number (the same as the salon phone on its Google listing).
-- Only fills it in where it was never set; Admin can change it any time.
update settings set value = '"+91 98987 81921"', updated_at = now()
where key = 'whatsapp_number' and value = 'null'::jsonb;
