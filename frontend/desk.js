const SNAPSHOT_KEY = 'hydrology-desk:perf-snapshots';
const STORAGE_KEY = 'hydrology-desk:entries';
const MAX_SNAPSHOTS = 20;

function now() { return performance.now(); }

function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>&"']/g, '');
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}

function getStorageBytes() {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) bytes += (key.length + String(localStorage.getItem(key) || '').length) * 2;
  }
  return bytes;
}

function measureModuleReads() {
  const store = readStorage();
  const results = [];
  for (const [moduleKey, rows] of Object.entries(store)) {
    const t0 = now();
    const cnt = Array.isArray(rows) ? rows.length : 0;
    const asStr = JSON.stringify(rows);
    const t1 = now();
    results.push({
      module: moduleKey,
      elapsed: Math.round((t1 - t0) * 100) / 100,
      count: cnt,
      size: new Blob([asStr]).size,
    });
  }
  results.sort((a, b) => b.elapsed - a.elapsed);
  return results;
}

let ttiValue = 0;
function estimateTTI() {
  if (ttiValue === 0) {
    const t = performance.timing || {};
    const domComplete = t.domComplete || 0;
    const navStart = t.navigationStart || performance.timeOrigin || 0;
    ttiValue = domComplete > navStart ? Math.round(domComplete - navStart) : Math.round(now());
  }
  return ttiValue;
}

let clsValue = 0;
function observeCLS() {
  try {
    let sessionValue = 0;
    const po = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          sessionValue += entry.value;
        }
      }
      clsValue = Math.round(sessionValue * 10000) / 10000;
    });
    po.observe({ type: 'layout-shift', buffered: true });
    return po;
  } catch (e) {
    clsValue = -1;
    return null;
  }
}

function detectBottlenecks(moduleResults) {
  const bottlenecks = [];
  const totalSize = getStorageBytes();
  if (totalSize > 1024 * 1024) {
    bottlenecks.push({ level: 'danger', msg: `存储总量超过 1MB (当前 ${(totalSize/1024).toFixed(1)} KB)` });
  } else if (totalSize > 512 * 1024) {
    bottlenecks.push({ level: 'warn', msg: `存储总量超过 512KB (当前 ${(totalSize/1024).toFixed(1)} KB)` });
  }
  for (const m of moduleResults) {
    if (m.elapsed > 5) {
      bottlenecks.push({ level: 'danger', msg: `模块 ${sanitize(m.module)} 读取耗时 ${m.elapsed}ms，超过 5ms 阈值` });
    } else if (m.elapsed > 2) {
      bottlenecks.push({ level: 'warn', msg: `模块 ${sanitize(m.module)} 读取耗时 ${m.elapsed}ms，超过 2ms 阈值` });
    }
    if (m.size > 50 * 1024) {
      bottlenecks.push({ level: 'warn', msg: `模块 ${sanitize(m.module)} 存储 ${(m.size/1024).toFixed(1)}KB，过大建议优化` });
    }
  }
  return bottlenecks;
}

function loadSnapshots() {
  try {
    return JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '[]');
  } catch { return []; }
}

function saveSnapshot(moduleData, bottlenecks) {
  const snapshots = loadSnapshots();
  snapshots.push({
    ts: new Date().toISOString(),
    tti: ttiValue,
    cls: clsValue,
    storageSize: getStorageBytes(),
    moduleCount: moduleData.length,
    bottleneckCount: bottlenecks.length,
    topModule: moduleData[0]?.module || 'none',
    topElapsed: moduleData[0]?.elapsed || 0,
  });
  if (snapshots.length > MAX_SNAPSHOTS) snapshots.shift();
  localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
  return snapshots;
}

