import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { esc, escAttr } from '../html-utils';
import { getGlobalLanguage } from '../services/game-feel';
import {
  buildDailyActivitySeries,
  computeActivityMetrics,
  computeLongestStreak,
  formatWhatsAppScorecard,
} from '../services/reports';
import type { AdvisorSettings, Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

let activeChart: Chart | null = null;

export function destroyMomentumChart(): void {
  if (activeChart) {
    activeChart.destroy();
    activeChart = null;
  }
}

export function renderMomentumPage(
  container: HTMLElement,
  leads: Lead[],
  settings: AdvisorSettings,
  onStartSprint: () => void,
): void {
  destroyMomentumChart();

  const metrics = computeActivityMetrics(leads);
  const longestStreak = computeLongestStreak(leads);
  const totalAllTimeCalls = leads.reduce((sum, l) => sum + (l.callLog?.length ?? l.callCount ?? 0), 0);
  const closedClients = leads.filter((l) => l.stage === 'client').length;
  const picsTotal = leads.filter((l) => ['pic', 'info', 'follow', 'appt', 'client'].includes(l.stage)).length;
  const fnaReadyTotal = leads.filter((l) => l.fna?.gapAgreed && l.fna?.budgetCleared && l.fna?.decisionMakerAligned).length;
  const jposSentTotal = leads.filter((l) => l.fna?.jposSent).length;
  const heatmap90 = buildDailyActivitySeries(leads, 84, settings.dailyCallGoal);
  const last7 = buildDailyActivitySeries(leads, 7, settings.dailyCallGoal);
  const isBm = getGlobalLanguage() === 'bm';

  const milestones = [
    { label: isBm ? 'Panggilan Pertama' : 'First Call Logged', done: totalAllTimeCalls >= 1 },
    { label: isBm ? 'Capai PIC Pertama' : 'First PIC Reached', done: picsTotal >= 1 },
    { label: isBm ? 'Fact-Find 3/3 Pertama' : 'First 3/3 Fact-Find', done: fnaReadyTotal >= 1 },
    { label: isBm ? 'Sebut Harga JPOS Dihantar' : 'First JPOS Quote Sent', done: jposSentTotal >= 1 },
    { label: isBm ? 'Temujanji Pertama' : 'First Appt Booked', done: metrics.totalAppts >= 1 },
  ];
  const unlockedCount = milestones.filter((m) => m.done).length;

  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <section class="focus-hero" style="margin-bottom:0;">
        <div class="focus-eyebrow">${isBm ? 'Bukti Usaha · Pencapaian Konsisten' : 'Proof of Work · Consistency Evidence'}</div>
        <div class="focus-main">
          <div>
            <div class="focus-title">
              ${
                totalAllTimeCalls === 0
                  ? (isBm
                      ? 'Misi Hari Pertama: Buat 1 Panggilan Hari Ini Untuk Nyalakan Petak #1'
                      : 'Day-1 Warmup Quest: Log 1 Call Today to Light Up Tile #1')
                  : isBm
                    ? `Rantaian ${esc(metrics.streakDays)} Hari · ${esc(totalAllTimeCalls)} Jumlah Panggilan`
                    : `${esc(metrics.streakDays)}-Day Active Streak · ${esc(totalAllTimeCalls)} Total Calls Stacked`
              }
            </div>
            <div class="muted">
              ${
                totalAllTimeCalls === 0
                  ? (isBm
                      ? 'Jangan risau lihat petak kosong. Satu panggilan pertama hari ini sudah cukup untuk mulakan momentum anda.'
                      : 'Ignore the empty grid. One quick call today lights up your first square and unlocks your first permanent milestone.')
                  : (isBm
                      ? 'Setiap petak di bawah ialah bukti nyata anda bertindak. Hari Ahad dilindungi automatik supaya rehat tidak memutus rantaian.'
                      : 'Every square below is undeniable proof you showed up. Sundays are automatically protected so rest never breaks your chain.')
              }
            </div>
          </div>
          <div class="row-actions">
            <button class="btn btn-primary btn-sm" id="mom-sprint">${iconSvg('phone', 14)} ${isBm ? 'Mula Pecutan 10 Panggilan' : 'Start 10-Call Sprint'}</button>
            <button class="btn btn-secondary btn-sm" id="mom-copy-wa">${iconSvg('copy', 14)} ${isBm ? 'Salin Kad Skor WA' : 'Copy WA Scorecard'}</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">${isBm ? 'Pencapaian Kekal (Tidak Pernah Reset)' : 'Permanent Competence Milestones (Never Reset)'}</h2>
          <span class="badge mono" style="color:var(--accent);">${esc(unlockedCount)} / ${esc(milestones.length)}</span>
        </div>
        <div class="panel-body" style="display:flex; gap:8px; flex-wrap:wrap;">
          ${milestones
            .map(
              (m) => `
              <span class="badge" style="padding:6px 10px; font-size:12px; ${m.done ? 'background:var(--accent-soft); color:var(--accent); border-color:var(--accent); font-weight:700;' : 'opacity:0.65;'}">
                ${m.done ? '✓ ' : '○ '}${esc(m.label)}
              </span>
            `,
            )
            .join('')}
        </div>
      </section>

      <div class="kpi-grid" style="margin-bottom:0;">
        <div class="kpi-card">
          <div class="kpi-label">${isBm ? 'Rantaian Aktif' : 'Active Streak'}</div>
          <div class="kpi-value" style="color:var(--accent);">${esc(metrics.streakDays)}d</div>
          <div class="kpi-sub">${isBm ? 'Rekod terbaik:' : 'Best streak:'} ${esc(longestStreak)}d</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${isBm ? 'Panggilan (7 Hari)' : 'Calls (Last 7 Days)'}</div>
          <div class="kpi-value">${esc(metrics.callsThisWeek)}</div>
          <div class="kpi-sub">${isBm ? 'Sasaran harian:' : 'Daily target:'} ${esc(settings.dailyCallGoal)}/day</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${isBm ? 'Nisbah Capai PIC' : 'Call -> PIC Ratio'}</div>
          <div class="kpi-value">${esc(metrics.callToPicPct)}%</div>
          <div class="kpi-sub">${esc(metrics.picsReachedWeek)} ${isBm ? 'PIC dicapai (7h)' : 'PICs reached (7d)'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${isBm ? 'Temujanji & Klien' : 'Appointments & Clients'}</div>
          <div class="kpi-value" style="color:var(--success);">${esc(metrics.totalAppts)} / ${esc(closedClients)}</div>
          <div class="kpi-sub">PIC -> Appt: ${esc(metrics.picToApptPct)}%</div>
        </div>
      </div>

      <div class="dash-grid">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${isBm ? 'Peta Bukti Usaha 84 Hari' : '84-Day Proof-of-Work Heatmap'}</h2>
            <span class="muted">${isBm ? 'Sentuh mana-mana petak untuk semak' : 'Hover any day to inspect'}</span>
          </div>
          <div class="panel-body">
            <div class="heatmap-grid">
              ${heatmap90
                .map(
                  (cell) => `
                  <div
                    class="hm-cell lv-${cell.level} ${cell.isToday ? 'today' : ''}"
                    title="${escAttr(`${cell.label}: ${cell.count} call${cell.count === 1 ? '' : 's'}${cell.isSunday ? ' (Sunday Protected)' : ''}`)}"
                  ></div>
                `,
                )
                .join('')}
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:10px; font-size:11.5px;" class="muted">
              <span>12 weeks ago</span>
              <span style="display:inline-flex; align-items:center; gap:4px;">
                Less
                <span class="hm-cell lv-0"></span>
                <span class="hm-cell lv-1"></span>
                <span class="hm-cell lv-2"></span>
                <span class="hm-cell lv-3"></span>
                <span class="hm-cell lv-4"></span>
                More
              </span>
              <span>Today</span>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${isBm ? 'Jumlah Panggilan Harian (7 Hari)' : '7-Day Daily Call Volume'}</h2>
            <span class="muted">${isBm ? 'Sasaran:' : 'Target:'} ${esc(settings.dailyCallGoal)} ${isBm ? 'panggilan/hari' : 'calls/day'}</span>
          </div>
          <div class="panel-body">
            <div style="height:190px; position:relative;">
              <canvas id="momentum-7d-chart"></canvas>
            </div>
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">${isBm ? 'Kenapa Konsistensi Berkesan (Sains Tingkah Laku)' : 'Why Consistency Works (The Behavioral Science)'}</h2>
          <span class="muted">${isBm ? 'Bukti mengatasi motivasi' : 'Evidence over motivation'}</span>
        </div>
        <div class="panel-body">
          <div class="battlecard-grid">
            <div class="battlecard">
              <div style="font-weight:600; font-size:13px; margin-bottom:4px;">${isBm ? '1. Melepasi Fasa Hasil Tertangguh' : '1. Surviving the Valley of Disappointment'}</div>
              <div class="muted">${isBm ? 'Dalam Takaful, 20 panggilan hebat hari ini mungkin beri 0 temujanji hari ini tetapi 3 temujanji minggu depan. Rekod usaha harian kekalkan rentak anda.' : 'In Takaful, 20 great calls today can yield 0 appointments today and 3 appointments next Tuesday. Tracking daily inputs (calls stacked) keeps you moving through delayed results.'}</div>
            </div>
            <div class="battlecard">
              <div style="font-weight:600; font-size:13px; margin-bottom:4px;">${isBm ? '2. Bukti Nyata Membina Keyakinan Sebenar' : '2. Undeniable Evidence Builds Real Confidence'}</div>
              <div class="muted">${isBm ? 'Keyakinan bukan datang daripada kata semangat semata-mata, tetapi melihat 30 petak terisi sebagai bukti anda tetap bertindak.' : "Confidence does not come from pep talks. It comes from looking at 30 filled squares on your heatmap and knowing you are someone who dials even when you don't feel like it."}</div>
            </div>
            <div class="battlecard">
              <div style="font-weight:600; font-size:13px; margin-bottom:4px;">${isBm ? '3. Perlindungan Hari Ahad Elak Putus Asa' : '3. Sunday Freeze Defeats the "What-the-Hell Effect"'}</div>
              <div class="muted">${isBm ? 'Rantaian terlalu ketat membuatkan orang berhenti bila terlepas satu hari. Melindungi hari Ahad menyokong rentak kerja 5-6 hari yang mampan.' : 'Rigid streaks backfire when a rest day resets you to zero and triggers a 2-week quit spiral. Protecting Sundays rewards sustainable 5-to-6-day production rhythms.'}</div>
            </div>
            <div class="battlecard">
              <div style="font-weight:600; font-size:13px; margin-bottom:4px;">${isBm ? '4. Nisbah Tunjuk Tepat Apa Perlu Dibaiki' : '4. Ratios Diagnose Exactly What to Fix'}</div>
              <div class="muted">${isBm ? 'Panggilan rendah = isu tabiat. Panggilan tinggi tapi PIC rendah = latih skrip Gatekeeper di Dojo. PIC tinggi tapi temujanji rendah = asah pembukaan SPIN/Challenger.' : 'Low Calls = habit problem (use 10-Call Sprint). High Calls + Low PIC % = Gatekeeper problem (drill Buddy Roleplay #1). High PIC + Low Appt % = Challenger/SPIN opening problem.'}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  const canvas = container.querySelector<HTMLCanvasElement>('#momentum-7d-chart');
  if (canvas) {
    const isDark = document.documentElement.dataset.theme === 'dark';
    const barColor = isDark ? '#2dd4bf' : '#0f4c5c';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(9,9,11,0.08)';
    const tickColor = isDark ? '#a1a1aa' : '#71717a';

    activeChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: last7.map((d) => `${d.dayShort} ${d.label.split(' ')[0]}`),
        datasets: [
          {
            label: 'Calls Logged',
            data: last7.map((d) => d.count),
            backgroundColor: barColor,
            borderRadius: 6,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: tickColor } },
          y: {
            beginAtZero: true,
            suggestedMax: settings.dailyCallGoal,
            grid: { color: gridColor },
            ticks: { color: tickColor, precision: 0 },
          },
        },
      },
    });
  }

  container.querySelector('#mom-sprint')?.addEventListener('click', onStartSprint);
  container.querySelector('#mom-copy-wa')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(formatWhatsAppScorecard(leads, settings)).then(
      () => showToast('WhatsApp Activity Scorecard copied'),
      () => showToast('Copy failed'),
    );
  });
}
