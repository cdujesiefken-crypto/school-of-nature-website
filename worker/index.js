// Cloudflare Worker: liefert die statische Website aus (Assets) und verarbeitet das Anfrageformular.
// Versand wahlweise über
//   a) Cloudflare Email Routing (Binding "MAIL", siehe wrangler.jsonc) oder
//   b) Resend (Secret RESEND_API_KEY via `wrangler secret put RESEND_API_KEY`).
import { EmailMessage } from 'cloudflare:email';

const clean = (v, max = 5000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const oneLine = (v, max = 200) => clean(v, max).replace(/[\n\t]+/g, ' ');
const isMail = (v) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v);

function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/.{76}/g, '$&\r\n');
}
const encHeader = (s) => `=?UTF-8?B?${b64(s).replace(/\r\n/g, '')}?=`;

async function send(env, { subject, text, replyTo }) {
  const to = env.MAIL_TO, from = env.MAIL_FROM;
  if (env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: `${env.SITE_NAME} <${from}>`, to: to.split(','), reply_to: replyTo, subject, text }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
    return;
  }
  if (env.MAIL) {
    const domain = from.split('@')[1];
    const raw = [
      `From: ${encHeader(env.SITE_NAME)} <${from}>`, `To: ${to}`, `Reply-To: ${replyTo}`,
      `Subject: ${encHeader(subject)}`, `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@${domain}>`, 'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(text),
    ].join('\r\n');
    await env.MAIL.send(new EmailMessage(from, to, raw));
    return;
  }
  throw new Error('Kein Mailversand konfiguriert (MAIL-Binding oder RESEND_API_KEY fehlt)');
}

async function contact(request, env) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const reply = (ok, message, status = ok ? 200 : 400) =>
    wantsJson
      ? Response.json({ ok, message }, { status })
      : Response.redirect(new URL(ok ? env.THANKS_PATH || '/' : env.CONTACT_PATH || '/', request.url), 303);

  let f;
  try { f = await request.formData(); } catch { return reply(false, 'Ungültige Anfrage.'); }
  // Spam-Schutz: Honeypot + Mindest-Ausfüllzeit (3 s)
  const ts = Number(f.get('ts') || 0);
  if (f.get('website') || (ts && Date.now() - ts < 3000)) return reply(true, env.MSG_OK);

  const name = oneLine(f.get('name'), 120), email = oneLine(f.get('email'), 200), phone = oneLine(f.get('phone'), 60);
  const subject = oneLine(f.get('subject') || 'Anfrage', 120), message = clean(f.get('message')), context = oneLine(f.get('context'), 200);
  if (!name || !isMail(email) || message.length < 5 || !f.get('consent')) return reply(false, env.MSG_INVALID);
  if ((message.match(/https?:\/\//g) || []).length > 4) return reply(false, env.MSG_INVALID);

  const page = request.headers.get('referer') || '';
  const lines = [`Neue Anfrage über ${env.SITE_NAME}`, '', `Anliegen: ${subject}`];
  if (context) lines.push(`Kontext: ${context}`);
  lines.push(`Name: ${name}`, `E-Mail: ${email}`);
  if (phone) lines.push(`Telefon: ${phone}`);
  if (page) lines.push(`Seite: ${page}`);
  lines.push('', message, '', '—', `Einwilligung Datenschutz: ja · ${new Date().toISOString()}`);
  const text = lines.join('\n');
  try {
    await send(env, { subject: `[${env.SITE_NAME}] ${subject} – ${name}`, text, replyTo: email });
    return reply(true, env.MSG_OK);
  } catch (e) {
    console.error('Mailversand fehlgeschlagen', e);
    return reply(false, env.MSG_FAIL, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Kanonische Domain erzwingen (ohne www → mit www bzw. umgekehrt, je nach CANONICAL_HOST)
    if (env.CANONICAL_HOST && url.hostname !== env.CANONICAL_HOST && !url.hostname.endsWith('.workers.dev') && url.hostname !== 'localhost') {
      url.hostname = env.CANONICAL_HOST; url.protocol = 'https:'; url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
      return contact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
