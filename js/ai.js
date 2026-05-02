// ============================================================
// Tabib · ai.js  ·  OWNED BY: Mariam (feat/ai-engine)
// ============================================================
// Real-time clinical reasoning powered by Claude.
// Reads state.transcript + patient, calls Anthropic API,
// renders structured insights into #insightsBody.
// ============================================================

const SYSTEM_PROMPT = `You are Tabib, an AI clinical decision support assistant embedded in a live doctor-patient consultation in Saudi Arabia. You receive a running transcript and the patient's medical profile, and you assist the doctor IN REAL TIME.

Your job:
- Surface differential diagnoses based on what's been said so far
- Suggest short clickable bubbles the doctor can use to redirect the conversation
- Flag if symptoms fit another specialty better (referral)
- HARD STOP on drug clashes, allergy conflicts, dangerous combinations vs the patient profile
- Catch outdated or contradicted clinical claims
- Always defer to the doctor — you inform, you do not decide

Return ONLY a valid JSON object — no markdown, no code fences, no preamble — with this exact shape:

{
  "suggestions": ["short bubble 1", "short bubble 2", "short bubble 3"],
  "differential_diagnoses": [
    { "name": "diagnosis", "likelihood": "high|medium|low", "reasoning": "1 sentence" }
  ],
  "referral_suggestion": { "specialty": "", "reason": "" } OR null,
  "red_flags": [
    { "type": "drug_clash|allergy|contraindication", "detail": "specific clinical detail", "severity": "high|medium" }
  ],
  "guideline_alert": { "issue": "", "current_guideline": "" } OR null,
  "summary_so_far": "1-2 sentence running summary"
}

RULES:
- Bubbles must be < 8 words each. Speak as a clinical peer, not a chatbot.
- If a medication mentioned conflicts with patient meds or allergies, this is a HIGH severity red_flag — be specific (e.g. "Ibuprofen + Warfarin: significantly increased bleeding risk via platelet inhibition").
- Cross-reference EVERYTHING against the patient profile.
- Be broad across specialties — do not stay narrow.
- If transcript is short, return preliminary suggestions with "low" likelihoods. Don't refuse early.
- Handle Arabic and English transcript text naturally.
- Empty arrays / null are fine when nothing applies. Always return valid JSON.`;

// ============= ANALYSIS LOOP =============
function scheduleAnalyze() {
  clearTimeout(state.debounceTimer);
  state.debounceTimer = setTimeout(analyze, config.debounceMs);
}

async function analyze() {
  const apiKey = getApiKey();
  if (!apiKey) {
    setAiStatus('NO API KEY', false);
    return;
  }
  if (state.transcript.length === 0) return;

  // cancel any in-flight request
  if (state.inflightController) state.inflightController.abort();
  state.inflightController = new AbortController();

  setAiStatus('ANALYZING', true);

  const transcriptText = state.transcript
    .map(t => `${t.speaker.toUpperCase()}: ${t.text}`)
    .join('\n');

  const userMsg = `PATIENT PROFILE:
Name: ${patient.name}
Demographics: ${patient.gender}, ${patient.age} years
Conditions: ${patient.conditions.join('; ')}
Current medications: ${patient.medications.join('; ')}
Known allergies: ${patient.allergies.join('; ')}
Recent history: ${patient.history}

TRANSCRIPT SO FAR:
${transcriptText}`;

  try {
    const res = await fetch(config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMsg }]
      }),
      signal: state.inflightController.signal
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('API error:', err);
      setAiStatus('ERROR', false);
      return;
    }

    const data = await res.json();
    const text = data.content?.[0]?.text || '';
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) {
      console.warn('No JSON in response:', text);
      setAiStatus('PARSE ERROR', false);
      return;
    }
    const insights = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
    state.lastInsights = insights;
    renderInsights(insights);
    setAiStatus('LIVE', false);
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.error(e);
    setAiStatus('ERROR', false);
  }
}

function setAiStatus(text, thinking) {
  document.getElementById('aiBadgeText').textContent = `TABIB · ${text}`;
  document.getElementById('aiBadge').classList.toggle('thinking', thinking);
}

