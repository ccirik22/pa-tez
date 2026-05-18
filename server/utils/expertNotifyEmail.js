const fs = require('fs');
const nodemailer = require('nodemailer');

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Uzmana Sor bildirimi — sunucu .env (Gmail uygulama şifresi güvenli).
 * SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS
 * EXPERT_NOTIFY_EMAIL=celil.cirik.7@gmail.com (alıcı)
 * mediaAttachment: { path, filename, contentType } — diske yazılmış dosya (PT Gmail’de ek + mümkünse gömülü resim)
 */
async function notifyExpertConsultByEmail({
  consultationId,
  userName,
  userId,
  message,
  mediaUrl,
  mediaAttachment,
  replyLink,
  mobileReplyLink
}) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const passRaw = process.env.SMTP_PASS;
  const pass = passRaw ? String(passRaw).replace(/\s+/g, '') : '';
  const to = process.env.EXPERT_NOTIFY_EMAIL || 'celil.cirik.7@gmail.com';

  if (!host || !user || !pass) {
    return {
      sent: false,
      skipped: true,
      hint: 'E-posta için proje kökündeki .env dosyasına SMTP_HOST, SMTP_USER, SMTP_PASS ekleyip sunucuyu yeniden başlatın (client/.env.local değil).'
    };
  }

  try {
    const insecureTls = process.env.MAIL_INSECURE_TLS === '1';
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: { user, pass },
      tls: { rejectUnauthorized: !insecureTls }
    });

    const midDomain = String(process.env.MAIL_MESSAGE_ID_DOMAIN || 'adaptai.local').replace(
      /[^a-zA-Z0-9.-]/g,
      ''
    ) || 'adaptai.local';
    const messageId = `sportez-consult-${consultationId}@${midDomain}`;

    const subject = `[AdaptAI] Uzmana Sor #${consultationId} — ${userName}`;
    const att = mediaAttachment;
    const hasMediaFile = att && att.path && fs.existsSync(att.path);

    const text = [
      `AdaptAI / SPORTEZ — Uzmana Sor`,
      `Kayıt #: ${consultationId}`,
      `Kullanıcı: ${userName} (id: ${userId})`,
      '',
      'Mesaj:',
      message || '(boş)',
      '',
      hasMediaFile
        ? 'Medya: E-postaya dosya eki olarak eklendi (Gmail’de ataç).'
        : mediaUrl
          ? `Medya (sadece link): ${mediaUrl}`
          : 'Medya: yok',
      '',
      replyLink
        ? `Hızlı yanıt (IMAP gerektirmez): ${replyLink}`
        : 'Hızlı yanıt bağlantısı: kapalı',
      mobileReplyLink
        ? `Mobil app hızlı yanıt: ${mobileReplyLink}`
        : 'Mobil app linki: kapalı'
    ].join('\n');

    const attachments = [];
    let mediaHtml = 'Medya yok';
    if (hasMediaFile) {
      const safeName = String(att.filename || 'medya').replace(/[^\w.\-()+ ]/g, '_').slice(0, 180);
      const mime = String(att.contentType || 'application/octet-stream');
      const inlineImage = /^image\/(jpeg|png|gif|webp)$/i.test(mime);
      const cid = inlineImage ? `consult-${consultationId}-media@sportez` : null;
      attachments.push({
        filename: safeName || 'medya',
        path: att.path,
        contentType: mime,
        ...(cid ? { cid } : {})
      });
      if (cid) {
        mediaHtml = `<p><b>Medya (önizleme):</b></p><p><img src="cid:${cid}" alt="Kullanıcı medyası" style="max-width:100%;max-height:520px;border-radius:8px;border:1px solid #ddd"/></p>`;
      } else {
        mediaHtml =
          '<p><b>Medya:</b> Video veya dosya <b>ekte</b> (Gmail’de ataç olarak görünür).</p>';
      }
      if (mediaUrl) {
        mediaHtml += `<p><small>Tarayıcı linki: <a href="${escapeHtml(mediaUrl)}">${escapeHtml(
          mediaUrl
        )}</a></small></p>`;
      }
    } else if (mediaUrl) {
      mediaHtml = `<a href="${escapeHtml(mediaUrl)}">${escapeHtml(mediaUrl)}</a>`;
    }

    const replyHtml = replyLink
      ? `<p><a href="${escapeHtml(
          replyLink
        )}" style="display:inline-block;background:#111;color:#fff;padding:10px 14px;border-radius:8px;text-decoration:none">Siteye hızlı yanıt yaz</a><br/><small>IMAP beklemeden yanıtı doğrudan kaydeder.</small></p>`
      : '';
    const mobileReplyHtml = mobileReplyLink
      ? `<p><a href="${escapeHtml(
          mobileReplyLink
        )}" style="display:inline-block;background:#5b1a8f;color:#fff;padding:10px 14px;border-radius:8px;text-decoration:none">Uygulamada hızlı yanıtla</a><br/><small>App'i acip yaniti direkt kaydeder.</small></p>`
      : '';

    const html = `<p><b>Kayıt</b> #${consultationId}<br/><b>Kullanıcı:</b> ${escapeHtml(
      userName
    )} (id: ${userId})</p>${replyHtml}${mobileReplyHtml}<p><b>Mesaj:</b></p><pre style="white-space:pre-wrap">${escapeHtml(
      message
    )}</pre>${mediaHtml.startsWith('<p>') ? mediaHtml : `<p><b>Medya:</b><br/>${mediaHtml}</p>`}`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to,
      subject,
      text,
      html,
      messageId,
      attachments: attachments.length ? attachments : undefined
    });

    return { sent: true, skipped: false };
  } catch (e) {
    console.error('[expert-consult] E-posta:', e.message);
    return { sent: false, skipped: false, error: e.message };
  }
}

module.exports = { notifyExpertConsultByEmail };
