// ============================================================
// Tabib · report.js  ·  OWNED BY: Mariam (feat/ai-engine)
// ============================================================
// Final consultation report generator.
// One Claude call → structured clinical report → printable modal.
// ============================================================

async function endConsultation() {
  const apiKey = getApiKey();
  if (!apiKey) {
    alert('Set your API key first');
    return;
  }
  if (state.transcript.length === 0) {
    alert('No consultation to summarize');
    return;
  }

  document.getElementById('reportBody').innerHTML = `
    <div style="text-align:center;padding:60px 20px;color:var(--text-dim)">
      <div style="font-family:'Fraunces',serif;font-size:20px;margin-bottom:16px">Generating consultation report…</div>
      <div class="loading-dots"><span></span><span></span><span></span></div>
    </div>`;
  document.getElementById('reportModal').style.display = 'flex';

  const transcriptText = state.transcript
    .map(t => `${t.speaker.toUpperCase()}: ${t.text}`)
    .join('\n');

  const reportPrompt = `You are generating the FINAL clinical consultation report.

PATIENT:
${patient.name}, ${patient.gender}, ${patient.age}, MRN ${patient.id}
Conditions: ${patient.conditions.join('; ')}
Medications: ${patient.medications.join('; ')}
Allergies: ${patient.allergies.join('; ')}

FULL TRANSCRIPT:
${transcriptText}

Return ONLY valid JSON (no markdown, no code fences) with this shape:
{
  "chief_complaint": "",
  "history_of_present_illness": "",
  "examination": "",
  "assessment": "",
  "diagnosis": ["primary diagnosis", "secondary if any"],
  "plan": ["plan item 1", "plan item 2"],
  "prescription": [{"drug":"", "dose":"", "frequency":"", "duration":""}],
  "follow_up": "",
  "referrals": ["specialty if needed"],
  "doctor_notes": "1-2 sentence clinical reasoning summary"
}`;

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
        max_tokens: 3000,
        messages: [{ role: 'user', content: reportPrompt }]
      })
    });
    const data = await res.json();
    const text = data.content?.[0]?.text || '';
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    const report = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
    renderReport(report);
  } catch (e) {
    console.error(e);
    document.getElementById('reportBody').innerHTML =
      `<div style="color:var(--red);padding:20px">Error generating report: ${e.message}</div>`;
  }
}

function renderReport(r) {
  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });

  let html = `
    <div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:flex-end">
      <div>
        <div style="font-family:'Fraunces',serif;font-size:24px;font-weight:500">${escapeHtml(patient.name)}</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--text-dim);margin-top:4px">MRN ${escapeHtml(patient.id)} · ${escapeHtml(patient.gender)} · ${patient.age} years</div>
      </div>
      <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--text-dim);text-align:right">
        ${today}<br>Tabib · Auto-generated
      </div>
    </div>

    <div class="report-section">
      <h3>Chief Complaint</h3>
      <p>${escapeHtml(r.chief_complaint || '—')}</p>
    </div>

    <div class="report-section">
      <h3>History of Present Illness</h3>
      <p>${escapeHtml(r.history_of_present_illness || '—')}</p>
    </div>`;

  if (r.examination) {
    html += `<div class="report-section">
      <h3>Examination</h3>
      <p>${escapeHtml(r.examination)}</p>
    </div>`;
  }

  html += `<div class="report-section">
      <h3>Assessment</h3>
      <p>${escapeHtml(r.assessment || '—')}</p>
    </div>`;

  if (r.diagnosis && r.diagnosis.length) {
    html += `<div class="report-section">
      <h3>Diagnosis</h3>
      <ul>${r.diagnosis.map(d => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
    </div>`;
  }

  if (r.plan && r.plan.length) {
    html += `<div class="report-section">
      <h3>Plan</h3>
      <ul>${r.plan.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
    </div>`;
  }

  if (r.prescription && r.prescription.length) {
    html += `<div class="report-section">
      <h3>Prescription</h3>
      ${r.prescription.map(rx => `
        <div class="rx-item">
          <div class="drug">${escapeHtml(rx.drug)}</div>
          <div class="dose">${escapeHtml(rx.dose)} · ${escapeHtml(rx.frequency)} · ${escapeHtml(rx.duration)}</div>
        </div>
      `).join('')}
    </div>`;
  }

  if (r.referrals && r.referrals.length) {
    html += `<div class="report-section">
      <h3>Referrals</h3>
      <ul>${r.referrals.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>`;
  }

  if (r.follow_up) {
    html += `<div class="report-section">
      <h3>Follow-up</h3>
      <p>${escapeHtml(r.follow_up)}</p>
    </div>`;
  }

  if (r.doctor_notes) {
    html += `<div class="report-section">
      <h3>Clinical Reasoning</h3>
      <p style="font-style:italic;color:var(--text-dim)">${escapeHtml(r.doctor_notes)}</p>
    </div>`;
  }

  html += `<div style="margin-top:32px;padding-top:16px;border-top:1px solid var(--border);font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--text-dim);text-align:center">
    Generated by Tabib · Reviewed and approved by attending physician
  </div>`;

  document.getElementById('reportBody').innerHTML = html;
  window.lastReport = r;
}

function closeReportModal() {
  document.getElementById('reportModal').style.display = 'none';
}

function copyReport() {
  if (!window.lastReport) return;
  navigator.clipboard.writeText(JSON.stringify(window.lastReport, null, 2));
  alert('Report copied to clipboard');
}
