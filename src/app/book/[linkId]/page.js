'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Calendar from '@/components/Calendar';
import TimeSlotChips from '@/components/TimeSlotChips';
import { ToastContainer } from '@/components/Toast';
import { format, parse } from 'date-fns';
import { storageBridge } from '@/lib/storageBridge';

export default function BookingPage() {
    const params = useParams();
    const linkId = params.linkId;

    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [availableSlots, setAvailableSlots] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedTime, setSelectedTime] = useState(null);
    const [booking, setBooking] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(null);
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'success') => {
        const id = Date.now();
        setToasts((prev) => [...prev, { id, message, type }]);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    // Fetch available slots
    const fetchSlots = useCallback(async () => {
        try {
            setLoading(true);
            const result = await storageBridge.getBookingData(linkId);

            if (!result.success) {
                if (result.error === 'Not found') {
                    setNotFound(true);
                }
                return;
            }

            setAvailableSlots(result.data.availableSlots);
        } catch (err) {
            // Silently handled
        } finally {
            setLoading(false);
        }
    }, [linkId]);

    useEffect(() => {
        fetchSlots();
    }, [fetchSlots]);

    // Get slots for selected date
    const currentDateSlots = availableSlots.find(
        (s) => s.date === selectedDate
    );

    // Handle date selection
    const handleDateSelect = (date) => {
        setSelectedDate(date);
        setSelectedTime(null);
    };

    // Book slot
    const handleBook = async () => {
        if (!selectedDate || !selectedTime) {
            addToast('Please select a date and time', 'error');
            return;
        }

        setBooking(true);

        try {
            const result = await storageBridge.createBooking(linkId, {
                date: selectedDate,
                time: selectedTime,
            });

            if (!result.success) {
                addToast(result.error || 'Booking failed', 'error');
                return;
            }

            setBookingSuccess({
                date: selectedDate,
                time: selectedTime,
            });

            // Remove the booked slot from local state
            setAvailableSlots((prev) =>
                prev
                    .map((s) => {
                        if (s.date === selectedDate) {
                            return {
                                ...s,
                                slots: s.slots.filter((t) => t !== selectedTime),
                            };
                        }
                        return s;
                    })
                    .filter((s) => s.slots.length > 0)
            );

            addToast('Booking confirmed!');
        } catch (err) {
            // Silently handled
        } finally {
            setBooking(false);
        }
    };

    // Format helpers
    const formatDisplayDate = (dateStr) => {
        const d = parse(dateStr, 'yyyy-MM-dd', new Date());
        return format(d, 'EEEE, MMMM d, yyyy');
    };

    const formatDisplayTime = (time) => {
        const [h, m] = time.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
        return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
    };

    // 404 state
    if (notFound) {
        return (
            <div className="container">
                <div className="not-found-page">
                    <h1>404</h1>
                    <h2>Booking Link Not Found</h2>
                    <p>
                        This booking link is invalid or has not been generated yet.
                    </p>
                    <a href="/" className="btn btn-primary">
                        ← Go Home
                    </a>
                </div>
            </div>
        );
    }

    // Loading state
    if (loading) {
        return (
            <div className="container">
                <div className="page-header">
                    <h1>Loading...</h1>
                </div>
                <div style={{ display: 'grid', gap: '16px' }}>
                    <div className="skeleton" style={{ height: '350px' }} />
                    <div className="skeleton" style={{ height: '150px' }} />
                </div>
            </div>
        );
    }

    // Booking success state
    if (bookingSuccess) {
        return (
            <>
                <ToastContainer toasts={toasts} removeToast={removeToast} />
                <div className="container">
                    <div style={{ padding: '60px 0' }}>
                        <div className="glass-card">
                            <div className="booking-success">
                                <div className="check-icon">✓</div>
                                <h2>Booking Confirmed!</h2>
                                <p style={{ marginBottom: '6px' }}>
                                    Your meeting has been scheduled for
                                </p>
                                <p
                                    style={{
                                        color: 'var(--accent-secondary)',
                                        fontSize: '18px',
                                        fontWeight: 600,
                                        marginTop: '12px',
                                    }}
                                >
                                    📅 {formatDisplayDate(bookingSuccess.date)}
                                </p>
                                <p
                                    style={{
                                        color: 'var(--accent-primary)',
                                        fontSize: '22px',
                                        fontWeight: 700,
                                        marginTop: '8px',
                                    }}
                                >
                                    🕐 {formatDisplayTime(bookingSuccess.time)} –{' '}
                                    {formatDisplayTime(
                                        (() => {
                                            const [h, m] = bookingSuccess.time.split(':').map(Number);
                                            const totalMin = h * 60 + m + 30;
                                            return `${Math.floor(totalMin / 60)
                                                .toString()
                                                .padStart(2, '0')}:${(totalMin % 60)
                                                    .toString()
                                                    .padStart(2, '0')}`;
                                        })()
                                    )}
                                </p>

                                <div style={{ marginTop: '32px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => {
                                            setBookingSuccess(null);
                                            setSelectedDate(null);
                                            setSelectedTime(null);
                                        }}
                                    >
                                        Book Another Slot
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="container">
                {/* Header */}
                <div className="page-header">
                    <h1>Book a Time Slot</h1>
                    <p>Select an available date and time to schedule your meeting</p>
                </div>

                <div style={{ display: 'grid', gap: '24px', paddingBottom: '60px' }}>
                    {/* Calendar */}
                    <div className="glass-card" style={{ padding: '28px' }}>
                        <div className="section-title">① Choose a Date</div>
                        {availableSlots.length === 0 ? (
                            <div
                                style={{
                                    textAlign: 'center',
                                    padding: '40px 20px',
                                    color: 'var(--text-tertiary)',
                                }}
                            >
                                <p style={{ fontSize: '48px', marginBottom: '16px' }}>📭</p>
                                <p>No available time slots at the moment</p>
                            </div>
                        ) : (
                            <Calendar
                                selectedDate={selectedDate}
                                onSelectDate={handleDateSelect}
                                highlightedDates={availableSlots.map((s) => s.date)}
                            />
                        )}
                    </div>

                    {/* Time Slots */}
                    {selectedDate && currentDateSlots && (
                        <div
                            className="glass-card animate-slide-up"
                            style={{ padding: '28px' }}
                        >
                            <div className="section-title">
                                ② Pick a Time — {formatDisplayDate(selectedDate)}
                            </div>
                            <TimeSlotChips
                                slots={currentDateSlots.slots}
                                selectedTime={selectedTime}
                                onSelect={setSelectedTime}
                            />
                        </div>
                    )}

                    {selectedDate && !currentDateSlots && (
                        <div
                            className="glass-card animate-slide-up"
                            style={{ padding: '28px', textAlign: 'center' }}
                        >
                            <p style={{ color: 'var(--text-tertiary)' }}>
                                No available slots for this date. Please select a highlighted
                                date.
                            </p>
                        </div>
                    )}

                    {/* Book Button */}
                    {selectedTime && (
                        <div className="animate-scale-in">
                            <button
                                className="btn btn-primary btn-lg"
                                style={{ width: '100%' }}
                                onClick={handleBook}
                                disabled={booking}
                            >
                                {booking ? (
                                    <span className="loading-spinner" />
                                ) : (
                                    <>
                                        <span>✨</span> Book{' '}
                                        {formatDisplayTime(selectedTime)} on{' '}
                                        {format(
                                            parse(selectedDate, 'yyyy-MM-dd', new Date()),
                                            'MMM d'
                                        )}
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
