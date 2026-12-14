import "server-only";

/**
 * Delivery of sign-in codes. In development codes are logged (and shown on screen).
 * Production needs an SMS provider for mobile numbers and an email provider for emails:
 * set OTP_SMS_WEBHOOK / OTP_EMAIL_WEBHOOK to a small adapter for MSG91, Twilio, Resend, etc.
 */
export async function sendOtp(target: string, code: string) {
  const isEmail = target.includes("@");
  const hook = isEmail ? process.env.OTP_EMAIL_WEBHOOK : process.env.OTP_SMS_WEBHOOK;
  if (!hook) {
    if (process.env.NODE_ENV === "production" && process.env.DEV_SHOW_OTP !== "1") {
      throw new Error(`Sign-in by ${isEmail ? "email" : "mobile"} is not set up yet.`);
    }
    console.info(`[dev] sign-in code for ${target}: ${code}`);
    return;
  }
  const res = await fetch(hook, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OTP_WEBHOOK_TOKEN ?? ""}` },
    body: JSON.stringify({ to: target, code, message: `Your Hair Edit sign-in code is ${code}. It expires in 10 minutes.` }),
  });
  if (!res.ok) throw new Error("Could not send the code. Please try again.");
}
