// Daily walking reminder as a calendar event (.ics). Time is "floating" = the phone's local time.
export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(u.searchParams.get('t') || '18:00');
  const hh = m ? m[1] : '18', mm = m ? m[2] : '00';
  const goal = Math.min(30000, Math.max(1000, parseInt(u.searchParams.get('g') || '7000', 10) || 7000));
  const now = new Date();
  // start tomorrow if the time already passed today (by server clock; close enough for a daily series)
  const d = new Date(now.getTime() + 24 * 3600e3);
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const link = `${u.origin}/steps?go=1`;
  const esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const fold = l => { const out = []; let b = new TextEncoder().encode(l); const dec = new TextDecoder();
    while (b.length > 73) { let n = 73; while (n > 0 && (b[n] & 0xC0) === 0x80) n--; out.push(dec.decode(b.slice(0, n))); b = b.slice(n); }
    out.push(dec.decode(b)); return out.join('\r\n '); };
  const desc = `وقت المشي اليومي 💚\nهدفك النهارده ${goal.toLocaleString('ar-EG')} خطوة.\nافتح عدّاد الخطوات ودوس «ابدأ المشي»:\n${link}\n\nد. محمد الصحاف — NutFit`;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NutFit//Walk Reminder//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:nutfit-walk-${hh}${mm}-${stamp}@nutfit.pages.dev`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${ymd}T${hh}${mm}00`,
    'DURATION:PT30M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${esc('🚶 وقت المشي مع NutFit')}`,
    `DESCRIPTION:${esc(desc)}`,
    `URL:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('🚶 يلا نمشي! افتح عدّاد الخطوات')}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].map(fold).join('\r\n') + '\r\n';
  return new Response(lines, { headers: {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': 'inline; filename="nutfit-walk.ics"',
    'Cache-Control': 'no-store'
  } });
}
