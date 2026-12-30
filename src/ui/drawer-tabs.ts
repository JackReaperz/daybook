import { BUSINESS_CATEGORIES, PIPELINE_STAGES, type getPrepKitForCategory } from '../data';
import { getLocalizedObjections } from '../data/objections';
import type { ScriptTone } from '../data/playbooks';
import { esc, escAttr } from '../html-utils';
import { getCoachWhisper, getGlobalLanguage } from '../services/game-feel';
import { CALL_OUTCOME_PRESETS } from '../services/leads';
import type { CallOutcome, Lead, LeadSource } from '../types';
import { toDayKey } from './calendar';
import { iconSvg } from './icons';

const LEAD_SOURCES: LeadSource[] = ['osm', 'csv', 'smart-paste', 'manual', 'import'];

const OUTCOME_LABELS: Record<CallOutcome, string> = {
  no_answer: 'No Answer',
  gatekeeper: 'Gatekeeper',
  pic_spoke: 'PIC Spoke',
  wa_sent: 'WhatsApp Sent',
  booked: 'Booked Appt',
  not_interested: 'Not Interested',
};

export function renderCallTab(
  lead: Lead,
  activeTone: ScriptTone,
  walkInScript: string,
  gateScript: string,
  picScript: string,
  waScript: string,
  ghostScript: string,
  googleEmailUrl: string,
  facebookUrl: string,
  linkedinUrl: string,
  mapsUrl: string,
): string {
  const recentLogs = (lead.callLog ?? []).slice(0, 5);
  const whisper = getCoachWhisper(lead, activeTone);
  const isBm = activeTone === 'bm';
  const objections = getLocalizedObjections(activeTone);
  const nextDays: Array<{ key: string; label: string }> = [];
  const base = new Date();
  for (let i = 0; i < 5; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    nextDays.push({
      key: toDayKey(d),
      label: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric' }),
    });
  }

  return `
    <div class="drawer-section">
      <div class="coach-whisper" style="margin-bottom:10px;">
        <span class="coach-voice-tag">${esc(whisper.voice)}</span>
        <span>${esc(whisper.cue)}</span>
      </div>
      <div class="section-label">1-Tap Call Outcome (Auto-Logs &amp; Schedules Follow-Up)</div>
      <div class="pill-group">
        ${CALL_OUTCOME_PRESETS.map(
          (preset) => `
            <button type="button" class="pill" data-log-outcome="${escAttr(preset.outcome)}">
              ${esc(preset.label)}
            </button>
          `,
        ).join('')}
      </div>
    </div>

    <div class="drawer-section">
      <div class="inline-book-box">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span class="section-label" style="margin:0; color:var(--success);">Inline Quick-Book (Stay On Call)</span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <select class="select" id="drawer-book-day" style="flex:1; min-width:110px; padding:5px 8px; font-size:12px;">
            ${nextDays.map((d) => `<option value="${escAttr(d.key)}">${esc(d.label)} (${esc(d.key.slice(5))})</option>`).join('')}
          </select>
          <select class="select" id="drawer-book-time" style="width:94px; padding:5px 8px; font-size:12px;">
            <option value="10:00">10:00 AM</option>
            <option value="11:30">11:30 AM</option>
            <option value="14:00" selected>2:00 PM</option>
            <option value="16:00">4:00 PM</option>
            <option value="20:00">8:00 PM</option>
          </select>
          <button type="button" class="btn btn-primary btn-xs" id="drawer-lock-appt">${iconSvg('calendar', 12)} Lock Appt</button>
        </div>
      </div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Pipeline Stage</div>
      <div class="pill-group">
        ${PIPELINE_STAGES.map(
          (s) => `
            <button type="button" class="pill ${lead.stage === s.key ? 'active' : ''}" data-drawer-stage="${escAttr(s.key)}">
              ${esc(s.label)}
            </button>
          `,
        ).join('')}
      </div>
    </div>

    <div class="drawer-section">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <span class="section-label" style="margin:0;">Scripts (Walk-In · Phone · WA)</span>
        <div class="pill-group">
          <button type="button" class="pill ${activeTone === 'bm' ? 'active' : ''}" data-drawer-tone="bm">BM</button>
          <button type="button" class="pill ${activeTone === 'en' ? 'active' : ''}" data-drawer-tone="en">EN</button>
          <button type="button" class="pill ${activeTone === 'manglish' ? 'active' : ''}" data-drawer-tone="manglish">Manglish</button>
        </div>
      </div>
      ${renderScriptBlock('Gatekeeper Script', gateScript, 'gate')}
      ${renderScriptBlock('PIC Opening (First 30s)', picScript, 'pic')}
      ${renderScriptBlock('WhatsApp Follow-Up', waScript, 'wa')}
      <details style="margin-top:8px;">
        <summary style="cursor:pointer; font-size:12px; font-weight:600; color:var(--text-secondary);">
          ${isBm ? 'Lagi: Skrip Walk-In Fizikal & Hidupkan Semula Blue Ticks' : 'More: Physical Walk-In & Ghosting Revival Scripts'}
        </summary>
        <div style="margin-top:10px;">
          ${renderScriptBlock(isBm ? 'Walk-In Fizikal (Voss + Sandler)' : 'Physical Walk-In (Voss + Sandler)', walkInScript, 'walkin')}
          ${renderScriptBlock(isBm ? 'Hidupkan Semula Blue Ticks (3+ Hari)' : 'Ghosting Revival (3+ Days Blue Ticks)', ghostScript, 'ghost')}
        </div>
      </details>
    </div>

    <div class="drawer-section">
      <div class="section-label">${isBm ? 'Papan Bantahan Langsung (12 Bantahan · Tekan Semasa Panggilan)' : 'Live 12-Objection Rebuttals (Tap mid-call)'}</div>
      <div class="pill-group">
        ${objections
          .map(
            (o) => `<button type="button" class="pill" data-drawer-obj="${escAttr(o.id)}">${esc(o.chip)}</button>`,
          )
          .join('')}
      </div>
      <div id="drawer-obj-box" class="script-box" style="display:none; margin-top:8px; border-color:var(--accent);"></div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Research This Business &amp; Nearby Walk-Ins</div>
      <div class="row-actions">
        <a class="btn btn-secondary btn-xs" href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} Email</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(facebookUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Facebook</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} LinkedIn</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(`https://www.google.com/search?q=${encodeURIComponent(`"${lead.businessName}" Sdn Bhd director`)}`)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} SSM / Director</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Maps</a>
        ${
          lead.lat !== null && lead.lng !== null
            ? `<button type="button" class="btn btn-secondary btn-xs" id="drawer-walkins">${iconSvg('find', 12)} Walk-Ins (1km)</button>`
            : ''
        }
      </div>
    </div>

    ${
      recentLogs.length > 0
        ? `<div class="drawer-section">
            <div class="section-label">Recent Call History</div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${recentLogs
                .map(
                  (entry) => `
                  <div style="display:flex; justify-content:space-between; font-size:12.5px; padding:6px 10px; border-radius:6px; background:var(--surface-subtle);">
                    <strong>${esc(OUTCOME_LABELS[entry.outcome])}</strong>
                    <span class="muted">${esc(new Date(entry.at).toLocaleString('en-MY', { dateStyle: 'short', timeStyle: 'short' }))}</span>
                  </div>
                `,
                )
                .join('')}
            </div>
          </div>`
        : ''
    }
  `;
}

export function renderPrepTab(
  lead: Lead,
  prep: ReturnType<typeof getPrepKitForCategory>,
): string {
  const usedSet = new Set(lead.usedPrepQuestions ?? []);
  const isBm = getGlobalLanguage() === 'bm';
  const coreConcept = prep.painPoints[0] ?? 'Protect monthly income and business overhead before hospital bills.';
  const hiddenRisks = prep.painPoints.slice(1, 4);

  return `
    <div class="drawer-section">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <span class="section-label" style="margin:0;">${isBm ? '1. Model Mental Teras' : '1. Core Mental Model'} · ${esc(prep.framework)}</span>
        <button type="button" class="btn btn-secondary btn-xs" id="prep-drill-dojo">${isBm ? 'Latih di Dojo ->' : 'Drill in Dojo ->'}</button>
      </div>

      <div class="framework-rule" style="margin-bottom:12px;">
        <strong>${isBm ? 'Titik Buta Yang Perlu Anda Bantu Mereka Sedari:' : 'The Blind Spot You Must Help Them See:'}</strong><br/>
        ${esc(coreConcept)}
      </div>

      ${
        hiddenRisks.length > 0
          ? `<div style="margin-bottom:14px;">
              <div class="field-label" style="margin-bottom:5px;">${isBm ? 'Kenapa Prospek Ini Terdedah (Di Sebalik Tabir)' : 'Why This Prospect Feels Exposed (Behind the Scenes)'}</div>
              <ul style="padding-left:18px; font-size:13px; color:var(--text-secondary); line-height:1.55;">
                ${hiddenRisks.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      <div class="section-label" style="margin-top:4px;">${isBm ? '2. Soalan Berimpak Tinggi (Tekan Untuk Tanda)' : '2. High-Leverage Questions (Tap to Check Off)'}</div>
      <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
        ${prep.questions
          .map(
            (q) => `
            <div class="prep-q ${usedSet.has(q.rank) ? 'used' : ''}" data-prep-rank="${escAttr(q.rank)}" style="padding:10px 12px; border:1px solid var(--border); border-left:3px solid ${usedSet.has(q.rank) ? 'var(--success)' : 'var(--accent)'}; border-radius:var(--radius-sm); background:var(--surface-subtle);">
              <div style="font-weight:700; font-size:13.5px; color:var(--text); line-height:1.45;">
                ${usedSet.has(q.rank) ? '✓ ' : `#${esc(q.rank)} `}"${esc(q.text)}"
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
                <strong>${isBm ? 'Kenapa ia berkesan:' : 'Why it works:'}</strong> ${esc(q.why)}
              </div>
            </div>
          `,
          )
          .join('')}
      </div>

      <div class="section-label">${isBm ? '3. Bantahan Dijangka & Jawapan Tenang' : '3. Expected Pushback & Calm Reframe'}</div>
      <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:14px;">
        ${prep.objections
          .map(
            (o) => `
            <div style="padding:9px 11px; border:1px solid var(--border); border-left:3px solid var(--brass); border-radius:var(--radius-sm); background:var(--surface); font-size:13px; line-height:1.5;">
              ${esc(o)}
            </div>
          `,
          )
          .join('')}
      </div>

      <details style="border:1px solid var(--border); border-radius:var(--radius-sm); padding:9px 12px; background:var(--surface-subtle);">
        <summary style="cursor:pointer; font-size:12.5px; font-weight:700; color:var(--text);">
          ${isBm ? '4. Sudut Penyelesaian Takaful' : '4. Takaful Product Positioning Angles'} (${esc(prep.productAngle.length)})
        </summary>
        <ul style="padding-left:18px; margin-top:8px; font-size:13px; color:var(--text-secondary); line-height:1.55;">
          ${prep.productAngle.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
        </ul>
      </details>
    </div>
  `;
}

export function renderEditTab(
  lead: Lead,
  googlePhoneUrl: string,
  googleEmailUrl: string,
): string {
  const defaultAppt = new Date(Date.now() + 86_400_000);
  defaultAppt.setHours(10, 0, 0, 0);
  const defaultApptVal = new Date(
    defaultAppt.getTime() - defaultAppt.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 16);

  return `
    <form class="drawer-section" id="drawer-edit-form">
      <div class="section-label">Lead Details</div>
      <div class="form-grid">
        <div class="form-field full">
          <label class="field-label" for="df-businessName">Business Name</label>
          <input class="input" id="df-businessName" required value="${escAttr(lead.businessName)}" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-picName">PIC Name</label>
          <input class="input" id="df-picName" value="${escAttr(lead.picName)}" placeholder="e.g. Dr. Ahmad" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-category">Category</label>
          <select class="select" id="df-category">
            ${BUSINESS_CATEGORIES.map(
              (cat) =>
                `<option value="${escAttr(cat.key)}" ${lead.category === cat.key ? 'selected' : ''}>${esc(cat.name)}</option>`,
            ).join('')}
          </select>
        </div>
        <div class="form-field">
          <label class="field-label" for="df-phone">
            <span>Phone</span>
            ${
              !lead.phone
                ? `<a href="${escAttr(googlePhoneUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-size:11px;">Search Google</a>`
                : ''
            }
          </label>
          <input class="input" id="df-phone" value="${escAttr(lead.phone)}" placeholder="03-0000 0000" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-email">
            <span>Email</span>
            ${
              !lead.email
                ? `<a href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-size:11px;">Search Google</a>`
                : ''
            }
          </label>
          <input class="input" id="df-email" type="email" value="${escAttr(lead.email)}" placeholder="contact@example.com" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-area">Area / Town</label>
          <input class="input" id="df-area" value="${escAttr(lead.area)}" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-nextFollowUpAt">Next Follow-Up</label>
          <input class="input" id="df-nextFollowUpAt" type="datetime-local" value="${escAttr(toLocalDatetimeValue(lead.nextFollowUpAt))}" />
        </div>
        <div class="form-field full">
          <label class="field-label" for="df-address">Address</label>
          <input class="input" id="df-address" value="${escAttr(lead.address)}" />
        </div>
        <div class="form-field full">
          <label class="field-label" for="df-notes">Notes</label>
          <textarea class="textarea" id="df-notes" placeholder="Call notes, objections, next steps...">${esc(lead.notes)}</textarea>
        </div>
      </div>

      <details style="margin-top:14px; border:1px solid var(--border); border-radius:8px; padding:10px 12px;">
        <summary style="cursor:pointer; font-size:12.5px; font-weight:600; color:var(--text-secondary);">
          Advanced Fields & Offline Export (.vcf / .ics)
        </summary>
        <div class="form-grid" style="margin-top:10px;">
          <div class="form-field">
            <label class="field-label" for="df-source">Source</label>
            <select class="select" id="df-source">
              ${LEAD_SOURCES.map(
                (src) =>
                  `<option value="${escAttr(src)}" ${lead.source === src ? 'selected' : ''}>${esc(src)}</option>`,
              ).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="field-label" for="df-lastContact">Last Contact</label>
            <input class="input" id="df-lastContact" type="datetime-local" value="${escAttr(toLocalDatetimeValue(lead.lastContact))}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-lat">Latitude</label>
            <input class="input" id="df-lat" type="number" step="any" value="${escAttr(lead.lat ?? '')}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-lng">Longitude</label>
            <input class="input" id="df-lng" type="number" step="any" value="${escAttr(lead.lng ?? '')}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-website">Website</label>
            <input class="input" id="df-website" value="${escAttr(lead.website)}" placeholder="https://..." />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-mapsUrl">Google Maps URL</label>
            <input class="input" id="df-mapsUrl" value="${escAttr(lead.mapsUrl)}" />
          </div>
        </div>

        <div class="row-actions" style="margin-top:12px;">
          <button type="button" class="btn btn-secondary btn-xs" id="drawer-vcf">${iconSvg('vcard', 12)} Save .vcf</button>
          <button type="button" class="btn btn-secondary btn-xs" id="drawer-ics-toggle">${iconSvg('calendar', 12)} Add .ics</button>
        </div>

        <div id="drawer-ics-box" style="display:none; margin-top:10px; padding:10px; border:1px solid var(--border); border-radius:8px; background:var(--surface-subtle);">
          <div class="form-grid">
            <div class="form-field">
              <label class="field-label" for="ics-start">Date & Time</label>
              <input class="input" type="datetime-local" id="ics-start" value="${escAttr(defaultApptVal)}" />
            </div>
            <div class="form-field">
              <label class="field-label" for="ics-dur">Duration</label>
              <select class="select" id="ics-dur">
                <option value="20">20 mins</option>
                <option value="30" selected>30 mins</option>
                <option value="45">45 mins</option>
                <option value="60">60 mins</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" id="drawer-ics-download" style="margin-top:8px;">
            Download .ics
          </button>
        </div>
      </details>

      <div class="row-actions" style="margin-top:14px;">
        <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
        <button type="button" class="btn btn-secondary btn-sm" id="drawer-dnc-toggle">
          ${lead.doNotCall ? 'Unlock DNC' : 'Lock Do-Not-Call'}
        </button>
        <button type="button" class="btn btn-danger btn-sm" id="drawer-delete">${iconSvg('trash', 14)} Delete</button>
      </div>
    </form>
  `;
}

function renderScriptBlock(title: string, content: string, key: string): string {
  return `
    <div style="margin-bottom:12px;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:5px;">
        <span style="font-size:12px; font-weight:600; color:var(--text-secondary);">${esc(title)}</span>
        <button type="button" class="btn btn-secondary btn-xs" data-copy-script="${escAttr(content)}" data-script-key="${escAttr(key)}">
          ${iconSvg('copy', 12)} Copy
        </button>
      </div>
      <div class="script-box">${esc(content)}</div>
    </div>
  `;
}

function toLocalDatetimeValue(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
