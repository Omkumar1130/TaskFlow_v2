import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function useKeyboardShortcuts({
  onOpenSearch,
  onOpenCreateTask,
  onOpenHelp,
  onSwitchView,
}) {
  const navigate = useNavigate();

  useEffect(() => {
    let lastKey = null;
    let keyTimeout = null;

    const handleKeyDown = (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      const isInput = activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable;

      // Ctrl+K / Cmd+K works even inside inputs
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch?.();
        return;
      }

      // If user is typing in an input, do not trigger single-key shortcuts
      if (isInput) return;

      // Quick Help: '?'
      if (e.key === '?') {
        e.preventDefault();
        onOpenHelp?.();
        return;
      }

      // Create Task: 'c'
      if (e.key === 'c' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        onOpenCreateTask?.();
        return;
      }

      // View Switcher: 'b' for Board, 'l' for List
      if (e.key === 'b' && !e.ctrlKey && !e.metaKey) {
        onSwitchView?.('board');
        return;
      }
      if (e.key === 'l' && !e.ctrlKey && !e.metaKey) {
        onSwitchView?.('list');
        return;
      }

      // Sequence shortcuts: 'g' then 'd', 'p', or 'm'
      if (e.key === 'g' && !e.ctrlKey && !e.metaKey) {
        lastKey = 'g';
        clearTimeout(keyTimeout);
        keyTimeout = setTimeout(() => {
          lastKey = null;
        }, 1000);
        return;
      }

      if (lastKey === 'g') {
        lastKey = null;
        clearTimeout(keyTimeout);
        if (e.key === 'd') {
          e.preventDefault();
          navigate('/');
        } else if (e.key === 'p') {
          e.preventDefault();
          navigate('/projects');
        } else if (e.key === 'm') {
          e.preventDefault();
          navigate('/my-tasks');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(keyTimeout);
    };
  }, [navigate, onOpenSearch, onOpenCreateTask, onOpenHelp, onSwitchView]);
}
