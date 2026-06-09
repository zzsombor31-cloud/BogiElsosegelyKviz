// Időpontfoglalás – Lemondási szimulátor
// A 24 órás lemondási szabály: egy időpontot csak akkor lehet lemondani,
// ha legalább 24 órával az időpont kezdete előtt vagyunk.

const CANCELLATION_WINDOW_HOURS = 24;

// Generált időpontok 8:00 és 17:30 között, fél órás bontásban.
const SLOT_TIMES = [];
for (let hour = 8; hour < 18; hour++) {
    SLOT_TIMES.push(`${String(hour).padStart(2, '0')}:00`);
    SLOT_TIMES.push(`${String(hour).padStart(2, '0')}:30`);
}

// DOM elemek
const nowDisplay = document.getElementById('now-display');
const datePicker = document.getElementById('date-picker');
const slotsContainer = document.getElementById('slots');
const cancelBtn = document.getElementById('cancel-btn');
const resetBtn = document.getElementById('reset-btn');
const resultBox = document.getElementById('result');

// Állapot
let selectedSlot = null; // Date objektum a kiválasztott időponthoz

// Magyar dátum/idő formázás
const dateTimeFormat = new Intl.DateTimeFormat('hu-HU', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
});

function formatDateTime(date) {
    return dateTimeFormat.format(date);
}

// Két dátum közti különbség órákban (lehet negatív is)
function hoursBetween(from, to) {
    return (to.getTime() - from.getTime()) / (1000 * 60 * 60);
}

// Ember által olvasható időtartam (pl. "1 nap 3 óra 12 perc")
function formatDuration(totalHours) {
    const totalMinutes = Math.round(Math.abs(totalHours) * 60);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    const parts = [];
    if (days > 0) parts.push(`${days} nap`);
    if (hours > 0) parts.push(`${hours} óra`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes} perc`);
    return parts.join(' ');
}

// A jelenlegi idő kijelzése, másodpercenként frissítve
function updateNow() {
    nowDisplay.textContent = formatDateTime(new Date());
}

// Az adott naphoz tartozó időpont gombok kirajzolása
function renderSlots() {
    slotsContainer.innerHTML = '';
    selectedSlot = null;
    cancelBtn.disabled = true;
    resultBox.innerHTML = '';

    const now = new Date();
    const [year, month, day] = datePicker.value.split('-').map(Number);

    SLOT_TIMES.forEach((time) => {
        const [h, m] = time.split(':').map(Number);
        const slotDate = new Date(year, month - 1, day, h, m, 0, 0);
        const isPast = slotDate.getTime() <= now.getTime();

        const btn = document.createElement('button');
        btn.className = 'slot rounded-lg border-2 border-slate-200 bg-white py-2 text-sm font-semibold text-slate-700';
        btn.textContent = time;
        btn.disabled = isPast;
        btn.dataset.time = time;

        if (!isPast) {
            btn.addEventListener('click', () => selectSlot(slotDate, btn));
        }

        slotsContainer.appendChild(btn);
    });
}

function selectSlot(slotDate, btn) {
    selectedSlot = slotDate;
    cancelBtn.disabled = false;
    resultBox.innerHTML = '';

    document.querySelectorAll('.slot').forEach((s) => s.classList.remove('selected'));
    btn.classList.add('selected');
}

// A 24 órás szabály kiértékelése és az eredmény megjelenítése
function simulateCancellation() {
    if (!selectedSlot) return;

    const now = new Date();
    const hoursUntil = hoursBetween(now, selectedSlot);
    const allowed = hoursUntil >= CANCELLATION_WINDOW_HOURS;

    let title, detail, classes, icon;

    if (allowed) {
        title = 'Lemondás engedélyezve';
        detail = `Az időpontig még <strong>${formatDuration(hoursUntil)}</strong> van hátra, `
            + `ami több mint a kötelező ${CANCELLATION_WINDOW_HOURS} óra.`;
        classes = 'bg-emerald-50 border-emerald-300 text-emerald-800';
        icon = '✓';
    } else if (hoursUntil < 0) {
        title = 'Lemondás elutasítva';
        detail = `Ez az időpont már <strong>elmúlt</strong> (${formatDuration(hoursUntil)} telt el azóta), nem mondható le.`;
        classes = 'bg-rose-50 border-rose-300 text-rose-800';
        icon = '✕';
    } else {
        title = 'Lemondás elutasítva';
        const missing = CANCELLATION_WINDOW_HOURS - hoursUntil;
        detail = `Az időpontig csak <strong>${formatDuration(hoursUntil)}</strong> van hátra. `
            + `A 24 órás határidőhöz <strong>${formatDuration(missing)}</strong> hiányzik.`;
        classes = 'bg-rose-50 border-rose-300 text-rose-800';
        icon = '✕';
    }

    resultBox.innerHTML = `
        <div class="fade-in rounded-xl border-2 ${classes} p-4">
            <div class="flex items-start gap-3">
                <span class="flex-shrink-0 w-7 h-7 rounded-full bg-white/70 flex items-center justify-center font-bold">${icon}</span>
                <div>
                    <p class="font-bold">${title}</p>
                    <p class="text-sm mt-1 leading-relaxed">${detail}</p>
                    <p class="text-xs mt-2 opacity-70">Kiválasztott időpont: ${formatDateTime(selectedSlot)}</p>
                </div>
            </div>
        </div>
    `;
}

function reset() {
    const today = new Date();
    datePicker.value = toDateInputValue(today);
    renderSlots();
}

// Date -> "YYYY-MM-DD" a helyi időzóna szerint
function toDateInputValue(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// Inicializálás
datePicker.value = toDateInputValue(new Date());
datePicker.min = toDateInputValue(new Date());
updateNow();
setInterval(updateNow, 1000);
renderSlots();

datePicker.addEventListener('change', renderSlots);
cancelBtn.addEventListener('click', simulateCancellation);
resetBtn.addEventListener('click', reset);
