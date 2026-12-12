// Sends email through Brevo's API.
// If no key is set up yet, the email is printed in the server terminal instead.
export async function sendMail({ to, subject, text, html, replyTo }) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.MAIL_FROM;

  if (!key || !from) {
    console.log("\n--- EMAIL (not sent: mail is not set up yet) ---");
    console.log(`To: ${to}`);
    if (replyTo) console.log(`Reply-To: ${replyTo.name ? `${replyTo.name} ` : ""}<${replyTo.email}>`);
    console.log(`Subject: ${subject}\n`);
    console.log(text);
    console.log("------------------------------------------------\n");
    return { sent: false };
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": key,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME || "Portify", email: from },
      to: [{ email: to }],
      ...(replyTo ? { replyTo: { email: replyTo.email, name: replyTo.name || undefined } } : {}),
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    throw new Error(`Email provider returned ${res.status}`);
  }
  return { sent: true };
}