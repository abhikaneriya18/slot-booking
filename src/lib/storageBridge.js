'use client';

/**
 * SlotSync Storage Bridge — 100% LocalStorage
 * NO DATABASE, NO API CALLS.
 */

const KEY = 'slot_sync_v2_'; // New version key to start fresh
const localId = () => Math.random().toString(36).slice(2, 14);

const ls = {
    get: (k) => {
        if (typeof window === 'undefined') return null;
        const val = localStorage.getItem(KEY + k);
        return val ? JSON.parse(val) : null;
    },
    set: (k, v) => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(KEY + k, JSON.stringify(v));
    },
};

export const storageBridge = {

    // --- Availability ---
    async saveAvailability(userId, data) {
        const key = `availability_${userId}`;
        const existing = ls.get(key) || [];

        // Remove existing slot for the same date
        const filtered = existing.filter(s => s.date !== data.date);
        const newSlot = { ...data, _id: `id_${Date.now()}`, userId };

        const updated = [...filtered, newSlot].sort((a, b) => a.date.localeCompare(b.date));
        ls.set(key, updated);

        return { success: true, data: newSlot };
    },

    async getAvailability(userId) {
        const data = ls.get(`availability_${userId}`) || [];
        return { success: true, data };
    },

    // --- Booking Links ---
    async generateLink(userId, currentSlots = []) {
        const linkId = localId();
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
        const bookingUrl = `${baseUrl}/book/${linkId}`;

        // Snapshot: Save exactly what's in the list right now for this link
        ls.set(`link_${linkId}`, {
            userId,
            snapshot: currentSlots,
            createdAt: new Date().toISOString()
        });

        return { success: true, data: { linkId, bookingUrl } };
    },

    // --- Booking Logic ---
    async getBookingData(linkId) {
        const linkData = ls.get(`link_${linkId}`);
        if (!linkData) return { success: false, error: 'Not found' };

        const availability = linkData.snapshot || [];
        const bookings = ls.get(`bookings_${linkId}`) || [];

        // Build a map of booked slots
        const booked = {};
        bookings.forEach(b => {
            booked[b.date] = booked[b.date] || new Set();
            booked[b.date].add(b.time);
        });

        const today = new Date().toISOString().split('T')[0];

        // Filter and generate time chips
        const availableSlots = availability
            .filter(a => a.date >= today)
            .map(a => ({
                ...a,
                slots: this._timeSlots(a.startTime, a.endTime).filter(s => !booked[a.date]?.has(s)),
            }))
            .filter(a => a.slots.length > 0)
            .sort((a, b) => a.date.localeCompare(b.date));

        return { success: true, data: { linkId, availableSlots } };
    },

    async createBooking(linkId, bookingData) {
        const key = `bookings_${linkId}`;
        const existing = ls.get(key) || [];

        const isDuplicate = existing.some(b => b.date === bookingData.date && b.time === bookingData.time);
        if (isDuplicate) return { success: false, error: 'Already booked' };

        const updated = [...existing, bookingData];
        ls.set(key, updated);

        return { success: true, data: bookingData };
    },

    // --- Snapshot Update ---
    async updateLinkSnapshot(linkId, newSlots) {
        const data = ls.get(`link_${linkId}`);
        if (data) {
            data.snapshot = newSlots;
            ls.set(`link_${linkId}`, data);
            return { success: true };
        }
        return { success: false };
    },

    // --- Helpers ---
    _timeSlots(start, end) {
        const slots = [];
        const [sh, sm] = start.split(':').map(Number);
        const [eh, em] = end.split(':').map(Number);
        let t = sh * 60 + sm;
        const e = eh * 60 + em;
        while (t + 30 <= e) {
            slots.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
            t += 30;
        }
        return slots;
    },
};
