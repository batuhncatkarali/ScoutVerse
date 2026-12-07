import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import API, { API_ORIGIN } from '../api';

// Read the logged-in user's id from the JWT payload (used to style own messages).
function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token');
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.id;
  } catch {
    return null;
  }
}

function formatTime(date) {
  const d = new Date(date);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

const ScoutChat = () => {
  const isScout = !!localStorage.getItem('token') && localStorage.getItem('role') === 'scout';
  const myId = getCurrentUserId();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('connecting'); // connecting | online | offline
  const [error, setError] = useState('');
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const listRef = useRef(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    if (!isScout) return;

    API.get('/chat/messages')
      .then((res) => {
        setMessages(res.data);
        setHasMore(res.data.length === 50);
      })
      .catch(() => setError('Could not load messages.'));

    const socket = io(API_ORIGIN, {
      auth: { token: localStorage.getItem('token') },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('online');
      setError('');
    });
    socket.on('disconnect', () => setStatus('offline'));
    socket.on('connect_error', (err) => {
      setStatus('offline');
      setError(err.message === 'Not authorized' ? 'Your session has expired. Please login again.' : 'Connecting to chat…');
    });
    socket.on('chat:message', (message) => {
      setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]));
    });

    return () => socket.disconnect();
  }, [isScout]);

  // Scroll to the newest message, unless the user scrolled up to read older ones.
  useEffect(() => {
    if (stickToBottom.current) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const onScroll = () => {
    const el = listRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const loadOlder = async () => {
    if (!messages.length || loadingOlder) return;
    setLoadingOlder(true);
    stickToBottom.current = false;
    try {
      const res = await API.get('/chat/messages', { params: { before: messages[0].createdAt } });
      setMessages((prev) => [...res.data, ...prev]);
      setHasMore(res.data.length === 50);
    } catch {
      setError('Could not load older messages.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !socketRef.current?.connected) return;

    stickToBottom.current = true;
    socketRef.current.emit('chat:send', { text: trimmed }, (res) => {
      if (res?.ok) setText('');
      else setError(res?.message || 'Message could not be sent.');
    });
  };

  if (!isScout) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">The Scout Chat is only available to scout accounts.</p>
        <Link to="/login" className="bg-[#059669] text-white px-6 py-3 rounded-full font-bold hover:bg-[#10b981] transition-all">
          Login as a scout
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-100">Scout Chat</h2>
          <p className="text-gray-500 mt-2">Share opinions on players with other scouts.</p>
        </div>
        <span className="flex items-center gap-2 text-xs text-gray-400">
          <span className={`w-2 h-2 rounded-full ${status === 'online' ? 'bg-[#34d399]' : 'bg-gray-600'}`}></span>
          {status === 'online' ? 'Connected' : 'Connecting…'}
        </span>
      </div>

      <div className="bg-gray-900/40 border border-gray-800 rounded-2xl flex flex-col h-[65vh]">
        <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto p-5 space-y-3">
          {hasMore && messages.length > 0 && (
            <div className="text-center">
              <button
                onClick={loadOlder}
                disabled={loadingOlder}
                className="text-xs text-gray-400 hover:text-white border border-gray-800 rounded-full px-4 py-1 cursor-pointer disabled:opacity-50"
              >
                {loadingOlder ? 'Loading…' : 'Load older messages'}
              </button>
            </div>
          )}

          {messages.length === 0 && !error && (
            <p className="text-center text-gray-600 mt-10">No messages yet. Start the conversation!</p>
          )}

          {messages.map((m) => {
            const mine = String(m.sender) === String(myId);
            return (
              <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                    mine ? 'bg-[#059669] text-white rounded-br-sm' : 'bg-gray-800 text-gray-100 rounded-bl-sm'
                  }`}
                >
                  {!mine && <p className="text-xs font-bold text-[#34d399] mb-1">{m.senderName}</p>}
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <p className={`text-[10px] mt-1 text-right ${mine ? 'text-emerald-100/70' : 'text-gray-500'}`}>
                    {formatTime(m.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef}></div>
        </div>

        {error && <p className="px-5 pb-2 text-sm text-red-400">{error}</p>}

        <form onSubmit={sendMessage} className="border-t border-gray-800 p-4 flex gap-3">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            placeholder="Write a message…"
            className="flex-1 bg-[#030712] border border-gray-800 rounded-xl px-4 py-3 text-white outline-none focus:border-[#34d399] transition-all"
          />
          <button
            type="submit"
            disabled={!text.trim() || status !== 'online'}
            className="bg-[#34d399] text-black font-bold px-6 rounded-xl hover:bg-[#10b981] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default ScoutChat;
