const clockEl = document.getElementById('clock');
const alarmTimeEl = document.getElementById('alarmTime');
const alarmLabelEl = document.getElementById('alarmLabel');
const addBtn = document.getElementById('addBtn');
const alarmListEl = document.getElementById('alarmList');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalLabel = document.getElementById('modalLabel');
const stopBtn = document.getElementById('stopBtn');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringingAlarmId = null;

function pad(n) {
  return String(n).padStart(2, '0');
}

function tick() {
  const now = new Date();
  const h = pad(now.getHours());
  const m = pad(now.getMinutes());
  const s = pad(now.getSeconds());
  clockEl.textContent = `${h}:${m}:${s}`;

  if (s === '00') checkAlarms(now);
}

function checkAlarms(now) {
  const current = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  alarms.forEach(alarm => {
    if (alarm.enabled && alarm.time === current && ringingAlarmId !== alarm.id) {
      triggerAlarm(alarm);
    }
  });
}

function triggerAlarm(alarm) {
  ringingAlarmId = alarm.id;
  modalTitle.textContent = alarm.time;
  modalLabel.textContent = alarm.label || '';
  modal.classList.remove('hidden');
  startBeep();
}

function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function beep() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.setValueAtTime(1100, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.5);
  }

  beep();
  audioCtx._interval = setInterval(beep, 800);
}

function stopBeep() {
  if (audioCtx) {
    clearInterval(audioCtx._interval);
    audioCtx.close();
    audioCtx = null;
  }
  ringingAlarmId = null;
  modal.classList.add('hidden');
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  alarmListEl.innerHTML = '';
  alarms.slice().sort((a, b) => a.time.localeCompare(b.time)).forEach(alarm => {
    const li = document.createElement('li');
    li.className = 'alarm-item';
    li.dataset.id = alarm.id;
    li.innerHTML = `
      <div class="alarm-info">
        <span class="alarm-time">${alarm.time}</span>
        ${alarm.label ? `<span class="alarm-label">${alarm.label}</span>` : ''}
      </div>
      <div class="alarm-actions">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
        <button class="delete-btn" title="削除">✕</button>
      </div>
    `;

    li.querySelector('input[type="checkbox"]').addEventListener('change', e => {
      alarm.enabled = e.target.checked;
      saveAlarms();
    });

    li.querySelector('.delete-btn').addEventListener('click', () => {
      alarms = alarms.filter(a => a.id !== alarm.id);
      saveAlarms();
      renderAlarms();
    });

    alarmListEl.appendChild(li);
  });
}

addBtn.addEventListener('click', () => {
  const time = alarmTimeEl.value;
  if (!time) return;
  alarms.push({
    id: Date.now(),
    time,
    label: alarmLabelEl.value.trim(),
    enabled: true,
  });
  saveAlarms();
  renderAlarms();
  alarmTimeEl.value = '';
  alarmLabelEl.value = '';
});

stopBtn.addEventListener('click', stopBeep);

setInterval(tick, 1000);
tick();
renderAlarms();
