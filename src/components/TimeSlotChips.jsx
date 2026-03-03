'use client';

export default function TimeSlotChips({ slots, selectedTime, onSelect }) {
    if (!slots || slots.length === 0) {
        return (
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-tertiary)', fontSize: '14px' }}>
                    No available time slots for this date
                </p>
            </div>
        );
    }

    // Format 24h time to display format
    const formatTime = (time) => {
        const [h, m] = time.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
        return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
    };

    return (
        <div className="chips-grid">
            {slots.map((slot, idx) => (
                <button
                    key={slot}
                    className={`time-chip ${selectedTime === slot ? 'selected' : ''}`}
                    onClick={() => onSelect(slot)}
                    style={{ animationDelay: `${idx * 0.03}s` }}
                >
                    {formatTime(slot)}
                </button>
            ))}
        </div>
    );
}
