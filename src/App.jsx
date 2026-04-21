import { useEffect, useRef, useState } from 'react';
import { startTask, sendMessage, fetchMessages } from './api.js';
import './App.css';

const POLL_INTERVAL_MS = 2000;

export default function App() {
  const [task, setTask] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);

  const [form, setForm] = useState({
    taskId: '',
    id: '',
    clientFullName: '',
    description: '',
  });

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const seenIds = useRef(new Set());
  const scrollAnchor = useRef(null);

  const onField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleStart = async (e) => {
    e.preventDefault();
    setStarting(true);
    setStartError(null);
    try {
      await startTask(form);
      setTask({ taskId: form.taskId, clientFullName: form.clientFullName });
    } catch (err) {
      setStartError(err.message);
    } finally {
      setStarting(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const localId = `local-${Date.now()}`;
    seenIds.current.add(localId);
    setMessages((prev) => [
      ...prev,
      { id: localId, from: 'me', text, ts: Date.now() },
    ]);
    setInput('');
    setSending(true);

    try {
      await sendMessage({ taskId: task.taskId, message: text });
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          from: 'system',
          text: `Не удалось отправить: ${err.message}`,
          ts: Date.now(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!task) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const list = await fetchMessages();
        if (cancelled) return;
        const fresh = [];
        for (const m of list) {
          const key = m.id ?? `${m.taskId ?? ''}:${m.message ?? m.text ?? ''}:${m.ts ?? m.timestamp ?? ''}`;
          if (seenIds.current.has(key)) continue;
          seenIds.current.add(key);
          fresh.push({
            id: key,
            from: 'backend',
            text: m.message ?? m.text ?? '',
            ts: m.ts ?? m.timestamp ?? Date.now(),
          });
        }
        if (fresh.length) {
          setMessages((prev) => [...prev, ...fresh]);
        }
      } catch {
        // молча игнорируем — следующий тик попробует снова
      }
    };

    poll();
    const handle = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(handle);
    };
  }, [task]);

  useEffect(() => {
    scrollAnchor.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!task) {
    return (
      <div className="screen screen-form">
        <form className="task-form" onSubmit={handleStart}>
          <h1>Новое задание</h1>

          <label>
            <span>Task ID</span>
            <input value={form.taskId} onChange={onField('taskId')} required />
          </label>

          <label>
            <span>ID клиента</span>
            <input value={form.id} onChange={onField('id')} required />
          </label>

          <label>
            <span>ФИО клиента</span>
            <input
              value={form.clientFullName}
              onChange={onField('clientFullName')}
              required
            />
          </label>

          <label>
            <span>Описание задания</span>
            <textarea
              value={form.description}
              onChange={onField('description')}
              rows={4}
              required
            />
          </label>

          {startError && <div className="error">{startError}</div>}

          <button type="submit" disabled={starting}>
            {starting ? 'Создаём…' : 'Начать чат'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="screen screen-chat">
      <header className="chat-header">
        <div>
          <div className="chat-title">Задание {task.taskId}</div>
          <div className="chat-subtitle">{task.clientFullName}</div>
        </div>
      </header>

      <main className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">Сообщений пока нет. Напишите первым.</div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`msg msg-${m.from}`}>
            <div className="bubble">{m.text}</div>
          </div>
        ))}
        <div ref={scrollAnchor} />
      </main>

      <form className="chat-input" onSubmit={handleSend}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Введите сообщение…"
          autoFocus
        />
        <button type="submit" disabled={sending || !input.trim()}>
          Отправить
        </button>
      </form>
    </div>
  );
}