function renderStats(tti, cls, storageBytes, bottleneckCount) {
  document.getElementById('tti').textContent = `${tti} ms`;
  document.getElementById('tti').className = tti > 3000 ? 'metric warn' : 'metric green';
  document.getElementById('cls').textContent = cls < 0 ? 'N/A' : cls.toFixed(4);
  document.getElementById('cls').className = cls > 0.25 ? 'metric warn' : 'metric green';
  const sizeKb = Math.round(storageBytes / 1024);
  document.getElementById('storage-size').textContent = `${sizeKb} KB`;
  document.getElementById('storage-size').className = sizeKb > 500 ? 'metric warn' : 'metric green';
  document.getElementById('bottleneck-count').textContent = bottleneckCount;
  document.getElementById('bottleneck-count').className = bottleneckCount > 0 ? 'metric danger' : 'metric green';
}

function renderModuleTable(moduleResults) {
  const maxElapsed = moduleResults[0]?.elapsed || 1;
  const tbody = document.getElementById('module-table');
  tbody.innerHTML = moduleResults.map(m => {
    const pct = Math.min(100, Math.round((m.elapsed / maxElapsed) * 100));
    const barClass = m.elapsed > 5 ? 'bar danger' : m.elapsed > 2 ? 'bar warn' : 'bar';
    return `<tr>
      <td>${sanitize(m.module)}</td>
      <td>${m.elapsed}</td>
      <td>${m.count}</td>
      <td>${(m.size/1024).toFixed(1)} KB</td>
      <td>
        <div class="bar-wrap"><div class="${barClass}" style="width:${pct}%"></div></div>
        <span style="font-size:0.7em;color:var(--muted)">${pct}%</span>
      </td>
    </tr>`;
  }).join('');
}

function renderBottlenecks(bottlenecks) {
  const panel = document.getElementById('bottleneck-panel');
  if (bottlenecks.length === 0) {
    panel.innerHTML = '<p style="color:var(--green);">所有模块运行正常，未检测到瓶颈</p>';
    return;
  }
  panel.innerHTML = bottlenecks.map(b => {
    const cls = b.level === 'danger' ? 'danger' : 'warn';
    return `<div style="margin-bottom:6px;">
      <span class="bottleneck-tag ${cls}">${b.level === 'danger' ? '严重' : '警告'}</span>
      <span style="margin-left:6px;">${sanitize(b.msg)}</span>
    </div>`;
  }).join('');
}

function renderSnapshots(snapshots) {
  const list = document.getElementById('snapshot-list');
  if (!snapshots.length) {
    list.innerHTML = '<p style="color:var(--muted);">暂无历史快照</p>';
    return;
  }
  list.innerHTML = snapshots.slice().reverse().map((s, i) => {
    const date = new Date(s.ts);
    const timeStr = `${date.getMonth()+1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2,'0')}`;
    const cls = s.bottleneckCount > 0 ? 'bottleneck-tag warn' : 'bottleneck-tag';
    return `<div class="snapshot-item" data-idx="${i}" title="${s.ts}">
      <div>${timeStr}</div>
      <div style="font-size:0.7em;color:var(--muted)">
        TTI:${s.tti}ms | 模块:${s.moduleCount} |
        <span class="${cls}">瓶颈:${s.bottleneckCount}</span>
      </div>
    </div>`;
  }).join('');
}

async function refresh() {
  const t0 = now();
  const tti = estimateTTI();
  const storageBytes = getStorageBytes();
  const moduleResults = measureModuleReads();
  const bottlenecks = detectBottlenecks(moduleResults);
  const t1 = now();

  renderStats(tti, clsValue, storageBytes, bottlenecks.length);
  renderModuleTable(moduleResults);
  renderBottlenecks(bottlenecks);
  renderSnapshots(loadSnapshots());

  console.log(`[desk] 刷新完成，耗时 ${Math.round(t1 - t0)}ms`);
}

document.addEventListener('DOMContentLoaded', () => {
  observeCLS();
  refresh();

  document.getElementById('refresh-btn').addEventListener('click', refresh);

  document.getElementById('snapshot-btn').addEventListener('click', () => {
    const moduleResults = measureModuleReads();
    const bottlenecks = detectBottlenecks(moduleResults);
    const snapshots = saveSnapshot(moduleResults, bottlenecks);
    renderSnapshots(snapshots);
  });
});