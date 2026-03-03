'use client';

import { useState } from 'react';
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    addDays,
    addMonths,
    subMonths,
    isSameMonth,
    isSameDay,
    isBefore,
    startOfDay,
} from 'date-fns';

export default function Calendar({
    selectedDate,
    onSelectDate,
    highlightedDates = [],
    minDate = null,
}) {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const today = startOfDay(new Date());
    const effectiveMinDate = minDate || today;

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const highlightedSet = new Set(highlightedDates);

    const weeks = [];
    let day = calendarStart;

    while (day <= calendarEnd) {
        const week = [];
        for (let i = 0; i < 7; i++) {
            week.push(new Date(day));
            day = addDays(day, 1);
        }
        weeks.push(week);
    }

    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
        <div className="calendar">
            <div className="calendar-header">
                <button
                    className="calendar-nav"
                    onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                    aria-label="Previous month"
                >
                    ‹
                </button>
                <h3>{format(currentMonth, 'MMMM yyyy')}</h3>
                <button
                    className="calendar-nav"
                    onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                    aria-label="Next month"
                >
                    ›
                </button>
            </div>

            <div className="calendar-weekdays">
                {weekdays.map((wd) => (
                    <div key={wd} className="calendar-weekday">
                        {wd}
                    </div>
                ))}
            </div>

            <div className="calendar-days">
                {weeks.flat().map((d, idx) => {
                    const dateStr = format(d, 'yyyy-MM-dd');
                    const isCurrentMonth = isSameMonth(d, currentMonth);
                    const isToday = isSameDay(d, today);
                    const isSelected = selectedDate && isSameDay(d, new Date(selectedDate));
                    const isPast = isBefore(d, effectiveMinDate);
                    const hasAvailability = highlightedSet.has(dateStr);

                    const classes = [
                        'calendar-day',
                        !isCurrentMonth && 'empty',
                        isToday && 'today',
                        isSelected && 'selected',
                        isPast && 'disabled',
                        hasAvailability && 'has-availability',
                    ]
                        .filter(Boolean)
                        .join(' ');

                    return (
                        <button
                            key={idx}
                            className={classes}
                            disabled={!isCurrentMonth || isPast}
                            onClick={() => {
                                if (isCurrentMonth && !isPast) {
                                    onSelectDate(dateStr);
                                }
                            }}
                            aria-label={format(d, 'MMMM d, yyyy')}
                        >
                            {isCurrentMonth ? format(d, 'd') : ''}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
