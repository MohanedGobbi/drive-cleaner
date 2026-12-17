import { useState, useRef, useCallback, useEffect } from 'react';

// Wraps the shared websocket `execute` action (move/delete/batch_move/batch_delete/uninstall_app)
// with progress + result tracking, so pages don't each reimplement message-watching.
export function useActionExecutor(sendMessage, messages) {
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const startIndexRef = useRef(0);
  const onSuccessRef = useRef(null);

  const run = useCallback((request, onSuccess) => {
    setError('');
    setProgressText('Starting…');
    setBusy(true);
    startIndexRef.current = messages.length;
    onSuccessRef.current = onSuccess;
    sendMessage({ action: 'execute', request });
  }, [sendMessage, messages.length]);

  const reset = useCallback(() => {
    setBusy(false);
    setProgressText('');
    setError('');
  }, []);

  useEffect(() => {
    if (!busy) return;
    const newMsgs = messages.slice(startIndexRef.current);

    const progress = newMsgs.filter(m => m.type === 'action_progress').pop();
    if (progress) setProgressText(progress.details || progress.status);

    const result = newMsgs.find(m => m.type === 'execution_result');
    if (result) {
      setBusy(false);
      if (result.result?.status === 'success') {
        setError('');
        onSuccessRef.current?.();
      } else {
        setError(result.result?.message || 'Unknown error');
      }
    }
  }, [messages, busy]);

  return { busy, progressText, error, run, reset };
}
