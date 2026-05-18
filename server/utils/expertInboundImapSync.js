const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

function normalizeImapPass(raw) {
  return raw ? String(raw).replace(/\s+/g, '') : '';
}

/**
 * sportez-consult-<id>@ veya konu satırındaki #id (Re/Ynt veya thread başlığı ile).
 */
function extractConsultationIdFromReply(parsed) {
  const ir = parsed.inReplyTo;
  const irStr = Array.isArray(ir) ? ir.filter(Boolean).join(' ') : ir || '';
  const ref = parsed.references;
  const refStr = Array.isArray(ref) ? ref.filter(Boolean).join(' ') : ref || '';
  const toBlob = [parsed.to?.text, parsed.cc?.text, parsed.bcc?.text].filter(Boolean).join(' ');
  const textBlob = [parsed.text, parsed.subject].filter(Boolean).join('\n');
  const blob = [irStr, refStr, toBlob, textBlob].filter(Boolean).join(' ');
  let m = blob.match(/sportez-consult-(\d+)@/i);
  if (m) return Number(m[1]);

  const subj = String(parsed.subject || '');
  const idM = subj.match(/#\s*(\d+)/);
  const looksOur = /Uzmana Sor|AdaptAI|SPORTEZ/i.test(subj);
  const replyishAnywhere =
    /\b(re|aw|sv|fw|fwd|ynt|yanıt|yanit|ilet|antwort)\s*:/i.test(subj);
  const hasThread = Boolean(irStr || refStr);

  if (idM && looksOur) return Number(idM[1]);

  // Fallback: some clients strip thread headers; recover from plain text block.
  const bodyId = textBlob.match(/(?:Kayıt|Kayit)\s*#?\s*:?\s*(\d+)/i) || textBlob.match(/#\s*(\d{1,9})\b/);
  if (bodyId && (looksOur || hasThread || replyishAnywhere)) {
    const id = Number(bodyId[1]);
    if (id) return id;
  }

  // Conservative last fallback: if we do have thread markers, allow plain #id subject.
  if (idM && (hasThread || replyishAnywhere)) return Number(idM[1]);

  return null;
}

function nonQuotedTextScore(s) {
  return String(s || '')
    .split('\n')
    .filter((l) => l.trim() && !/^>/.test(l))
    .join('\n')
    .trim().length;
}

/** Gmail TR: "… tarihinde … yazdı:" / "şunları yazdı:" — yanıt üstte veya altta olabilir */
function stripQuotedReply(text) {
  if (!text) return '';
  let t = String(text).replace(/\r\n/g, '\n');

  const trBlock = /\n[^\n]{0,360}tarihinde[^\n]{0,320}:\s*\n/i;
  if (trBlock.test(t)) {
    const parts = t.split(trBlock);
    const head = parts[0] || '';
    const tail = parts[parts.length - 1] || '';
    if (nonQuotedTextScore(head) >= 2 && nonQuotedTextScore(head) >= nonQuotedTextScore(tail)) {
      t = head;
    } else {
      t = tail;
    }
  }

  const enBlock = /^On .+ wrote:\s*$/im;
  if (enBlock.test(t)) {
    const parts = t.split(enBlock);
    const head = parts[0] || '';
    const tail = parts[parts.length - 1] || '';
    if (nonQuotedTextScore(head) >= 2 && nonQuotedTextScore(head) >= nonQuotedTextScore(tail)) {
      t = head;
    } else {
      t = tail;
    }
  }

  const lines = t.split('\n');
  const out = [];
  for (const line of lines) {
    if (/^>/.test(line)) continue;
    if (/^On .+ wrote:\s*$/i.test(line.trim())) break;
    if (/tarihinde .+ yazdı[ıi]?\s*:\s*$/i.test(line.trim())) break;
    if (/^[-_]{3,}\s*$/.test(line.trim())) break;
    if (/^________________________________/.test(line)) break;
    out.push(line);
  }
  return out.join('\n').trim();
}

function stripHtmlBlockquotes(html) {
  return String(html || '').replace(/<blockquote[\s\S]*?<\/blockquote>/gi, '\n');
}

function htmlToPlainFallback(html) {
  if (!html) return '';
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function extractReplyBody(parsed) {
  let t = parsed.text;
  if (t && t.trim().length > 2) {
    const s = stripQuotedReply(t);
    if (s.length >= 2) return s;
  }
  const html = stripHtmlBlockquotes(parsed.html || '');
  const plain = htmlToPlainFallback(html);
  return stripQuotedReply(plain);
}

async function pickCandidateUids(client, maxBatch, errors) {
  const uidSet = new Set();
  const cap = Math.min(100, Math.max(8, maxBatch));

  try {
    const unseen = await client.search({ seen: false }, { uid: true });
    if (unseen && unseen.length) {
      for (const u of unseen) uidSet.add(Number(u));
    }
  } catch (e) {
    errors.push(`search unseen: ${e.message}`);
  }

  if (client.capabilities?.has?.('X-GM-EXT-1')) {
    try {
      const raw = await client.search(
        {
          gmailRaw:
            'newer_than:30d (subject:Uzmana OR subject:AdaptAI OR subject:SPORTEZ OR subject:uzmana)'
        },
        { uid: true }
      );
      if (raw && raw.length) {
        const sorted = [...raw].map(Number).sort((a, b) => a - b);
        const slice = sorted.slice(-cap);
        for (const u of slice) uidSet.add(u);
      }
    } catch (e) {
      errors.push(`gmailRaw: ${e.message}`);
    }
  }

  if (uidSet.size === 0) {
    try {
      const since = new Date(Date.now() - 14 * 86400000);
      const recent = await client.search({ since }, { uid: true });
      if (recent && recent.length) {
        const sorted = [...recent].map(Number).sort((a, b) => a - b);
        const slice = sorted.slice(-cap);
        for (const u of slice) uidSet.add(u);
      }
    } catch (e) {
      errors.push(`search since: ${e.message}`);
    }
  }

  const sorted = [...uidSet].sort((a, b) => a - b);
  return sorted.length > cap ? sorted.slice(-cap) : sorted;
}

function extraMailboxesFromEnv() {
  const raw = process.env.EXPERT_IMAP_EXTRA_MAILBOXES;
  if (raw === '0' || raw === '') return [];
  if (raw) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return ['[Gmail]/Sent Mail', '[Gmail]/Gönderilmiş Postalar'];
}

async function resolveScanMailboxes(client) {
  const preferAll = process.env.EXPERT_IMAP_USE_ALL_MAIL !== '0';
  const mailboxSet = new Set();
  let allPath = null;
  let sentPath = null;
  try {
    const lst = await client.list();
    for (const e of lst || []) {
      const p = e.path || '';
      const su = String(e.specialUse || '').toLowerCase();
      if (su === '\\all') {
        allPath = p;
      }
      if (!allPath && (/all mail$/i.test(p) || /tüm iletiler/i.test(p))) {
        allPath = p;
      }
      if (!sentPath && (su === '\\sent' || /sent mail$/i.test(p) || /gönderilmiş/i.test(p) || /gonderilmis/i.test(p))) {
        sentPath = p;
      }
    }
  } catch (_) {}

  if (preferAll && allPath) {
    return [allPath];
  }

  const extras = extraMailboxesFromEnv();
  mailboxSet.add('INBOX');
  for (const e of extras) mailboxSet.add(e);
  if (sentPath) mailboxSet.add(sentPath);
  if (allPath && process.env.EXPERT_IMAP_INCLUDE_ALL_FALLBACK === '1') mailboxSet.add(allPath);
  return [...mailboxSet];
}

/**
 * EXPERT_IMAP_SYNC_ENABLED=1 ve IMAP kimlik bilgileri (varsayılan: SMTP ile aynı Gmail hesabı).
 * Aynı anda yalnızca bir IMAP oturumu (Gmail çakışması / istek timeout önlenir).
 */
async function runExpertImapSyncOnce(pool) {
  if (process.env.EXPERT_IMAP_SYNC_ENABLED !== '1') {
    return { ran: false, reason: 'disabled', processed: 0 };
  }

  const host = process.env.EXPERT_IMAP_HOST || 'imap.gmail.com';
  const port = Number(process.env.EXPERT_IMAP_PORT || 993);
  const user = process.env.EXPERT_IMAP_USER || process.env.SMTP_USER;
  const pass = normalizeImapPass(process.env.EXPERT_IMAP_PASS || process.env.SMTP_PASS);

  if (!user || !pass) {
    return { ran: false, reason: 'missing_imap_auth', processed: 0 };
  }

  const maxBatch = Math.min(80, Math.max(1, Number(process.env.EXPERT_IMAP_MAX_MESSAGES || 40)));
  const insecureTls = process.env.MAIL_INSECURE_TLS === '1';
  const debug = process.env.EXPERT_IMAP_DEBUG === '1';
  const connectionTimeout = Math.min(120000, Math.max(5000, Number(process.env.EXPERT_IMAP_CONNECTION_TIMEOUT_MS || 15000)));
  const greetingTimeout = Math.min(90000, Math.max(5000, Number(process.env.EXPERT_IMAP_GREETING_TIMEOUT_MS || 12000)));
  const socketTimeout = Math.min(180000, Math.max(10000, Number(process.env.EXPERT_IMAP_SOCKET_TIMEOUT_MS || 25000)));
  const authTimeout = Math.min(90000, Math.max(5000, Number(process.env.EXPERT_IMAP_AUTH_TIMEOUT_MS || 15000)));

  const client = new ImapFlow({
    host,
    port,
    secure: port === 993,
    auth: { user, pass },
    logger: false,
    disableAutoIdle: true,
    connectionTimeout,
    greetingTimeout,
    socketTimeout,
    authTimeout,
    tls: { rejectUnauthorized: !insecureTls }
  });

  let processed = 0;
  const errors = [];
  // ImapFlow emits `error` on the instance; if unhandled it can crash Node.
  client.on('error', (e) => {
    errors.push(`imap event: ${e && e.message ? e.message : 'unknown error'}`);
    if (debug) {
      console.error('[expert-imap] event error:', e && e.stack ? e.stack : e);
    }
  });

  try {
    await client.connect();
    const mailboxes = await resolveScanMailboxes(client);

    for (const box of mailboxes) {
      let lock;
      try {
        lock = await client.getMailboxLock(box);
      } catch (e) {
        errors.push(`mailbox ${box}: ${e.message}`);
        continue;
      }
      try {
        const uids = await pickCandidateUids(client, maxBatch, errors);
        if (!uids.length) continue;

        for await (const msg of client.fetch(uids, { source: true, uid: true }, { uid: true })) {
          if (!msg.source || !msg.uid) continue;
          let parsed;
          try {
            parsed = await simpleParser(msg.source);
          } catch (e) {
            errors.push(`${box} uid ${msg.uid}: parse ${e.message}`);
            continue;
          }

          const consultationId = extractConsultationIdFromReply(parsed);
          if (!consultationId) continue;

          let body = extractReplyBody(parsed);
          if (!body || body.length < 2) continue;
          const trimmed = body.slice(0, 12000);

          try {
            const [exists] = await pool.execute(
              'SELECT id, expert_feedback FROM expert_consultations WHERE id = ? LIMIT 1',
              [consultationId]
            );
            if (!exists.length) continue;

            await pool.execute(
              'UPDATE expert_consultations SET expert_feedback = ? WHERE id = ?',
              [trimmed, consultationId]
            );
            if (String(exists[0].expert_feedback || '') !== trimmed) {
              processed += 1;
              if (debug) {
                console.log(
                  `[expert-imap] güncellendi #${consultationId} ← "${String(parsed.subject || '').slice(0, 80)}" (${trimmed.length} ch)`
                );
              }
            }
            await client.messageFlagsAdd([msg.uid], ['\\Seen'], { uid: true });
          } catch (e) {
            errors.push(`${box} uid ${msg.uid}: db ${e.message}`);
          }
        }
      } finally {
        lock.release();
      }
    }
  } catch (e) {
    return {
      ran: false,
      reason: 'imap_error',
      error: e.message,
      hint:
        'IMAP zaman asimi/alive hatasi olabilir. Gmail > Ayarlar > IMAP etkin olsun; EXPERT_IMAP_* timeout degerlerini artirin.',
      processed
    };
  } finally {
    try {
      await client.logout();
    } catch (_) {}
  }

  return { ran: true, processed, errors: errors.length ? errors : undefined };
}

let imapSyncQueue = Promise.resolve();

function syncExpertRepliesFromImap(pool) {
  const p = imapSyncQueue.then(() => runExpertImapSyncOnce(pool));
  imapSyncQueue = p.catch((e) => {
    console.error('[expert-imap-queue]', e && e.stack ? e.stack : e);
  });
  return p;
}

module.exports = { syncExpertRepliesFromImap };
