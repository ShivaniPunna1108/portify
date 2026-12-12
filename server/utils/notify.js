import Portfolio from "../models/Portfolio.js";
import User from "../models/User.js";
import { sendMail } from "./mailer.js";

const clientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Keep line breaks and control characters out of names used in subjects
const oneLine = (s) => String(s).replace(/[\r\n\t]+/g, " ").trim();

// At most 10 notification emails per portfolio per hour
const hits = new Map();
const allow = (key) => {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const hit = hits.get(key);
  if (!hit || hit.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (hit.count >= 10) return false;
  hit.count += 1;
  return true;
};

export async function notifyNewMessage(portfolioId, { name, email, message }) {
  const portfolio = await Portfolio.findById(portfolioId).select("user notifyOnMessage");
  if (!portfolio || portfolio.notifyOnMessage === false) return;
  if (!allow(String(portfolioId))) return;

  // Only email addresses that were verified
  const owner = await User.findById(portfolio.user).select("name email emailVerified");
  if (!owner || !owner.emailVerified) return;

  const sender = oneLine(name).slice(0, 80);
  const excerpt = message.length > 300 ? `${message.slice(0, 300)}...` : message;
  const inbox = `${clientUrl()}/inbox`;

  await sendMail({
    to: owner.email,
    replyTo: { email, name: sender },
    subject: `New message from ${sender} on your Portify portfolio`,
    text: `Hi ${owner.name},\n\n${sender} (${email}) sent you a message:\n\n${excerpt}\n\nRead it and reply in your Inbox:\n${inbox}\n\nYou can also reply to this email to answer them directly.\n\nTo stop these emails, turn off notifications at the top of your Inbox.`,
    html: `
<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;color:#14142b">
  <h2 style="margin:0 0 12px">portify.</h2>
  <p>Hi ${esc(owner.name)},</p>
  <p><strong>${esc(sender)}</strong> (${esc(email)}) sent you a message:</p>
  <blockquote style="margin:12px 0;padding:10px 14px;border-left:4px solid #6c4de6;background:#f6f3ff;white-space:pre-wrap">${esc(excerpt)}</blockquote>
  <p><a href="${inbox}" style="display:inline-block;padding:12px 22px;background:#6c4de6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Open my Inbox</a></p>
  <p style="color:#666;font-size:13px">You can also reply to this email to answer them directly. To stop these emails, turn off notifications at the top of your Inbox.</p>
</div>`,
  });
}