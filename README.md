# Tabib · طبيب

> Live clinical decision support for doctors. Built at the Jeddah AI Hackathon, May 2026.

Tabib listens to a doctor-patient consultation in real time and surfaces:
- 🟢 Differential diagnoses ranked by likelihood
- 💬 Clickable suggestion bubbles to guide the conversation
- 🔀 Cross-specialty referral nudges (so narrow specialists don't miss the bigger picture)
- 🔴 Red-flag alerts on drug clashes, allergies, and contraindications — with a hard consent gate
- 📚 Outdated guideline alerts
- 📄 Auto-generated final consultation report and prescription

The doctor always has final say. Tabib informs, never decides.

## Stack
- Pure HTML/CSS/JS (no build step)
- Web Speech API for voice
- Anthropic Claude API for clinical reasoning

## Run locally
1. Open `index.html` in Chrome
2. Click **SET API KEY** → paste your Anthropic key
3. Start consulting

## Team
- Mariam — AI engine + report generation (`feat/ai-engine`)
- [Friend] — UI shell + patient + transcript (`feat/ui-shell`)
