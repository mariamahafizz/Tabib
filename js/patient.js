// ============================================================
// Tabib · patient.js  ·  OWNED BY: friend (feat/ui-shell)
// Patient data + profile modal rendering.
// ============================================================
//
// To swap the demo patient, edit the `patient` object below.
// Make sure conditions/medications/allergies are full strings
// (e.g. "Metformin 1000mg BID") — Tabib uses these verbatim
// to detect drug clashes.
// ============================================================

const patient = {
  name: 'Ahmed Al-Saud',
  age: 58,
  gender: 'Male',
  id: '4471',
  conditions: [
    'Type 2 Diabetes Mellitus (dx 2018)',
    'Hypertension',
    'Atrial Fibrillation'
  ],
  medications: [
    'Metformin 1000mg BID',
    'Warfarin 5mg daily',
    'Lisinopril 10mg daily',
    'Atorvastatin 20mg nightly'
  ],
  allergies: [
    'Penicillin (rash, hives)',
    'Sulfa drugs'
  ],
  history: 'Last visit 3 months ago for routine diabetic follow-up. HbA1c 7.2%. INR last checked 2 weeks ago: 2.4 (in range).'
};

// ============= MODAL =============
function openPatientModal() {
  document.getElementById('patientModal').style.display = 'flex';
}

function closePatientModal() {
  document.getElementById('patientModal').style.display = 'none';
}

// ============= RENDER =============
function renderPatientDetail() {
  // Update header chip
  document.getElementById('patientName').textContent = patient.name;
  document.getElementById('patientMeta').textContent =
    `${patient.gender.charAt(0)} · ${patient.age} · ID ${patient.id}`;
  document.getElementById('patientAvatar').textContent =
    patient.name.charAt(0).toUpperCase();

  // Render full detail grid
  const grid = document.getElementById('patientDetailGrid');
  grid.innerHTML = `
    <div class="detail-row">
      <div class="detail-label">Name</div>
      <div class="detail-value">${escapeHtml(patient.name)}</div>
    </div>
    <div class="detail-row">
      <div class="detail-label">Demographics</div>
      <div class="detail-value">${escapeHtml(patient.gender)} · ${patient.age} years · MRN ${escapeHtml(patient.id)}</div>
    </div>
    <div class="detail-row">
      <div class="detail-label">Conditions</div>
      <div class="detail-value">${patient.conditions.map(c => `<span class="tag cond">${escapeHtml(c)}</span>`).join('')}</div>
    </div>
    <div class="detail-row">
      <div class="detail-label">Medications</div>
      <div class="detail-value">${patient.medications.map(m => `<span class="tag med">${escapeHtml(m)}</span>`).join('')}</div>
    </div>
    <div class="detail-row">
      <div class="detail-label">Allergies</div>
      <div class="detail-value">${patient.allergies.map(a => `<span class="tag allergy">⚠ ${escapeHtml(a)}</span>`).join('')}</div>
    </div>
    <div class="detail-row">
      <div class="detail-label">History</div>
      <div class="detail-value">${escapeHtml(patient.history)}</div>
    </div>
  `;
}
