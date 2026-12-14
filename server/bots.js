const { Blob } = require("buffer");

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const msg = data.description || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

async function postForm(url, form) {
  const res = await fetch(url, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const msg = data.description || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

function baseUrl(channel, token) {
  if (channel === "telegram") return `https://api.telegram.org/bot${token}`;
  if (channel === "bale") return `https://tapi.bale.ai/bot${token}`;
  throw new Error("Unknown channel");
}

async function sendText(channel, token, chatId, text) {
  return postJson(`${baseUrl(channel, token)}/sendMessage`, {
    chat_id: chatId,
    text,
  });
}

async function sendPdf(channel, token, chatId, filename, buffer, caption) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) form.append("caption", caption);
  form.append("document", new Blob([buffer], { type: "application/pdf" }), filename);
  return postForm(`${baseUrl(channel, token)}/sendDocument`, form);
}

module.exports = { sendText, sendPdf };
