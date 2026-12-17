import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const BLOCKED_DOMAINS = [
  'localhost',
  'cutly.bd',
  'linkking-url-short.vercel.app',
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'is.gd',
  'cutt.ly',
  'rebrand.ly',
  'rb.gy',
  'shorturl.at',
  'pornhub.com',
  'xvideos.com',
  'xnxx.com',
  'xhamster.com',
  'redtube.com',
  'youporn.com',
  'brazzers.com',
  'chaturbate.com',
  'stripchat.com',
];

const BLOCKED_KEYWORDS = [
  'porn',
  'xxx',
  'hentai',
  'nsfw',
  'xvideos',
  'xnxx',
  'xhamster',
  'camgirl',
  'escort',
  'casino',
  'betting',
  '1xbet',
  'melbet',
  'linebet',
  'babu88',
  'jeetbuzz',
];

const MAX_PER_HOUR = 2;
const MAX_PER_DAY = 5;

function getIp(req) {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

function hashIp(ip) {
  return crypto
    .createHash('sha256')
    .update(ip + (process.env.IP_SALT || 'salt'))
    .digest('hex');
}

function randomSlug() {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(7);
  let s = '';
  for (let i = 0; i < 7; i++) s += chars[bytes[i] % chars.length];
  return s;
}

function isBlocked(hostname) {
  const h = hostname.toLowerCase().replace(/\.+$/, '');
  if (!h.includes('.')) return true;
  if (BLOCKED_DOMAINS.some((d) => h === d || h.endsWith('.' + d))) return true;
  return BLOCKED_KEYWORDS.some((k) => h.includes(k));
}

// Cloudflare family DNS answers 0.0.0.0 for known malware and adult domains
async function isUnsafeByDns(hostname) {
  try {
    const res = await fetch(
      `https://family.cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
      {
        headers: { accept: 'application/dns-json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(3000),
      }
    );
    const data = await res.json();
    return (data.Answer || []).some((a) => a.data === '0.0.0.0');
  } catch (e) {
    return false; // if Cloudflare is unreachable, keep the site working
  }
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error('TURNSTILE_SECRET_KEY is missing');
    return process.env.NODE_ENV !== 'production';
  }
  if (!token || typeof token !== 'string') return false;
  try {
    const form = new URLSearchParams();
    form.append('secret', secret);
    form.append('response', token);
    if (ip && ip !== 'unknown') form.append('remoteip', ip);
    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      { method: 'POST', body: form }
    );
    const data = await res.json();
    return data.success === true;
  } catch (e) {
    return false;
  }
}

function fail(error, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return fail('Invalid request.');
  }

  const ip = getIp(req);

  const human = await verifyTurnstile(body?.token, ip);
  if (!human) return fail('Verification failed. Please try again.');

  const raw = typeof body.url === 'string' ? body.url.trim() : '';
  if (!raw || raw.length > 2048) return fail('Please enter a valid link.');

  let parsed;
  try {
    parsed = new URL(raw);
  } catch (e) {
    return fail('Please enter a valid link.');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return fail('Only http and https links are allowed.');
  }
  if (!parsed.hostname.includes('.') || parsed.username || parsed.password) {
    return fail('This link is not allowed.');
  }
  if (/^\d+\.\d+\.\d+\.\d+\.?$/.test(parsed.hostname)) {
    return fail('Links to IP addresses are not allowed.');
  }
  if (isBlocked(parsed.hostname)) return fail('This domain is not allowed.');

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY,
    { auth: { persistSession: false } }
  );

  const ipHash = hashIp(ip);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const countSince = (since) =>
    supabase
      .from('links')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', since);

  const [hour, day] = await Promise.all([countSince(hourAgo), countSince(dayAgo)]);

  if (hour.error || day.error) {
    return fail('Could not create the link. Please try again.', 500);
  }
  if ((hour.count || 0) >= MAX_PER_HOUR || (day.count || 0) >= MAX_PER_DAY) {
    return fail('Limit reached: 2 links per hour and 5 per day. Please try again later.', 429);
  }

  if (await isUnsafeByDns(parsed.hostname)) return fail('This domain is not allowed.');

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = randomSlug();
    const { error } = await supabase
      .from('links')
      .insert({ slug, original_url: parsed.href, ip_hash: ipHash });
    if (!error) return NextResponse.json({ slug });
    if (error.code !== '23505') break;
  }
  return fail('Could not create the link. Please try again.', 500);
}
