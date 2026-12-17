import { useState, useEffect, useCallback, useRef } from 'react';

export function useWebSocket(url) {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('connecting');
  const wsRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;
    setStatus('connecting');

    // In dev, React StrictMode mounts effects twice, opening a second socket while the
    // first is still closing. Without this guard, the first socket's async close/error
    // events can fire after the second socket already connected and clobber its status.
    const isCurrent = () => wsRef.current === ws;

    ws.onopen = () => { if (isCurrent()) setStatus('connected'); };
    ws.onclose = () => { if (isCurrent()) setStatus('disconnected'); };
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      if (isCurrent()) setStatus('error');
    };

    ws.onmessage = (event) => {
      if (!isCurrent()) return;
      try {
        const data = JSON.parse(event.data);
        setMessages(prev => [...prev, data]);
      } catch (e) {
        console.error("Failed to parse WS message", e);
      }
    };

    setSocket(ws);

    return () => {
      ws.close();
    };
  }, [url]);

  const sendMessage = useCallback((messageObj) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(messageObj));
    } else {
      console.error("Cannot send, socket not open");
    }
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { socket, messages, status, sendMessage, clearMessages };
}
