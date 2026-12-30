import {
  HUMAN_COACHING_FOCUS,
  ROLEPLAY_RUBRIC,
  ROLEPLAY_SCENARIOS,
  type RoleplayChannel,
} from '../data/roleplay';
import { esc, escAttr } from '../html-utils';
import { getGlobalLanguage } from '../services/game-feel';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface RoleplayDebrief {
  selfTotal: number;
  buddyTotal: number;
  maxTotal: number;
  weakestSkillLabel: string;
  summaryText: string;
}

export function computeRoleplayDebrief(
  scenarioTitle: string,
  selfScores: Record<string, number>,
  buddyScores: Record<string, number>,
): RoleplayDebrief {
  const maxTotal = ROLEPLAY_RUBRIC.length * 5;
  let selfTotal = 0;
  let buddyTotal = 0;
  let weakestLabel = ROLEPLAY_RUBRIC[0]!.label;
  let lowestAvg = Infinity;

  for (const item of ROLEPLAY_RUBRIC) {
    const s = selfScores[item.id] ?? 0;
    const b = buddyScores[item.id] ?? 0;
    selfTotal += s;
    buddyTotal += b;
    const avg = (s + b) / 2;
    if (avg < lowestAvg) {
      lowestAvg = avg;
      weakestLabel = item.label;
    }
  }

  const summaryText = [
    `*Buddy Roleplay Debrief - ${scenarioTitle}*`,
    `Self Score: ${selfTotal}/${maxTotal} | Buddy Score: ${buddyTotal}/${maxTotal}`,
    `#1 Skill to Drill Next: ${weakestLabel}`,
  ].join('\n');

  return {
    selfTotal,
    buddyTotal,
    maxTotal,
    weakestSkillLabel: weakestLabel,
    summaryText,
  };
}

let selectedChannel: RoleplayChannel | 'all' = 'all';
let selectedScenarioId = ROLEPLAY_SCENARIOS[0]!.id;
let selfScores: Record<string, number> = {};
let buddyScores: Record<string, number> = {};
let secondsLeft = 180;
let timerHandle: ReturnType<typeof setInterval> | null = null;

const CHANNELS: Array<{ key: RoleplayChannel | 'all'; label: string; bmLabel: string }> = [
  { key: 'all', label: 'All Drills', bmLabel: 'Semua Latihan' },
  { key: 'Face-to-Face', label: 'Face-to-Face / Cafe', bmLabel: 'Bersemuka / Kafe' },
  { key: 'Walk-In', label: 'Shop Walk-In', bmLabel: 'Walk-In Kedai' },
  { key: 'Phone Call', label: 'Phone Call', bmLabel: 'Panggilan Telefon' },
  { key: 'Closing Table', label: 'Closing Table', bmLabel: 'Meja Penutupan' },
];

