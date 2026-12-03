import { useEffect } from 'react';

export default function useClickOutside(ref, onClose, enabled = true) {
    useEffect(() => {
        if (!enabled) return;

        const handlePointerDown = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                onClose();
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('touchstart', handlePointerDown, { passive: true });
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('touchstart', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [ref, onClose, enabled]);
}
