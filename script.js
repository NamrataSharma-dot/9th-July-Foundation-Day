/* =========================================================
   VJ 46th Foundation Day — Venue Finder
   Vanilla JS. No frameworks. No backend.
   ========================================================= */

(() => {
  'use strict';

  // ---------------------------------------------------------
  // State
  // ---------------------------------------------------------
  let EMPLOYEES = [];        // full employee list, loaded from employees.json
  let EMPLOYEE_INDEX = new Map(); // normalized code -> employee record
  let VENUES = {};           // venue code -> venue details, loaded from venues.json
  let dataReady = false;
  let currentResult = null;  // last successfully found employee + venue (for actions)

  // ---------------------------------------------------------
  // DOM references
  // ---------------------------------------------------------
  const els = {
    input: document.getElementById('empCode'),
    clearBtn: document.getElementById('clearBtn'),
    searchBtn: document.getElementById('searchBtn'),
    searchBtnLabel: document.querySelector('.btn-search__label'),
    searchBtnSpinner: document.querySelector('.btn-search__spinner'),
    hint: document.getElementById('hint'),
    resultCard: document.getElementById('resultCard'),
    errorCard: document.getElementById('errorCard'),
    errCodeText: document.getElementById('errCodeText'),
    rName: document.getElementById('rName'),
    rCode: document.getElementById('rCode'),
    rDept: document.getElementById('rDept'),
    rVenueName: document.getElementById('rVenueName'),
    rVenueAddress: document.getElementById('rVenueAddress'),
    rReporting: document.getElementById('rReporting'),
    rSession: document.getElementById('rSession'),
    rInstructionsWrap: document.getElementById('rInstructionsWrap'),
    rInstructions: document.getElementById('rInstructions'),
    copyBtn: document.getElementById('copyBtn'),
    printBtn: document.getElementById('printBtn'),
    calendarBtn: document.getElementById('calendarBtn'),
    mapsBtn: document.getElementById('mapsBtn'),
    copyToast: document.getElementById('copyToast'),
    printSlip: document.getElementById('printSlip'),
    mapsLinkEl: document.getElementById('mapsLink'),
    fireworksCanvas: document.getElementById('fireworksCanvas'),
  };

  // ---------------------------------------------------------
  // Normalization helper: case-insensitive, ignores spaces
  // ---------------------------------------------------------
  function normalizeCode(code) {
    return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
  }

  // ---------------------------------------------------------
  // Load data (employees.json + venues.json)
  // ---------------------------------------------------------
  async function loadData() {
    try {
      const [empRes, venRes] = await Promise.all([
        fetch('employees.json', { cache: 'no-store' }),
        fetch('venues.json', { cache: 'no-store' }),
      ]);
      EMPLOYEES = await empRes.json();
      VENUES = await venRes.json();

      EMPLOYEE_INDEX = new Map();
      for (const emp of EMPLOYEES) {
        EMPLOYEE_INDEX.set(normalizeCode(emp.code), emp);
      }
      dataReady = true;
      els.hint.textContent = '';
    } catch (err) {
      console.error('Failed to load data files:', err);
      els.hint.textContent =
        'Could not load employee data. If you opened this file directly, please run a local server (see README) or view it via GitHub Pages.';
    }
  }

  // ---------------------------------------------------------
  // Search flow
  // ---------------------------------------------------------
  function doSearch() {
    const raw = els.input.value;
    const code = normalizeCode(raw);

    hideResults();

    if (!code) {
      els.hint.textContent = 'Please enter your Employee Code.';
      els.input.focus();
      return;
    }

    if (!dataReady) {
      els.hint.textContent = 'Data is still loading, please try again in a moment.';
      return;
    }

    setLoading(true);

    // Small delay purely for a pleasant "searching" feel — data lookup itself is instant.
    window.setTimeout(() => {
      setLoading(false);
      const emp = EMPLOYEE_INDEX.get(code);

      if (!emp) {
        showError(raw.trim());
        return;
      }

      const venue = VENUES[emp.venue] || {
        name: emp.venue || 'Venue TBA',
        address: 'To be announced. Please contact HR/L&D.',
        reportingTime: 'TBA',
        sessionTime: 'TBA',
        instructions: '',
      };

      currentResult = { emp, venue };
      showResult(emp, venue);
      launchConfetti();
    }, 350);
  }

  function setLoading(isLoading) {
    els.searchBtn.disabled = isLoading;
    els.searchBtnSpinner.hidden = !isLoading;
    els.searchBtnLabel.textContent = isLoading ? 'Searching…' : 'Search';
  }

  function hideResults() {
    els.resultCard.hidden = true;
    els.errorCard.hidden = true;
    els.copyToast.hidden = true;
    els.hint.textContent = '';
  }

  function showError(rawCode) {
    els.errCodeText.textContent = rawCode || '(blank)';
    els.errorCard.hidden = false;
    els.errorCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showResult(emp, venue) {
    els.rName.textContent = emp.name || '—';
    els.rCode.textContent = emp.code || '—';
    els.rDept.textContent = emp.department || '—';
    els.rVenueName.textContent = venue.name || '—';
    els.rVenueAddress.textContent = venue.address || '—';
    els.rReporting.textContent = venue.reportingTime || '—';
    els.rSession.textContent = venue.sessionTime || '—';

    if (venue.instructions && venue.instructions.trim()) {
      els.rInstructions.textContent = venue.instructions;
      els.rInstructionsWrap.hidden = false;
    } else {
      els.rInstructionsWrap.hidden = true;
    }

    els.resultCard.hidden = false;
    els.resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

    buildMapsLink(emp, venue);
    buildPrintSlip(emp, venue);
  }

  // ---------------------------------------------------------
  // Clickable Google Maps link on the result card
  // ---------------------------------------------------------
  function buildMapsLink(emp, venue) {
    const url = venue.mapsLink
      ? venue.mapsLink
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name} ${venue.address}`)}`;
    els.mapsLinkEl.href = url;
  }

  // ---------------------------------------------------------
  // Copy details
  // ---------------------------------------------------------
  function copyDetails() {
    if (!currentResult) return;
    const { emp, venue } = currentResult;
    const text =
`VJ 46th Foundation Day — Thursday, 9 July 2026
Name: ${emp.name}
Employee Code: ${emp.code}
Department: ${emp.department}
Venue: ${venue.name}
Address: ${venue.address}
Reporting Time: ${venue.reportingTime}
Session Time: ${venue.sessionTime}${venue.instructions ? `\nInstructions: ${venue.instructions}` : ''}`;

    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* no-op */ }
      document.body.removeChild(ta);
      showToast();
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showToast).catch(fallback);
    } else {
      fallback();
    }
  }

  function showToast() {
    els.copyToast.hidden = false;
    window.setTimeout(() => { els.copyToast.hidden = true; }, 2200);
  }

  // ---------------------------------------------------------
  // Print venue slip
  // ---------------------------------------------------------
  function buildPrintSlip(emp, venue) {
    els.printSlip.innerHTML = `
      <h1>VJ 46th Foundation Day — Venue Slip</h1>
      <div class="slip-row"><span class="slip-label">Date:</span>Thursday, 9 July 2026</div>
      <div class="slip-row"><span class="slip-label">Name:</span>${escapeHtml(emp.name)}</div>
      <div class="slip-row"><span class="slip-label">Employee Code:</span>${escapeHtml(emp.code)}</div>
      <div class="slip-row"><span class="slip-label">Department:</span>${escapeHtml(emp.department)}</div>
      <div class="slip-row"><span class="slip-label">Venue:</span>${escapeHtml(venue.name)}</div>
      <div class="slip-row"><span class="slip-label">Address:</span>${escapeHtml(venue.address)}</div>
      <div class="slip-row"><span class="slip-label">Reporting Time:</span>${escapeHtml(venue.reportingTime)}</div>
      <div class="slip-row"><span class="slip-label">Session Time:</span>${escapeHtml(venue.sessionTime)}</div>
      ${venue.instructions ? `<div class="slip-row"><span class="slip-label">Instructions:</span>${escapeHtml(venue.instructions)}</div>` : ''}
    `;
  }

  function printSlip() {
    if (!currentResult) return;
    window.print();
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  // ---------------------------------------------------------
  // Add to Calendar (.ics download)
  // ---------------------------------------------------------
  function parseTimeToParts(timeStr) {
    // Parses strings like "10:00 AM" -> { h: 10, m: 0 }. Falls back to 09:00.
    if (!timeStr) return { h: 9, m: 0 };
    const match = String(timeStr).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!match) return { h: 9, m: 0 };
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const meridian = (match[3] || '').toUpperCase();
    if (meridian === 'PM' && h < 12) h += 12;
    if (meridian === 'AM' && h === 12) h = 0;
    return { h, m };
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function downloadCalendar() {
    if (!currentResult) return;
    const { emp, venue } = currentResult;

    // Reporting time = start, Session time's second value (if range) = end, else +3 hours.
    const start = parseTimeToParts(venue.reportingTime);
    let endStr = venue.sessionTime || '';
    const rangeMatch = endStr.match(/[-–—]\s*(.+)$/);
    let end;
    if (rangeMatch) {
      end = parseTimeToParts(rangeMatch[1]);
    } else {
      end = { h: (start.h + 3) % 24, m: start.m };
    }

    const dateStr = '20260709';
    const dtStart = `${dateStr}T${pad(start.h)}${pad(start.m)}00`;
    const dtEnd = `${dateStr}T${pad(end.h)}${pad(end.m)}00`;
    const stamp = `${dateStr}T000000Z`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//VJ Foundation Day//Venue Finder//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${emp.code}-vj46fd@vilasjavdekar`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
      `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
      `SUMMARY:VJ 46th Foundation Day — ${escapeIcs(venue.name)}`,
      `DESCRIPTION:Employee: ${escapeIcs(emp.name)} (${escapeIcs(emp.code)})\\nVenue: ${escapeIcs(venue.name)}\\nReporting: ${escapeIcs(venue.reportingTime)}\\nSession: ${escapeIcs(venue.sessionTime)}`,
      `LOCATION:${escapeIcs(venue.address)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VJ_Foundation_Day_${emp.code}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escapeIcs(str) {
    return String(str || '').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }

  // ---------------------------------------------------------
  // Google Maps
  // ---------------------------------------------------------
  function openInMaps() {
    if (!currentResult) return;
    const { venue } = currentResult;
    // Prefer the exact Google Maps link if one was provided in venues.json,
    // otherwise fall back to a text search built from name + address.
    if (venue.mapsLink) {
      window.open(venue.mapsLink, '_blank', 'noopener');
      return;
    }
    const query = encodeURIComponent(`${venue.name} ${venue.address}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener');
  }

  // ---------------------------------------------------------
  // Confetti burst (lightweight canvas, no dependency)
  // ---------------------------------------------------------
  function launchConfetti() {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '999';
    document.body.appendChild(canvas);

    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const colors = ['#e8431e', '#f2c744', '#6a1b6e', '#fdf9f2', '#2fae5a'];
    const count = 120;
    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * 60,
        y: window.innerHeight * 0.25,
        vx: (Math.random() - 0.5) * 10,
        vy: Math.random() * -8 - 4,
        size: Math.random() * 6 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 12,
        gravity: 0.28 + Math.random() * 0.08,
        life: 0,
        maxLife: 90 + Math.random() * 30,
      });
    }

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;
      for (const p of particles) {
        if (p.life > p.maxLife) continue;
        alive = true;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.life++;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (alive && frame < 200) {
        requestAnimationFrame(tick);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------
  // Ambient background fireworks (subtle, continuous, low-cost)
  // ---------------------------------------------------------
  function startAmbientFireworks() {
    const canvas = els.fireworksCanvas;
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#e8431e', '#f2c744', '#6a1b6e'];
    let bursts = [];

    function spawnBurst() {
      // Keep bursts confined to the hero area (top ~70% of first viewport) so they
      // don't visually clash with the light-colored result card below.
      const heroHeight = document.querySelector('.hero')?.offsetHeight || window.innerHeight;
      const x = Math.random() * window.innerWidth;
      const y = Math.random() * heroHeight * 0.75 + heroHeight * 0.05;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const particleCount = 14;
      const particles = [];
      for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount;
        const speed = 0.6 + Math.random() * 0.9;
        particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
        });
      }
      bursts.push({ particles, color, maxLife: 42 });
    }

    let spawnTimer = 0;
    function loop() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      spawnTimer++;
      if (spawnTimer > 95 && bursts.length < 3) {
        spawnBurst();
        spawnTimer = 0;
      }

      bursts = bursts.filter((b) => {
        const alive = b.particles[0].life < b.maxLife;
        if (!alive) return false;
        const fade = 1 - b.particles[0].life / b.maxLife;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = fade * 0.8;
        for (const p of b.particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.01;
          p.life++;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        return true;
      });

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------
  // Event wiring
  // ---------------------------------------------------------
  function init() {
    loadData();
    startAmbientFireworks();

    els.searchBtn.addEventListener('click', doSearch);

    els.input.addEventListener('keyup', (e) => {
      els.clearBtn.hidden = els.input.value.length === 0;
      if (e.key === 'Enter') doSearch();
    });

    els.clearBtn.addEventListener('click', () => {
      els.input.value = '';
      els.clearBtn.hidden = true;
      els.input.focus();
      hideResults();
    });

    els.copyBtn.addEventListener('click', copyDetails);
    els.printBtn.addEventListener('click', printSlip);
    els.calendarBtn.addEventListener('click', downloadCalendar);
    els.mapsBtn.addEventListener('click', openInMaps);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
