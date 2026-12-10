export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, description: 'Method not allowed' });
  }

  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID   = process.env.TELEGRAM_CHAT_ID;

  if (!BOT_TOKEN || !CHAT_ID) {
    return res.status(500).json({ ok: false, description: 'Server not configured' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const { image, filename } = body || {};

  if (!image || typeof image !== 'string') {
    return res.status(400).json({ ok: false, description: 'No image' });
  }

  let buffer;
  try {
    const base64 = image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    buffer = Buffer.from(base64, 'base64');
  } catch {
    return res.status(400).json({ ok: false, description: 'Bad image data' });
  }

  if (!buffer.length) return res.status(400).json({ ok: false, description: 'Empty image' });
  if (buffer.length > 4 * 1024 * 1024) return res.status(413).json({ ok: false, description: 'Too big' });

  try {
    const form = new FormData();
    form.append('chat_id', CHAT_ID);
    form.append('photo', new Blob([buffer], { type: 'image/jpeg' }), filename || 'photo.jpg');

    const tg = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
      method: 'POST',
      body: form
    });
    const data = await tg.json().catch(() => ({}));

    if (!tg.ok || !data.ok) {
      return res.status(502).json({ ok: false, description: data.description || 'Telegram failed' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, description: 'Server error' });
  }
}
