'use client';

import { useEffect, useState } from 'react';

export default function Toast({ message, type = 'success', onClose, duration = 4000 }) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 300);
        }, duration);

        return () => clearTimeout(timer);
    }, [duration, onClose]);

    return (
        <div
            className={`toast toast-${type}`}
            style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateX(0)' : 'translateX(100px)',
                transition: 'all 0.3s ease',
            }}
        >
            {type === 'success' ? '✓ ' : '✕ '}
            {message}
        </div>
    );
}

// Toast container component for managing multiple toasts
export function ToastContainer({ toasts, removeToast }) {
    return (
        <div className="toast-container">
            {toasts.map((toast) => (
                <Toast
                    key={toast.id}
                    message={toast.message}
                    type={toast.type}
                    onClose={() => removeToast(toast.id)}
                />
            ))}
        </div>
    );
}
