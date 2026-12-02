// Proxy Gemini cho BE (Render Singapore bị Google chặn "User location is not supported").
// BE đặt Gemini__BaseUrl = https://<domain-fe>/api/gemini; key Gemini do BE gửi trong header x-goog-api-key
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' })
  const path = String(req.query.path || '')
  // Chỉ chuyển tiếp lệnh generateContent của Gemini
  if (!/^v1beta\/models\/[\w.-]+:generateContent$/.test(path)) return res.status(404).json({ error: 'Not found' })

  const r = await fetch(`https://generativelanguage.googleapis.com/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': req.headers['x-goog-api-key'] || '' },
    body: JSON.stringify(req.body),
  })
  res
    .status(r.status)
    .setHeader('Content-Type', 'application/json')
    .send(await r.text())
}
