import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

function getFromAddress() {
  return process.env.RESEND_FROM || "Mbiine Family <onboarding@resend.dev>";
}

export async function sendJoinRequestReceivedEmail(params: {
    to: string;
    fullName: string;
}) {
    const apiKey = process.env.RESEND_API_KEY;
    const fromAddress =
        process.env.EMAIL_FROM ||
        process.env.RESEND_FROM ||
        "Mbiine Family <onboarding@resend.dev>";

    if (!apiKey) {
        console.warn("RESEND_API_KEY not set; skipping join request email.");
        return { skipped: true as const };
    }

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from: fromAddress,
            to: [params.to],
            subject: "Mbiine Family Portal — Join Request Received",
            text: [
                `Hello ${params.fullName},`,
                "",
                "We have received your request to join the Mbiine Family portal.",
                "An Elder or Family Admin will verify your family connection and send your sign-in details privately.",
            ].join("\n"),
        }),
    });

    if (!response.ok) {
        const details = await response.text().catch(() => "");
        throw new Error(`Resend HTTP ${response.status}: ${details}`);
    }

    return { skipped: false as const };
}

export async function sendApprovalCredentialsEmail(params: {
  to: string;
  fullName: string;
  temporaryPassword: string;
  signInUrl: string;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not set; skipping approval email.");
    return { skipped: true as const };
  }

  const { data, error } = await resend.emails.send({
    from: getFromAddress(),
    to: [params.to],
    subject: "Welcome to Mbiine Family Portal — Account Approved",
    html: `
      <div style="font-family: sans-serif; line-height: 1.5;">
        <h2>Welcome, ${escapeHtml(params.fullName)}!</h2>
        <p>Your request to join the <strong>Mbiine Family</strong> portal has been approved.</p>
        <p><strong>Sign-in Email:</strong> ${escapeHtml(params.to)}<br />
        <strong>Temporary Password:</strong> <code>${escapeHtml(params.temporaryPassword)}</code></p>
        <p>Please <a href="${escapeHtml(params.signInUrl)}">sign in here</a>. You will be prompted to set your own password on your first login.</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return { skipped: false as const, id: data?.id };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}