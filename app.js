const $ = id => document.getElementById(id);

let COMPONENT_MASSES = { ...DEFAULT_COMPONENT_MASSES };
let activeTab = 'schematic';
let showInlineMoments = false;
let nextId = 100;
let state = { mastType: 'TALL', mastHeight: 4800, signals: [] };
let schematicResizeObserver = null;
let schematicDrawQueued = false;
const PRESET_KEYS = ['WLG36', 'WLG7', 'WLG28', 'WLG2'];
const MASS_FIELD_LABELS = [
  ['FRONT_BRACKET', 'Front Bracket'],
  ['SIDE_BRACKET', 'Side Bracket'],
  ['ASPECT_3', '3-Aspect Head'],
  ['SEARCHLIGHT', 'Searchlight'],
  ['C_LIGHT', 'C-Light Unit'],
  ['ROUTE_INDICATOR', 'Route Indicator']
];

function init() {
  renderPresetStrip();
  renderMassInputs();
  populateMassInputs();
  applyPreset('WLG7');
  setupSchematicResizeHandling();
}

function setupSchematicResizeHandling() {
  const scheduleDraw = () => {
    if (schematicDrawQueued || activeTab !== 'schematic') return;
    schematicDrawQueued = true;
    requestAnimationFrame(() => {
      schematicDrawQueued = false;
      drawSchematic();
    });
  };

  window.addEventListener('resize', scheduleDraw);
  const schematicFrame = $('viewSchematic');
  if (schematicFrame && 'ResizeObserver' in window) {
    schematicResizeObserver = new ResizeObserver(scheduleDraw);
    schematicResizeObserver.observe(schematicFrame);
  }
}

function renderPresetStrip() {
  $('presetStrip').innerHTML = `<span class="preset-label">Presets:</span>${PRESET_KEYS.map(key => `<button onclick="applyPreset('${key}')" class="preset-button">${key}</button>`).join('')}`;
}

function renderMassInputs() {
  $('massInputs').innerHTML = MASS_FIELD_LABELS.map(([key, label]) => `
    <div class="field">
      <label class="field__label">${label}</label>
      <input type="number" id="mass_${key}" step="0.5" min="0" oninput="updateComponentMass('${key}', this.value)" class="field__control field__control--compact field__control--mono">
    </div>
  `).join('');
}

function populateMassInputs() {
  MASS_KEYS.forEach(key => {
    const input = $(`mass_${key}`);
    if (input) input.value = COMPONENT_MASSES[key];
  });
}

function updateComponentMass(key, value) {
  const parsed = parseFloat(value);
  if (!Number.isNaN(parsed) && parsed >= 0) {
    COMPONENT_MASSES[key] = parsed;
    updateCalculations();
  }
}

function resetComponentMasses() {
  COMPONENT_MASSES = { ...DEFAULT_COMPONENT_MASSES };
  populateMassInputs();
  updateCalculations();
}

function toggleInlineMoments() {
  showInlineMoments = !showInlineMoments;
  $('inlineMomentsContainer').classList.toggle('hidden', !showInlineMoments);
  $('inlineMomentsChevron').style.transform = `rotate(${showInlineMoments ? 180 : 0}deg)`;
}

function switchView(tab) {
  activeTab = tab;
  const isSchematic = tab === 'schematic';
  $('btnTabSchematic').className = isSchematic ? TAB_CLASSES.active : TAB_CLASSES.inactive;
  $('btnTabBreakdown').className = isSchematic ? TAB_CLASSES.inactive : TAB_CLASSES.active;
  $('viewSchematic').classList.toggle('hidden', !isSchematic);
  $('viewBreakdown').classList.toggle('hidden', isSchematic);
  if (isSchematic) drawSchematic();
}

function applyPreset(presetKey) {
  const preset = PRESETS[presetKey];
  if (!preset) return;
  state = { mastType: preset.mastType, mastHeight: preset.mastHeight, signals: preset.signals.map(signal => ({ ...signal })) };
  $('mastType').value = state.mastType;
  $('mastHeight').value = state.mastHeight;
  updateMastTypeBadges();
  renderSignalRows();
  updateCalculations();
}

function updateMastType() {
  state.mastType = $('mastType').value;
  updateMastTypeBadges();
  updateCalculations();
}

