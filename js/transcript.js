// ============================================================
// Tabib · transcript.js  ·  OWNED BY: friend (feat/ui-shell)
// Transcript display, speech recognition, input handling.
// Calls scheduleAnalyze() (from ai.js) after each new turn.
// ============================================================

// ============= SPEECH =============
function initSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    document.getElementById('micBtn').style.display = 'none';
    return;
  }
  state.recognition = new SR();
  state.recognition.continuous = true;
  state.recognition.interimResults = true;
  state.recognition.lang = 'en-US';
  // For Arabic, change to 'ar-SA'. Chrome handles code-switching reasonably.

  state.recognition.onresult = (event) => {
    let interim = '';
    let final = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) final += t;
      else interim += t;
    }
    if (final.trim()) {
      pushTurn(state.currentSpeaker, final.trim());
      state.interimText = '';
    } else {
      state.interimText = interim;
    }
    renderTranscript();
  };

  // Auto-restart if it cuts out while we're "recording"
  state.recognition.onend = () => {
    if (state.isRecording) {
      try { state.recognition.start(); } catch (e) {}
    }
  };
}

function toggleMic() {
  if (!state.recognition) {
    alert('Speech recognition not available in this browser. Use Chrome.');
    return;
  }
  state.isRecording = !state.isRecording;
  const btn = document.getElementById('micBtn');
  const status = document.getElementById('recordingStatus');
  const label = document.getElementById('recordingLabel');
  if (state.isRecording) {
    try { state.recognition.start(); } catch (e) {}
    btn.classList.add('recording');
    status.classList.add('active');
    label.textContent = 'RECORDING';
  } else {
    state.recognition.stop();
    btn.classList.remove('recording');
    status.classList.remove('active');
    label.textContent = 'IDLE';
  }
}

// ============= SPEAKER TOGGLE =============
function setSpeaker(s) {
  state.currentSpeaker = s;
  document.querySelectorAll('.speaker-toggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.speaker === s);
  });
}

// ============= INPUT =============
function addTurn() {
  const input = document.getElementById('textInput');
  const text = input.value.trim();
  if (!text) return;
  pushTurn(state.currentSpeaker, text);
  input.value = '';
  renderTranscript();
}

function pushTurn(speaker, text) {
  state.transcript.push({ speaker, text, ts: Date.now() });
  // Trigger AI analysis (defined in ai.js)
  if (typeof scheduleAnalyze === 'function') scheduleAnalyze();
}

// ============= RENDER =============
function renderTranscript() {
  const el = document.getElementById('transcript');
  const empty = document.getElementById('transcriptEmpty');

  if (state.transcript.length === 0 && !state.interimText) {
    empty.style.display = 'block';
    el.innerHTML = '';
    el.appendChild(empty);
    return;
  }

  empty.style.display = 'none';

  let html = state.transcript.map(t => `
    <div class="turn ${t.speaker}">
      <div class="turn-label">${t.speaker}</div>
      <div class="turn-text">${escapeHtml(t.text)}</div>
    </div>
  `).join('');

  if (state.interimText) {
    html += `
      <div class="turn ${state.currentSpeaker}">
        <div class="turn-label">${state.currentSpeaker}</div>
        <div class="turn-text live">${escapeHtml(state.interimText)}…</div>
      </div>`;
  }

  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
}