export function stopRoleplayTimer(): void {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function renderRoleplayDojo(body: HTMLElement): void {
  const filteredScenarios =
    selectedChannel === 'all'
      ? ROLEPLAY_SCENARIOS
      : ROLEPLAY_SCENARIOS.filter((s) => s.channel === selectedChannel);
  const scenario =
    filteredScenarios.find((s) => s.id === selectedScenarioId) ??
    filteredScenarios[0] ??
    ROLEPLAY_SCENARIOS[0]!;
  selectedScenarioId = scenario.id;
  const debrief = computeRoleplayDebrief(scenario.title, selfScores, buddyScores);
  const scoredCount = Object.keys(selfScores).length + Object.keys(buddyScores).length;
  const isBm = getGlobalLanguage() === 'bm';

  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <section class="dojo-hero">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div>
            <div class="dossier-kicker">${isBm ? 'Ruang Latihan Berasingan · Rehat Sebentar Dari Panggilan' : 'Standalone Practice Deck · Step Away From The Dialer'}</div>
            <h2 class="serif-title" style="font-size:21px; margin:3px 0 4px;">${isBm ? 'Dojo Roleplay Berpasangan (15 Minit)' : '15-Minute Buddy Roleplay Dojo'}</h2>
            <div class="muted" style="font-size:13px;">
              ${isBm ? 'Latih pertemuan bersemuka, walk-in, panggilan sejuk, dan bantahan penutupan bersama rakan. Beri skor 1-5 dan tukar peranan.' : 'Practice face-to-face meetings, walk-ins, cold calls, and closing stalls with a partner. Score Self & Buddy (1-5), then swap roles.'}
            </div>
          </div>
          <div class="mode-switch">
            ${CHANNELS.map(
              (ch) => `
              <button type="button" class="mode-switch-btn ${selectedChannel === ch.key ? 'active' : ''}" data-rp-ch="${escAttr(ch.key)}">
                ${esc(isBm ? ch.bmLabel : ch.label)}
              </button>
            `,
            ).join('')}
          </div>
        </div>
      </section>

      <div class="pill-group">
        ${filteredScenarios
          .map(
            (sc) => `
          <button type="button" class="pill ${sc.id === scenario.id ? 'active' : ''}" data-rp-sc="${escAttr(sc.id)}">
            ${esc(sc.channel)} · ${esc(sc.title)}
          </button>
        `,
          )
          .join('')}
      </div>

      <div class="battlecard-grid">
        <article class="battlecard">
          <div class="focus-eyebrow" style="margin:0;">Advisor Brief · ${esc(scenario.channel)}</div>
          <h3 style="font-size:15px; margin:4px 0 6px;">${esc(scenario.title)}</h3>
          <p style="font-size:13px; margin-bottom:10px;">${esc(scenario.agentBrief)}</p>
          <div style="padding:8px 10px; border-radius:6px; background:var(--success-soft); color:var(--success); font-size:12.5px;">
            <strong>Win Condition:</strong> ${esc(scenario.winCondition)}
          </div>
        </article>

        <article class="battlecard" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
          <div>
            <div class="focus-eyebrow" style="margin:0;">Buddy Pushback Guide (Read only by Partner)</div>
            <p style="font-size:13px; margin-top:6px;">${esc(scenario.buddyPrompt)}</p>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:10px; border-top:1px solid var(--border); flex-wrap:wrap;">
            <strong id="rp-timer-display" class="dojo-timer-big">${esc(formatTimer(secondsLeft))}</strong>
            <div class="row-actions">
              <button type="button" class="btn btn-primary btn-xs" id="rp-timer-start">${timerHandle ? 'Running' : 'Start 3:00'}</button>
              <button type="button" class="btn btn-secondary btn-xs" id="rp-timer-pause">Pause</button>
              <button type="button" class="btn btn-secondary btn-xs" id="rp-timer-reset">Reset</button>
            </div>
          </div>
        </article>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">Self &amp; Buddy Scoring Rubric (1 = Needs Work · 5 = Sharp)</h3>
          <div class="row-actions">
            <button type="button" class="btn btn-secondary btn-xs" id="rp-copy-debrief">${iconSvg('copy', 12)} Copy Debrief</button>
            <button type="button" class="btn btn-primary btn-xs" id="rp-swap-roles">Swap Roles &amp; Reset</button>
          </div>
        </div>
        <div class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
          ${ROLEPLAY_RUBRIC.map((crit) => {
            const sVal = selfScores[crit.id] ?? 0;
            const bVal = buddyScores[crit.id] ?? 0;
            return `
              <div style="padding:10px 12px; border:1px solid var(--border); border-radius:8px; background:var(--surface-subtle);">
                <div style="font-weight:700; font-size:13px;">${esc(crit.label)}</div>
                <div class="muted" style="font-size:11.5px; margin-bottom:8px;">${esc(crit.lowAnchor)} &nbsp;·&nbsp; ${esc(crit.highAnchor)}</div>
                <div style="display:flex; gap:18px; flex-wrap:wrap; align-items:center;">
                  <div style="display:flex; align-items:center; gap:6px;">
                    <span class="muted" style="font-size:12px; min-width:44px;">Self:</span>
                    ${[1, 2, 3, 4, 5]
                      .map(
                        (n) => `<button type="button" class="pill ${sVal === n ? 'active' : ''}" data-rp-self="${escAttr(crit.id)}" data-rp-val="${n}">${n}</button>`,
                      )
                      .join('')}
                  </div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <span class="muted" style="font-size:12px; min-width:44px;">Buddy:</span>
                    ${[1, 2, 3, 4, 5]
                      .map(
                        (n) => `<button type="button" class="pill ${bVal === n ? 'active' : ''}" data-rp-buddy="${escAttr(crit.id)}" data-rp-val="${n}">${n}</button>`,
                      )
                      .join('')}
                  </div>
                </div>
              </div>
            `;
          }).join('')}

          ${
            scoredCount > 0
              ? `<div style="padding:12px 14px; border-radius:8px; background:var(--accent-soft); display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                  <div>
                    <strong>Self: ${esc(debrief.selfTotal)}/${esc(debrief.maxTotal)} · Buddy: ${esc(debrief.buddyTotal)}/${esc(debrief.maxTotal)}</strong>
                    <div class="muted">#1 Skill to Drill Next Round: <strong>${esc(debrief.weakestSkillLabel)}</strong></div>
                  </div>
                </div>`
              : ''
          }
        </div>
      </section>

      <details class="panel" style="padding:12px 16px;">
        <summary style="cursor:pointer; font-weight:700; font-size:13px;">
          What Software Cannot Train: Senior Agent Live Coaching Checklist
        </summary>
        <div class="battlecard-grid" style="margin-top:12px;">
          ${HUMAN_COACHING_FOCUS.map(
            (item) => `
            <div class="battlecard">
              <div style="font-weight:700; font-size:13px; margin-bottom:4px;">${esc(item.title)}</div>
              <div class="muted" style="font-size:12.5px;">${esc(item.detail)}</div>
            </div>
          `,
          ).join('')}
        </div>
      </details>
    </div>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-rp-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.rpCh as RoleplayChannel | 'all' | undefined;
      if (ch && ch !== selectedChannel) {
        stopRoleplayTimer();
        selectedChannel = ch;
        secondsLeft = 180;
        renderRoleplayDojo(body);
      }
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-rp-sc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.rpSc) {
        stopRoleplayTimer();
        selectedScenarioId = btn.dataset.rpSc;
        secondsLeft = 180;
        renderRoleplayDojo(body);
      }
    });
  });

  body.querySelector('#rp-timer-start')?.addEventListener('click', () => {
    if (timerHandle) return;
    timerHandle = setInterval(() => {
      secondsLeft = Math.max(0, secondsLeft - 1);
      const el = body.querySelector('#rp-timer-display');
      if (el) el.textContent = formatTimer(secondsLeft);
      if (secondsLeft === 0) {
        stopRoleplayTimer();
        showToast('Time is up! Score Self & Buddy now.');
      }
    }, 1000);
    renderRoleplayDojo(body);
  });

  body.querySelector('#rp-timer-pause')?.addEventListener('click', () => {
    stopRoleplayTimer();
    renderRoleplayDojo(body);
  });

  body.querySelector('#rp-timer-reset')?.addEventListener('click', () => {
    stopRoleplayTimer();
    secondsLeft = 180;
    renderRoleplayDojo(body);
  });

  body.querySelectorAll<HTMLButtonElement>('[data-rp-self]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.rpSelf;
      const val = Number(btn.dataset.rpVal);
      if (id && val) {
        selfScores[id] = val;
        renderRoleplayDojo(body);
      }
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-rp-buddy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.rpBuddy;
      const val = Number(btn.dataset.rpVal);
      if (id && val) {
        buddyScores[id] = val;
        renderRoleplayDojo(body);
      }
    });
  });

  body.querySelector('#rp-copy-debrief')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(debrief.summaryText).then(
      () => showToast('Roleplay debrief copied'),
      () => showToast('Copy failed'),
    );
  });

  body.querySelector('#rp-swap-roles')?.addEventListener('click', () => {
    stopRoleplayTimer();
    selfScores = {};
    buddyScores = {};
    secondsLeft = 180;
    showToast('Roles swapped - timer & rubric reset');
    renderRoleplayDojo(body);
  });
}