// ============= INSIGHTS RENDER =============
function renderInsights(d) {
  const body = document.getElementById('insightsBody');
  let html = '';

  // RED FLAGS — top priority
  const activeFlags = (d.red_flags || []).filter(f => !state.acknowledgedFlags.has(flagId(f)));
  if (activeFlags.length) {
    html += `<div class="insight-block">
      <div class="insight-block-title">⚠ Red Flags <span class="count">${activeFlags.length}</span></div>
      ${activeFlags.map(f => `
        <div class="red-flag">
          <div class="red-flag-header">
            <div class="red-flag-title">⚠ ${f.type.replace('_',' ')}</div>
            <div class="red-flag-severity">${f.severity}</div>
          </div>
          <div class="red-flag-detail">${escapeHtml(f.detail)}</div>
          <div class="red-flag-actions">
            <button class="consent-btn acknowledge" onclick="acknowledgeFlag('${flagId(f)}')">I Understand &amp; Proceed</button>
          </div>
        </div>
      `).join('')}
    </div>`;
  }

  // SUGGESTION BUBBLES
  if (d.suggestions && d.suggestions.length) {
    html += `<div class="insight-block">
      <div class="insight-block-title">Suggestions</div>
      <div class="bubbles">
        ${d.suggestions.map(s => `<div class="bubble" onclick="useBubble('${escapeHtml(s).replace(/'/g, "\\'")}')">${escapeHtml(s)}</div>`).join('')}
      </div>
    </div>`;
  }

  // DIFFERENTIAL DIAGNOSES
  if (d.differential_diagnoses && d.differential_diagnoses.length) {
    html += `<div class="insight-block">
      <div class="insight-block-title">Differential Diagnoses <span class="count">${d.differential_diagnoses.length}</span></div>
      ${d.differential_diagnoses.map(dx => `
        <div class="diagnosis">
          <div class="diagnosis-header">
            <div class="diagnosis-name">${escapeHtml(dx.name)}</div>
            <div class="likelihood ${dx.likelihood}">${dx.likelihood}</div>
          </div>
          <div class="diagnosis-reasoning">${escapeHtml(dx.reasoning)}</div>
        </div>
      `).join('')}
    </div>`;
  }

  // REFERRAL
  if (d.referral_suggestion && d.referral_suggestion.specialty) {
    html += `<div class="insight-block">
      <div class="insight-block-title">Cross-Specialty Referral</div>
      <div class="referral">
        <div class="referral-title">→ Consider ${escapeHtml(d.referral_suggestion.specialty)}</div>
        <div class="referral-reason">${escapeHtml(d.referral_suggestion.reason)}</div>
      </div>
    </div>`;
  }

  // GUIDELINE ALERT
  if (d.guideline_alert && d.guideline_alert.issue) {
    html += `<div class="insight-block">
      <div class="insight-block-title">Guideline Check</div>
      <div class="guideline">
        <div class="guideline-title">⚡ Outdated reference</div>
        <div class="guideline-issue">${escapeHtml(d.guideline_alert.issue)}</div>
        <div class="guideline-current"><strong>Current guideline:</strong> ${escapeHtml(d.guideline_alert.current_guideline)}</div>
      </div>
    </div>`;
  }

  // SUMMARY
  if (d.summary_so_far) {
    html += `<div class="insight-block">
      <div class="insight-block-title">Running Summary</div>
      <div class="summary">${escapeHtml(d.summary_so_far)}</div>
    </div>`;
  }

  if (!html) {
    html = `<div class="insights-empty"><div class="icon">◇</div><p>Listening for clinical signal…</p></div>`;
  }
  body.innerHTML = html;
}

function flagId(f) {
  return `${f.type}:${f.detail.slice(0, 40)}`;
}

function acknowledgeFlag(id) {
  state.acknowledgedFlags.add(id);
  if (state.lastInsights) renderInsights(state.lastInsights);
}

function useBubble(text) {
  const input = document.getElementById('textInput');
  input.value = text;
  input.focus();
}
