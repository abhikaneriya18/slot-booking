'use client';

import { useState, useCallback } from 'react';
import Calendar from '@/components/Calendar';
import { ToastContainer } from '@/components/Toast';
import { format, parse } from 'date-fns';
import { storageBridge } from '@/lib/storageBridge';

const USER_ID = 'local_user_default';

/**
 * SlotSync Dashboard — 100% Local (Simplified)
 */
export default function DashboardPage() {
  const [userId, setUserId] = useState(() => {
    if (typeof window !== 'undefined') {
      const id = 'user_' + Math.random().toString(36).slice(2, 10);
      return id;
    }
    return 'default';
  });

  const startNewSession = () => {
    if (confirm('This will clear the current dashboard to start a fresh booking link. Continue?')) {
      setUserId('user_' + Math.random().toString(36).slice(2, 10));
      setSavedSlots([]);
      setGeneratedLinks([]);
      setSelectedDate(null);
      addToast('Ready for a new booking link!', 'success');
    }
  };
  const [selectedDate, setSelectedDate] = useState(null);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [savedSlots, setSavedSlots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [generatedLinks, setGeneratedLinks] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [copiedLink, setCopiedLink] = useState(null);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Format date for display
  const formatDisplayDate = (dateStr) => {
    const d = parse(dateStr, 'yyyy-MM-dd', new Date());
    return format(d, 'EEE, MMM d, yyyy');
  };

  // Format time for display (24h → 12h)
  const formatDisplayTime = (time) => {
    const [h, m] = time.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
  };

  // Save availability slot
  const handleSave = async () => {
    if (!selectedDate) {
      addToast('Please select a date first', 'error');
      return;
    }

    const startMinutes = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
    const endMinutes = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);

    if (startMinutes >= endMinutes) {
      addToast('Start time must be before end time', 'error');
      return;
    }

    setSaving(true);
    const result = await storageBridge.saveAvailability(userId, {
      date: selectedDate,
      startTime,
      endTime,
    });

    if (result.success) {
      const newSavedSlots = (() => {
        const filtered = savedSlots.filter((s) => s.date !== result.data.date);
        return [...filtered, result.data].sort((a, b) => a.date.localeCompare(b.date));
      })();

      setSavedSlots(newSavedSlots);

      // LIVE UPDATE: If a link already exists, update its snapshot automatically
      if (generatedLinks.length > 0) {
        const latestLink = generatedLinks[0];
        await storageBridge.updateLinkSnapshot(latestLink.linkId, newSavedSlots);
      }

      addToast('Availability added!');
      setSelectedDate(null);
    }
    setSaving(false);
  };

  // Generate booking link
  const handleGenerateLink = async () => {
    if (savedSlots.length === 0) {
      addToast('Please add at least one availability slot first', 'error');
      return;
    }

    setGeneratingLink(true);
    // Snapshot: Pass only currently listed slots to the link
    const result = await storageBridge.generateLink(userId, [...savedSlots]);

    if (result.success) {
      setGeneratedLinks((prev) => [result.data, ...prev]);
      addToast('Link generated!');
    }
    setGeneratingLink(false);
  };

  // Copy with fallback
  const copyToClipboard = async (url, linkId) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopiedLink(linkId);
        addToast('Copied!');
        setTimeout(() => setCopiedLink(null), 2000);
      } else {
        throw new Error();
      }
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedLink(linkId);
      addToast('Copied!');
      setTimeout(() => setCopiedLink(null), 2000);
    }
  };

  // Time generator
  const timeOptions = (() => {
    const opts = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 30) {
        const val = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        const period = h >= 12 ? 'PM' : 'AM';
        const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
        const label = `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
        opts.push({ value: val, label });
      }
    }
    return opts;
  })();

  return (
    <>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="container">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ textAlign: 'left' }}>
            <h1>SlotSync</h1>
            <p>Fast & Reliable Scheduling</p>
          </div>
          {generatedLinks.length > 0 && (
            <button className="btn btn-secondary btn-sm animate-scale-in" onClick={startNewSession}>
              <span>✨</span> Finish & Create Another Link
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gap: '24px', paddingBottom: '60px' }}>

          <div className="glass-card" style={{ padding: '28px' }}>
            <div className="section-title">① Select a Date</div>
            <Calendar
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              highlightedDates={savedSlots.map((s) => s.date)}
            />
          </div>

          {selectedDate && (
            <div className="glass-card animate-slide-up" style={{ padding: '28px' }}>
              <div className="section-title">② Set Time — {formatDisplayDate(selectedDate)}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div className="input-group">
                  <label>Start</label>
                  <select className="input-field" value={startTime} onChange={(e) => setStartTime(e.target.value)}>
                    {timeOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>End</label>
                  <select className="input-field" value={endTime} onChange={(e) => setEndTime(e.target.value)}>
                    {timeOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
              </div>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleSave} disabled={saving}>
                {saving ? <span className="loading-spinner" /> : '💾 Save Availability'}
              </button>
            </div>
          )}

          {savedSlots.length > 0 && (
            <div className="glass-card animate-fade-in" style={{ padding: '28px' }}>
              <div className="section-title">✓ Added Slots ({savedSlots.length})</div>
              <div className="slot-list">
                {savedSlots.map((slot) => (
                  <div key={slot._id} className="slot-item">
                    <span className="slot-date">📅 {formatDisplayDate(slot.date)}</span>
                    <span className="slot-time">{formatDisplayTime(slot.startTime)} → {formatDisplayTime(slot.endTime)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass-card" style={{ padding: '28px' }}>
            <div className="section-title">③ Generate Booking Link</div>
            <p style={{ color: 'var(--text-tertiary)', fontSize: '14px', marginBottom: '16px' }}>
              The link will contain only the slots listed above.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (generatedLinks.length > 0) {
                  addToast('Link already generated!', 'error');
                } else {
                  handleGenerateLink();
                }
              }}
              disabled={generatingLink || savedSlots.length === 0 || (generatedLinks.length > 0)}
            >
              {generatingLink ? <span className="loading-spinner" /> : (generatedLinks.length > 0 ? '✓ Already Generated' : '🔗 Generate Link')}
            </button>

            {generatedLinks.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                {generatedLinks.map((link) => (
                  <div key={link.linkId} className="link-display">
                    <code>{link.bookingUrl}</code>
                    <button className="btn btn-sm btn-secondary" onClick={() => copyToClipboard(link.bookingUrl, link.linkId)}>
                      {copiedLink === link.linkId ? '✓ Copied' : '📋 Copy'}
                    </button>
                  </div>
                ))}
                <p style={{ fontSize: '12px', color: 'var(--accent-secondary)', marginTop: '8px' }}>
                  💡 New slots you add above will automatically appear in this link.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
