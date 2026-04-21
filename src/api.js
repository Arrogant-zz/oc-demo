const json = (body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function startTask({ taskId, description, id, clientFullName }) {
  const res = await fetch('/api/v1/task', json({ taskId, description, id, clientFullName }));
  if (!res.ok) throw new Error(`POST /api/v1/task failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

export async function sendMessage({ taskId, message }) {
  const res = await fetch('/api/v1/chat', json({ taskId, message }));
  if (!res.ok) throw new Error(`POST /api/v1/chat failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

export async function fetchMessages() {
  const res = await fetch('/api/v1/ui/messages');
  if (!res.ok) throw new Error(`GET /api/v1/ui/messages failed: ${res.status}`);
  const data = await res.json().catch(() => []);
  if (Array.isArray(data)) return data;
  return data.messages ?? [];
}
