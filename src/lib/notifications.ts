import crypto from "node:crypto";

export interface CredentialDeliveryResult {
  channel: "EMAIL" | "WHATSAPP";
  deliveredAutomatically: boolean;
  whatsappUrl?: string;
  message: string;
}

function normalizePhoneForWa(rawPhone: string): string {
  return rawPhone.replace(/[^\d]/g, "");
}

function getFromEmail(): string | undefined {
  return (
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    (process.env.NODE_ENV !== "production"
      ? "Mbiine Family <onboarding@resend.dev>"
      : undefined)
  );
}

export function generateTemporaryPassword(length = 12): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i += 1) {
    password += alphabet[bytes[i] % alphabet.length];
  }
  return password;
}

export async function dispatchPrivateCredentials(params: {
  fullName: string;
  email: string | null;
  phoneWhatsapp: string | null;
  channel: "EMAIL" | "WHATSAPP";
  temporaryPassword: string;
  signInUrl: string;
}): Promise<CredentialDeliveryResult> {
  const {
    fullName,
    email,
    phoneWhatsapp,
    channel,
    temporaryPassword,
    signInUrl,
  } = params;

  const privateText = [
    `Hello ${fullName}, your Mbiine Family account has been approved.`,
    `Sign in here: ${signInUrl}`,
    `Temporary password: ${temporaryPassword}`,
    `Please sign in and change your password right away.`,
  ].join("\n");

  if (channel === "EMAIL") {
    const apiKey = process.env.RESEND_API_KEY;
    const fromAddress = getFromEmail();

    if (email && apiKey && fromAddress) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [email],
          subject: "Your Mbiine Family Sign-In Details",
          text: privateText,
        }),
      });

      if (response.ok) {
        return {
          channel: "EMAIL",
          deliveredAutomatically: true,
          message: `Approved and emailed private sign-in credentials to ${email}.`,
        };
      }

      const errorText = await response.text().catch(() => "");
      console.error("Resend credential email failed:", response.status, errorText);
    }

    return {
      channel: "EMAIL",
      deliveredAutomatically: false,
      message: `Approved ${fullName}. Add RESEND_API_KEY and EMAIL_FROM (with a verified sender/domain) to send emails automatically (temp password: ${temporaryPassword}).`,
    };
  }

  const digits = phoneWhatsapp ? normalizePhoneForWa(phoneWhatsapp) : "";
  const whatsappUrl = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(privateText)}`
    : undefined;

  return {
    channel: "WHATSAPP",
    deliveredAutomatically: false,
    whatsappUrl,
    message: whatsappUrl
      ? `Approved ${fullName}. Open the private WhatsApp link to send credentials (temp password: ${temporaryPassword}).`
      : `Approved ${fullName} (temp password: ${temporaryPassword}). Add a WhatsApp number to generate a direct link.`,
  };
}