function updateMastTypeBadges() {
  $('fulcrumBadge').textContent = `Fulcrum: ${FULCRUM_HEIGHTS[state.mastType]} mm`;
}

function renderSignalRows() {
  const container = $('signalsContainer');
  if (!container) return;
  if (!state.signals.length) {
    container.innerHTML = '<div class="signal-empty">No signal heads added yet. Click "+ Add Head" above.</div>';
    return;
  }

  container.innerHTML = state.signals.map(sig => `
    <div class="signal-card">
      <div class="signal-card__header">
        <input type="text" value="${sig.headName || ''}" placeholder="Signal Name" oninput="updateSignalField(${sig.id}, 'headName', this.value)" class="signal-name">
        <button onclick="removeSignalRow(${sig.id})" title="Remove head" class="remove-button">
          <svg class="icon icon--sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
        </button>
      </div>
      <div class="signal-card__grid">
        <div class="field">
          <label class="field__label">Head Type</label>
          <select onchange="updateSignalField(${sig.id}, 'type', this.value)" class="select-control">${SIGNAL_TYPE_OPTIONS.map(({ value, label }) => `<option value="${value}" ${sig.type === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label class="field__label">Bracket Type</label>
          <select onchange="updateSignalField(${sig.id}, 'bracketType', this.value)" class="select-control">
            <option value="FRONT" ${sig.bracketType === 'FRONT' ? 'selected' : ''}>Front Bracket</option>
            <option value="SIDE" ${sig.bracketType === 'SIDE' ? 'selected' : ''}>Side Bracket</option>
          </select>
        </div>
        <div class="field">
          <label class="field__label">Bracket Height (mm)</label>
          <input type="number" value="${sig.bracketHeight}" step="10" min="0" max="6000" oninput="updateSignalField(${sig.id}, 'bracketHeight', this.value)" class="field__control field__control--compact field__control--mono">
        </div>
        <div class="field">
          <label class="field__label">Offset (mm)</label>
          <input type="number" value="${sig.offset}" step="10" oninput="updateSignalField(${sig.id}, 'offset', this.value)" class="field__control field__control--compact field__control--mono">
        </div>
      </div>
    </div>
  `).join('');
}

function addSignalRow() {
  const bracketHeight = state.mastType === 'TALL' ? 3970 : 2750;
  state.signals.push({ id: ++nextId, type: '3_ASPECT', headName: 'New Signal', bracketType: 'FRONT', bracketHeight, offset: SIGNAL_TYPES['3_ASPECT'].offset });
  renderSignalRows();
  updateCalculations();
}

function removeSignalRow(id) {
  state.signals = state.signals.filter(signal => signal.id !== id);
  renderSignalRows();
  updateCalculations();
}

function updateSignalField(id, field, value) {
  const signal = state.signals.find(item => item.id === id);
  if (!signal) return;
  if (field === 'type') {
    signal.type = value;
    signal.offset = SIGNAL_TYPES[value]?.offset ?? signal.offset;
    renderSignalRows();
  } else if (field === 'bracketHeight' || field === 'offset') {
    signal[field] = parseFloat(value) || 0;
  } else {
    signal[field] = value;
  }
  updateCalculations();
}

function getHeadMass(type) {
  const massKey = SIGNAL_TYPES[type]?.mass;
  return massKey ? COMPONENT_MASSES[massKey] : 0;
}

function calculateMoments() {
  state.mastHeight = parseFloat($('mastHeight').value) || 4800;
  const fulcrum = FULCRUM_HEIGHTS[state.mastType];
  let totalMomentKgMm = 0;
  const breakdown = [];

  state.signals.forEach(sig => {
    const bracketMass = sig.bracketType === 'SIDE' ? COMPONENT_MASSES.SIDE_BRACKET : COMPONENT_MASSES.FRONT_BRACKET;
    const bracketArm = sig.bracketHeight - fulcrum;
    const bracketMoment = bracketMass * bracketArm;
    breakdown.push({ name: `${sig.headName || 'Signal'} Bracket (${sig.bracketType})`, centerHeight: sig.bracketHeight, arm: bracketArm, mass: bracketMass, moment: bracketMoment });

    const headCenterHeight = sig.bracketHeight + sig.offset;
    const headArm = headCenterHeight - fulcrum;
    const headMass = getHeadMass(sig.type);
    const headMoment = headMass * headArm;
    breakdown.push({ name: `${sig.headName || 'Signal Head'} (${sig.type.replace('_', ' ')})`, centerHeight: headCenterHeight, arm: headArm, mass: headMass, moment: headMoment });
    totalMomentKgMm += bracketMoment + headMoment;
  });

  const exactTargetKg = totalMomentKgMm / 1000;
  let count18 = 0;
  let count9 = 0;
  if (exactTargetKg > 0) {
    count18 = Math.floor(exactTargetKg / 18);
    const remainder = exactTargetKg - count18 * 18;
    if (remainder > 9) count18 += 1;
    else if (remainder > 0) count9 = 1;
  }
  return { fulcrum, totalMomentKgMm, totalMomentKgM: exactTargetKg, exactTargetKg, breakdown, count18, count9, totalCwMass: count18 * 18 + count9 * 9 };
}

function updateCalculations() {
  const calc = calculateMoments();
  $('totalCwWeight').textContent = `${calc.totalCwMass} kg`;
  $('count18kg').textContent = calc.count18;
  $('count9kg').textContent = calc.count9;
  $('totalMomentDisplay').textContent = `${calc.totalMomentKgM.toFixed(2)} kg·m`;
  $('exactTargetDisplay').textContent = `${calc.exactTargetKg.toFixed(1)} kg`;

  $('inlineMomentsContainer').innerHTML = calc.breakdown.length
    ? calc.breakdown.map(item => {
        const pct = calc.totalMomentKgMm > 0 ? item.moment / calc.totalMomentKgMm * 100 : 0;
        return `<div class="moment-card"><div class="moment-card__title"><span class="moment-card__name">${item.name}</span><span class="moment-card__value">${(item.moment / 1000).toFixed(2)} kg·m</span></div><div class="moment-card__meta"><span>Arm: ${item.arm >= 0 ? '+' : ''}${item.arm} mm (${item.mass.toFixed(1)} kg)</span><span>${pct.toFixed(1)}% of total</span></div><div class="progress"><div class="progress__fill" style="width: ${Math.min(100, Math.max(0, pct))}%"></div></div></div>`;
      }).join('')
    : '<div class="signal-empty">No components attached.</div>';

  $('breakdownTableBody').innerHTML = calc.breakdown.map(item => {
    const pct = calc.totalMomentKgMm > 0 ? item.moment / calc.totalMomentKgMm * 100 : 0;
    return `<tr><td class="breakdown-table__item">${item.name}</td><td class="breakdown-table__arm ${item.arm < 0 ? 'breakdown-table__arm--negative' : 'breakdown-table__arm--positive'}">${item.arm >= 0 ? '+' : ''}${item.arm} mm</td><td class="breakdown-table__formula">${item.mass.toFixed(1)} kg × ${(item.arm / 1000).toFixed(2)} m</td><td class="breakdown-table__moment">${(item.moment / 1000).toFixed(2)} kg·m</td><td><div class="breakdown-cell-progress"><div class="progress"><div class="progress__fill" style="width: ${Math.min(100, Math.max(0, pct))}%"></div></div><span class="breakdown-cell-progress__label">${pct.toFixed(1)}%</span></div></td></tr>`;
  }).join('');

  if (activeTab === 'schematic') drawSchematic();
}

function drawSchematic() {
  const canvas = $('mastCanvas');
  if (!canvas || activeTab !== 'schematic') return;

  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const w = rect.width;
  const h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const fulcrum = FULCRUM_HEIGHTS[state.mastType];
  const maxH = Math.max(state.mastHeight, 5200);
  const marginY = 45;
  const scaleY = (h - marginY * 2) / maxH;
  const mastX = w * 0.42;
  const toScreenY = heightMm => h - marginY - heightMm * scaleY;

  const groundY = toScreenY(0);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(mastX - 55, groundY, 110, 12);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(mastX - 45, groundY + 12, 90, 8);
  ctx.fillStyle = '#94a3b8'; [[-35, -4], [-15, -4], [9, -4], [29, -4]].forEach(([x, y]) => ctx.fillRect(mastX + x, groundY + y, 6, 4));
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mastX - 70, groundY); ctx.lineTo(mastX + 70, groundY); ctx.stroke();

  const fulcrumY = toScreenY(fulcrum);
  const topY = toScreenY(state.mastHeight);
  const baseGradient = ctx.createLinearGradient(mastX - 10, 0, mastX + 10, 0);
  baseGradient.addColorStop(0, '#334155'); baseGradient.addColorStop(0.5, '#64748b'); baseGradient.addColorStop(1, '#1e293b');
  ctx.fillStyle = baseGradient; ctx.fillRect(mastX - 7, fulcrumY, 14, groundY - fulcrumY);

  const upperGradient = ctx.createLinearGradient(mastX - 8, 0, mastX + 8, 0);
  upperGradient.addColorStop(0, '#475569'); upperGradient.addColorStop(0.5, '#94a3b8'); upperGradient.addColorStop(1, '#334155');
  ctx.fillStyle = upperGradient; ctx.fillRect(mastX - 6, topY, 12, fulcrumY - topY);
  ctx.fillStyle = '#cbd5e1'; ctx.fillRect(mastX - 8, topY - 3, 16, 3);

  const cw = calculateMoments();
  const cradleWidth = 32;
  const cradleX = mastX - 42;
  const cradleTopY = fulcrumY + 10;
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mastX, fulcrumY + 5); ctx.lineTo(cradleX + cradleWidth / 2, fulcrumY + 15); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#475569'; ctx.strokeRect(cradleX - 2, cradleTopY, cradleWidth + 4, 110);

  let currentY = cradleTopY + 5;
  const plate18H = Math.max(5, Math.min(8, 70 / Math.max(1, cw.count18 + cw.count9)));
  const plate9H = Math.max(4, Math.min(6, 40 / Math.max(1, cw.count18 + cw.count9)));
  for (let i = 0; i < cw.count18; i++) {
    ctx.fillStyle = '#b45309'; ctx.fillRect(cradleX, currentY, cradleWidth, plate18H - 1);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(cradleX + 1, currentY + 1, cradleWidth - 2, 1);
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1; ctx.strokeRect(cradleX, currentY, cradleWidth, plate18H - 1);
    currentY += plate18H;
  }
  for (let i = 0; i < cw.count9; i++) {
    ctx.fillStyle = '#d97706'; ctx.fillRect(cradleX, currentY, cradleWidth, plate9H - 1);
    ctx.fillStyle = '#fde047'; ctx.fillRect(cradleX + 1, currentY + 1, cradleWidth - 2, 1);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1; ctx.strokeRect(cradleX, currentY, cradleWidth, plate9H - 1);
    currentY += plate9H;
  }
  ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.fillText(`${cw.totalCwMass} kg`, cradleX - 5, currentY + 14);
  ctx.font = '9px Inter, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText(`(${cw.count18}×18kg, ${cw.count9}×9kg)`, cradleX - 18, currentY + 26);

  ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(mastX, fulcrumY, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(mastX, fulcrumY, 4, 0, Math.PI * 2); ctx.fill();
  ctx.setLineDash([3, 3]); ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mastX - 90, fulcrumY); ctx.lineTo(mastX + 130, fulcrumY); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#38bdf8'; ctx.font = '600 10px Inter, sans-serif'; ctx.fillText(`FULCRUM (${fulcrum}mm)`, mastX + 135, fulcrumY + 3);

  state.signals.forEach(sig => {
    const bY = toScreenY(sig.bracketHeight);
    const hY = toScreenY(sig.bracketHeight + sig.offset);
    const isSide = sig.bracketType === 'SIDE';
    const bracketArmX = isSide ? mastX + 32 : mastX + 22;
    ctx.fillStyle = '#64748b'; ctx.fillRect(mastX - 8, bY - 3, 16, 6);
    ctx.strokeStyle = isSide ? '#f59e0b' : '#cbd5e1'; ctx.lineWidth = isSide ? 3.5 : 2.5; ctx.beginPath(); ctx.moveTo(mastX, bY); ctx.lineTo(bracketArmX, bY); ctx.stroke();

    if (sig.offset !== 0) {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bracketArmX, bY); ctx.lineTo(bracketArmX, hY); ctx.stroke();
    }

    const headX = bracketArmX;
    if (sig.type === '3_ASPECT') {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(headX, hY - 16, 16, 32);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.strokeRect(headX, hY - 16, 16, 32);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(headX + 16, hY - 14, 4, 6); ctx.fillRect(headX + 16, hY - 3, 4, 6); ctx.fillRect(headX + 16, hY + 8, 4, 6);
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(headX + 8, hY - 11, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eab308'; ctx.beginPath(); ctx.arc(headX + 8, hY, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(headX + 8, hY + 11, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (sig.type === 'SEARCHLIGHT') {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(headX, hY - 12, 18, 24);
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1; ctx.strokeRect(headX, hY - 12, 18, 24);
      const lensGlow = ctx.createRadialGradient(headX + 9, hY, 1, headX + 9, hY, 6);
      lensGlow.addColorStop(0, '#38bdf8'); lensGlow.addColorStop(1, '#0284c7');
      ctx.fillStyle = lensGlow; ctx.beginPath(); ctx.arc(headX + 9, hY, 6, 0, Math.PI * 2); ctx.fill();
    } else if (sig.type === 'C_LIGHT') {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(headX, hY - 10, 14, 20);
      ctx.strokeStyle = '#475569'; ctx.strokeRect(headX, hY - 10, 14, 20);
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(headX + 7, hY - 4, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(headX + 7, hY + 4, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (sig.type === 'ROUTE_INDICATOR') {
      ctx.fillStyle = '#1e1b4b'; ctx.fillRect(headX - 4, hY - 16, 26, 32);
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.5; ctx.strokeRect(headX - 4, hY - 16, 26, 32);
      ctx.fillStyle = '#f472b6';
      for (let row = -10; row <= 10; row += 10) for (let col = 0; col <= 16; col += 8) { ctx.beginPath(); ctx.arc(headX + col, hY + row, 1.5, 0, Math.PI * 2); ctx.fill(); }
    } else if (sig.type === 'BANNER_INDICATOR') {
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(headX + 10, hY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#64748b'; ctx.stroke();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(headX + 3, hY + 6); ctx.lineTo(headX + 17, hY - 6); ctx.stroke();
    }

    const armMm = sig.bracketHeight + sig.offset - fulcrum;
    ctx.fillStyle = '#e2e8f0'; ctx.font = '600 11px Inter, sans-serif'; ctx.fillText(sig.headName, headX + 26, hY - 2);
    ctx.fillStyle = armMm >= 0 ? '#38bdf8' : '#f59e0b'; ctx.font = '500 10px JetBrains Mono, monospace'; ctx.fillText(`Arm: ${armMm >= 0 ? '+' : ''}${armMm}mm (${sig.bracketHeight + sig.offset}mm)`, headX + 26, hY + 11);
  });
}

function copySummaryToClipboard() {
  const calc = calculateMoments();
  const text = [
    'SIGNAL MAST COUNTERWEIGHT SUMMARY',
    '===================================',
    `Mast Type: ${state.mastType} Mast (${state.mastHeight}mm)`,
    `Fulcrum Height: ${calc.fulcrum}mm`,
    `Total Counterweight Mass: ${calc.totalCwMass} kg`,
    `18kg Plates: ${calc.count18}`,
    `9kg Plates: ${calc.count9}`,
    `Net Overturning Moment: ${calc.totalMomentKgM.toFixed(2)} kg·m`,
    '',
    'MOUNTED EQUIPMENT BREAKDOWN:',
    ...calc.breakdown.map(item => `- ${item.name}: ${item.centerHeight}mm (Arm: ${item.arm}mm) -> Mass: ${item.mass.toFixed(1)}kg, Moment: ${(item.moment / 1000).toFixed(2)}kg·m`)
  ].join('\n');

  const textarea = document.createElement('textarea');
  textarea.className = 'copy-scratch';
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();

  try {
    document.execCommand('copy');
    $('toastMessage').style.opacity = '1';
    setTimeout(() => { $('toastMessage').style.opacity = '0'; }, 2500);
  } catch (err) {
    console.error('Copy failed', err);
  } finally {
    document.body.removeChild(textarea);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
