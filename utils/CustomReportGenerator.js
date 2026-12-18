const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDurationMs(ms) {
    const safeMs = Math.max(0, Number(ms) || 0);
    if (safeMs < 1000) return `${Math.round(safeMs)}ms`;
    const totalSec = safeMs / 1000;
    if (totalSec < 60) return `${totalSec.toFixed(2)}s`;
    const mins = Math.floor(totalSec / 60);
    const remSec = (totalSec % 60).toFixed(1);
    return `${mins}m ${remSec}s`;
}

function nanoToMs(nanos) {
    const value = Number(nanos || 0);
    return Number.isFinite(value) && value > 0 ? value / 1e6 : 0;
}

function stripAnsi(value) {
    return String(value ?? '').replace(/\x1B\[[0-9;]*m/g, '');
}

function splitErrorAndStack(rawMessage) {
    const text = stripAnsi(rawMessage).trim();
    if (!text) {
        return { errorMessage: '', stackTrace: '' };
    }
    const lines = text.split(/\r?\n/);
    const stackIdx = lines.findIndex((line) => /^\s+at\s+/.test(line));
    if (stackIdx > 0) {
        return {
            errorMessage: lines.slice(0, stackIdx).join('\n').trim(),
            stackTrace: text,
        };
    }
    return {
        errorMessage: lines[0].trim(),
        stackTrace: text,
    };
}

function normalizeStepStatus(rawStatus) {
    const upper = String(rawStatus || 'UNKNOWN').toUpperCase();
    if (upper === 'PASSED') return 'PASSED';
    if (upper === 'FAILED') return 'FAILED';
    return 'SKIPPED';
}

function extractEvidenceFromSteps(steps) {
    let screenshotPath = '';
    let screenshotBase64 = '';
    let videoPath = '';
    let browser = '';

    for (const step of steps || []) {
        for (const emb of step.embeddings || []) {
            const mime = String(emb.mime_type || '').toLowerCase();
            if (mime === 'image/png' && emb.data && !screenshotBase64) {
                screenshotBase64 = emb.data;
            } else if (mime === 'text/plain' && emb.data) {
                let decoded = '';
                try {
                    decoded = Buffer.from(emb.data, 'base64').toString('utf-8');
                } catch {
                    decoded = String(emb.data);
                }

                const shotMatch = /Screenshot:\s*([^\s|]+)/i.exec(decoded);
                if (shotMatch && !screenshotPath) {
                    screenshotPath = shotMatch[1].trim();
                }
                const videoMatch = /Video:\s*([^\s|]+)/i.exec(decoded);
                if (videoMatch && !videoPath) {
                    videoPath = videoMatch[1].trim();
                }
                const browserMatch = /Browser:\s*([^\s|]+)/i.exec(decoded);
                if (browserMatch && !browser) {
                    browser = browserMatch[1].trim().toLowerCase();
                }
            }
        }
    }

    return { screenshotPath, screenshotBase64, videoPath, browser };
}

/**
 * Parse a list of `{ browser, jsonPath }` entries produced by Cucumber's JSON formatter
 * into normalized execution metrics, features, scenarios, steps, and failure details.
 *
 * @param {Array<{ browser?: string, jsonPath: string }>} jsonEntries
 */
function parseCucumberJsonReports(jsonEntries) {
    const allScenarios = [];
    const browserStatsMap = new Map();
    const featureStatsMap = new Map();

    for (const entry of jsonEntries || []) {
        const absJson = path.isAbsolute(entry.jsonPath)
            ? entry.jsonPath
            : path.resolve(process.cwd(), entry.jsonPath);

        if (!fs.existsSync(absJson)) continue;

        const rawText = fs.readFileSync(absJson, 'utf-8').replace(/^\uFEFF/, '').trim();
        if (!rawText) continue;

        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed)) continue;

        const defaultBrowser = String(entry.browser || 'default').toLowerCase();

        for (const feature of parsed) {
            const featureName = feature.name || 'Unnamed Feature';
            const featureUri = String(feature.uri || '').replace(/\\/g, '/');
            const featureKey = `${featureName}::${featureUri}`;

            if (!featureStatsMap.has(featureKey)) {
                featureStatsMap.set(featureKey, {
                    name: featureName,
                    uri: featureUri,
                    total: 0,
                    passed: 0,
                    failed: 0,
                    skipped: 0,
                    durationMs: 0,
                });
            }
            const fStat = featureStatsMap.get(featureKey);

            for (const element of feature.elements || []) {
                if (element.type && element.type !== 'scenario') continue;

                const rawSteps = element.steps || [];
                const evidence = extractEvidenceFromSteps(rawSteps);
                const scenarioBrowser = evidence.browser || defaultBrowser;

                if (!browserStatsMap.has(scenarioBrowser)) {
                    browserStatsMap.set(scenarioBrowser, {
                        browser: scenarioBrowser,
                        features: new Set(),
                        total: 0,
                        passed: 0,
                        failed: 0,
                        skipped: 0,
                        durationMs: 0,
                    });
                }
                const bStat = browserStatsMap.get(scenarioBrowser);
                bStat.features.add(featureKey);

                let scenarioStatus = 'PASSED';
                let scenarioDurationMs = 0;
                let failedStep = '';
                let errorMessage = '';
                let stackTrace = '';
                const steps = [];

                for (const st of rawSteps) {
                    const stepResult = st.result || {};
                    const rawStatus = String(stepResult.status || 'unknown').toUpperCase();
                    const stepStatus = normalizeStepStatus(rawStatus);
                    const stepDurationMs = nanoToMs(stepResult.duration);
                    scenarioDurationMs += stepDurationMs;

                    const isHook = Boolean(st.hidden);
                    const stepKeyword = String(st.keyword || '').trim();
                    const stepLabel = isHook
                        ? `${stepKeyword || 'Hook'} hook`
                        : (st.name || 'Step');

                    let stepError = '';
                    let stepStack = '';
                    if (rawStatus === 'FAILED') {
                        const split = splitErrorAndStack(stepResult.error_message || 'Step failed');
                        stepError = split.errorMessage;
                        stepStack = split.stackTrace;
                        if (scenarioStatus !== 'FAILED') {
                            scenarioStatus = 'FAILED';
                            failedStep = isHook
                                ? `${stepKeyword || 'Hook'} execution`
                                : `${stepKeyword} ${st.name || ''}`.trim();
                            errorMessage = stepError;
                            stackTrace = stepStack;
                        }
                    } else if (stepStatus === 'SKIPPED' && !isHook && scenarioStatus === 'PASSED') {
                        scenarioStatus = 'SKIPPED';
                    }

                    // Show all Gherkin steps, plus any failed hook step so hook failures remain visible
                    if (!isHook || rawStatus === 'FAILED') {
                        steps.push({
                            keyword: stepKeyword,
                            name: stepLabel,
                            status: rawStatus,
                            normalizedStatus: stepStatus,
                            durationMs: stepDurationMs,
                            errorMessage: stepError,
                            stackTrace: stepStack,
                            location: st.match?.location || '',
                        });
                    }
                }

                let screenshotBase64 = evidence.screenshotBase64;
                if (!screenshotBase64 && scenarioStatus === 'FAILED' && evidence.screenshotPath) {
                    const absShot = path.isAbsolute(evidence.screenshotPath)
                        ? evidence.screenshotPath
                        : path.resolve(process.cwd(), evidence.screenshotPath);
                    if (fs.existsSync(absShot)) {
                        screenshotBase64 = fs.readFileSync(absShot).toString('base64');
                    }
                }

                const tags = (element.tags || []).map((t) => t.name).filter(Boolean);

                const scenarioRecord = {
                    featureName,
                    featureUri,
                    featureKey,
                    name: element.name || 'Unnamed Scenario',
                    tags,
                    browser: scenarioBrowser,
                    status: scenarioStatus,
                    durationMs: scenarioDurationMs,
                    steps,
                    failedStep,
                    errorMessage,
                    stackTrace,
                    screenshotPath: evidence.screenshotPath,
                    screenshotBase64,
                    videoPath: evidence.videoPath,
                };

                allScenarios.push(scenarioRecord);

                fStat.total += 1;
                fStat.durationMs += scenarioDurationMs;
                if (scenarioStatus === 'PASSED') fStat.passed += 1;
                else if (scenarioStatus === 'FAILED') fStat.failed += 1;
                else fStat.skipped += 1;

                bStat.total += 1;
                bStat.durationMs += scenarioDurationMs;
                if (scenarioStatus === 'PASSED') bStat.passed += 1;
                else if (scenarioStatus === 'FAILED') bStat.failed += 1;
                else bStat.skipped += 1;
            }
        }
    }

    const total = allScenarios.length;
    const passed = allScenarios.filter((s) => s.status === 'PASSED').length;
    const failed = allScenarios.filter((s) => s.status === 'FAILED').length;
    const skipped = allScenarios.filter((s) => s.status === 'SKIPPED').length;
    const passPct = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';
    const failPct = total > 0 ? ((failed / total) * 100).toFixed(1) : '0.0';
    const skipPct = total > 0 ? ((skipped / total) * 100).toFixed(1) : '0.0';

    const features = Array.from(featureStatsMap.values());
    const browsers = Array.from(browserStatsMap.values()).map((b) => ({
        ...b,
        featureCount: b.features.size,
    }));

    return {
        scenarios: allScenarios,
        failedScenarios: allScenarios.filter((s) => s.status === 'FAILED'),
        features,
        browsers,
        counts: {
            totalFeatures: features.length,
            totalScenarios: total,
            passed,
            failed,
            skipped,
            passPct,
            failPct,
            skipPct,
        },
    };
}

function toHrefFromReports(targetPath) {
    if (!targetPath) return '';
    const absTarget = path.isAbsolute(targetPath)
        ? targetPath
        : path.resolve(process.cwd(), targetPath);
    const reportsDir = path.resolve(process.cwd(), 'reports');
    return path.relative(reportsDir, absTarget).replace(/\\/g, '/');
}

function buildCustomExtentHtml(reportData, meta) {
    const { scenarios, failedScenarios, features, browsers, counts } = reportData;
    const totalDurationMs = meta.totalDurationMs !== undefined
        ? meta.totalDurationMs
        : scenarios.reduce((acc, s) => acc + s.durationMs, 0);

    const r = 54;
    const c = 2 * Math.PI * r;
    const passLen = counts.totalScenarios > 0 ? (counts.passed / counts.totalScenarios) * c : 0;
    const failLen = counts.totalScenarios > 0 ? (counts.failed / counts.totalScenarios) * c : 0;
    const skipLen = counts.totalScenarios > 0 ? (counts.skipped / counts.totalScenarios) * c : 0;

    const featureSummaryRows = features.length
        ? features
            .map((f) => {
                const pct = f.total > 0 ? ((f.passed / f.total) * 100).toFixed(1) : '0.0';
                return `
                <tr>
                  <td><strong>${escapeHtml(f.name)}</strong><div class="sub-path">${escapeHtml(f.uri)}</div></td>
                  <td>${f.total}</td>
                  <td class="c-green">${f.passed}</td>
                  <td class="c-red">${f.failed}</td>
                  <td class="c-amber">${f.skipped}</td>
                  <td>${pct}%</td>
                  <td>${escapeHtml(formatDurationMs(f.durationMs))}</td>
                </tr>`;
            })
            .join('\n')
        : '<tr><td colspan="7" class="muted">No features executed.</td></tr>';

    const browserSummarySection = browsers.length > 0
        ? `
    <section class="panel">
      <h2>Browser-wise Execution Summary</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Browser</th>
              <th>Features</th>
              <th>Scenarios</th>
              <th>Passed</th>
              <th>Failed</th>
              <th>Skipped</th>
              <th>Pass %</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            ${browsers
                .map((b) => {
                    const pct = b.total > 0 ? ((b.passed / b.total) * 100).toFixed(1) : '0.0';
                    return `
                <tr>
                  <td><span class="browser-pill">${escapeHtml(b.browser.toUpperCase())}</span></td>
                  <td>${b.featureCount}</td>
                  <td>${b.total}</td>
                  <td class="c-green">${b.passed}</td>
                  <td class="c-red">${b.failed}</td>
                  <td class="c-amber">${b.skipped}</td>
                  <td>${pct}%</td>
                  <td>${escapeHtml(formatDurationMs(b.durationMs))}</td>
                </tr>`;
                })
                .join('\n')}
          </tbody>
        </table>
      </div>
    </section>`
        : '';

    // Group detailed scenarios by Feature (and Browser if multiple browsers)
    const scenariosByFeature = new Map();
    for (const sc of scenarios) {
        const key = sc.featureKey;
        if (!scenariosByFeature.has(key)) {
            scenariosByFeature.set(key, {
                featureName: sc.featureName,
                featureUri: sc.featureUri,
                items: [],
            });
        }
        scenariosByFeature.get(key).items.push(sc);
    }

    const detailedFeaturesHtml = Array.from(scenariosByFeature.values())
        .map((group) => {
            const passedCount = group.items.filter((i) => i.status === 'PASSED').length;
            const failedCount = group.items.filter((i) => i.status === 'FAILED').length;
            const skippedCount = group.items.filter((i) => i.status === 'SKIPPED').length;
            const featureBadgeClass = failedCount > 0 ? 'failed' : (passedCount > 0 ? 'passed' : 'skipped');

            const scenarioDetailsHtml = group.items
                .map((sc) => {
                    const scClass = sc.status.toLowerCase();
                    const tagsHtml = sc.tags.length
                        ? sc.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join(' ')
                        : '';
                    const stepsRows = sc.steps
                        .map((st, sIdx) => {
                            const stClass = st.normalizedStatus.toLowerCase();
                            const errBlock = st.errorMessage
                                ? `<div class="step-err">${escapeHtml(st.errorMessage)}</div>`
                                : '';
                            return `
                            <tr>
                              <td>${sIdx + 1}</td>
                              <td>
                                <span class="kw">${escapeHtml(st.keyword)}</span> ${escapeHtml(st.name)}
                                ${errBlock}
                              </td>
                              <td><span class="status-badge ${stClass}">${escapeHtml(st.status)}</span></td>
                              <td>${escapeHtml(formatDurationMs(st.durationMs))}</td>
                            </tr>`;
                        })
                        .join('\n');

                    return `
                    <details class="scenario-card" ${sc.status === 'FAILED' ? 'open' : ''}>
                      <summary class="scenario-summary">
                        <div class="scenario-title-wrap">
                          <span class="status-badge ${scClass}">${escapeHtml(sc.status)}</span>
                          <span class="browser-pill">${escapeHtml(sc.browser.toUpperCase())}</span>
                          <span class="sc-title">${escapeHtml(sc.name)}</span>
                        </div>
                        <div class="scenario-meta">
                          ${tagsHtml}
                          <span class="dur-pill">${escapeHtml(formatDurationMs(sc.durationMs))}</span>
                        </div>
                      </summary>
                      <div class="scenario-body">
                        <div class="table-wrap">
                          <table class="steps-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Step</th>
                                <th>Status</th>
                                <th>Duration</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${stepsRows || '<tr><td colspan="4" class="muted">No steps recorded.</td></tr>'}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </details>`;
                })
                .join('\n');

            return `
            <details class="feature-card" open>
              <summary class="feature-summary">
                <div>
                  <span class="status-badge ${featureBadgeClass}">${failedCount > 0 ? 'FAILED' : 'PASSED'}</span>
                  <strong class="feat-name">${escapeHtml(group.featureName)}</strong>
                  <span class="sub-path">(${escapeHtml(group.featureUri)})</span>
                </div>
                <div class="feat-counts">
                  <span class="c-green">Passed: ${passedCount}</span>
                  <span class="c-red">Failed: ${failedCount}</span>
                  <span class="c-amber">Skipped: ${skippedCount}</span>
                </div>
              </summary>
              <div class="feature-body">
                ${scenarioDetailsHtml}
              </div>
            </details>`;
        })
        .join('\n');

    const failedDetailsHtml = failedScenarios.length > 0
        ? failedScenarios
            .map((sc, idx) => {
                const shotHref = toHrefFromReports(sc.screenshotPath);
                const videoHref = toHrefFromReports(sc.videoPath);
                const shotSection = sc.screenshotBase64
                    ? `<div class="shot-wrap"><img src="data:image/png;base64,${sc.screenshotBase64}" alt="Failure Screenshot ${idx + 1}" /></div>`
                    : '';
                return `
                <article class="fail-card">
                  <div class="fail-head">
                    <span class="status-badge failed">FAILED #${idx + 1}</span>
                    <span class="browser-pill">${escapeHtml(sc.browser.toUpperCase())}</span>
                    <h3>${escapeHtml(sc.name)}</h3>
                  </div>
                  <div class="fail-grid">
                    <div><strong>Feature:</strong> ${escapeHtml(sc.featureName)} <span class="muted">(${escapeHtml(sc.featureUri)})</span></div>
                    <div><strong>Failed Step:</strong> <code>${escapeHtml(sc.failedStep || 'Unknown step')}</code></div>
                    <div><strong>Screenshot:</strong> ${sc.screenshotPath ? `<a class="link" href="${escapeHtml(shotHref)}">${escapeHtml(sc.screenshotPath)}</a>` : '<span class="muted">Not captured</span>'}</div>
                    <div><strong>Video:</strong> ${sc.videoPath ? `<a class="link" href="${escapeHtml(videoHref)}">${escapeHtml(sc.videoPath)}</a>` : '<span class="muted">Not recorded</span>'}</div>
                  </div>
                  <div class="err-box">
                    <div class="box-label">Failure Error</div>
                    <pre>${escapeHtml(sc.errorMessage || 'Unknown error')}</pre>
                  </div>
                  ${sc.stackTrace ? `
                  <details class="stack-box">
                    <summary>Stack Trace</summary>
                    <pre>${escapeHtml(sc.stackTrace)}</pre>
                  </details>` : ''}
                  ${shotSection}
                </article>`;
            })
            .join('\n')
        : `<div class="all-pass-box">No failed test cases were recorded in this execution.</div>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(meta.projectName)} — Custom Execution Report</title>
<style>
  :root { --bg:#0b1120; --surface:#111827; --card:#1e293b; --text:#f8fafc; --muted:#94a3b8; --border:#334155; --accent:#ec5b24; --green:#22c55e; --red:#ef4444; --amber:#f59e0b; --blue:#60a5fa; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:'Segoe UI', Roboto, Arial, sans-serif; background:var(--bg); color:var(--text); padding:24px; line-height:1.45; }
  .container { max-width:1280px; margin:0 auto; }
  .header { background:linear-gradient(135deg,#1e293b 0%,#0f172a 100%); border:1px solid var(--border); border-top:4px solid var(--accent); border-radius:14px; padding:22px 26px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:16px; align-items:center; margin-bottom:20px; }
  .logo { font-size:24px; font-weight:800; letter-spacing:-.3px; }
  .logo span { color:var(--accent); }
  .header-sub { color:var(--muted); font-size:13px; margin-top:4px; }
  .meta-pills { display:flex; flex-wrap:wrap; gap:10px; }
  .meta-pill { background:var(--surface); border:1px solid var(--border); border-radius:999px; padding:6px 14px; font-size:12.5px; }
  .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(145px,1fr)); gap:12px; margin-bottom:20px; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:15px 16px; }
  .card-label { font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:.5px; }
  .card-val { font-size:26px; font-weight:700; margin-top:6px; }
  .c-green { color:var(--green); } .c-red { color:var(--red); } .c-amber { color:var(--amber); } .c-accent { color:var(--accent); }
  .panel { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:20px; margin-bottom:20px; }
  .panel h2 { margin:0 0 14px; font-size:16px; border-bottom:1px solid var(--border); padding-bottom:10px; }
  .chart-grid { display:flex; flex-wrap:wrap; align-items:center; gap:28px; }
  .donut-wrap { position:relative; width:150px; height:150px; flex:0 0 150px; }
  .donut-center { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; }
  .donut-center strong { font-size:22px; }
  .donut-center span { font-size:11px; color:var(--muted); }
  .bars { flex:1; min-width:250px; display:flex; flex-direction:column; gap:12px; }
  .bar-row { font-size:13px; }
  .bar-label { display:flex; justify-content:space-between; margin-bottom:4px; }
  .bar-track { height:10px; background:#0f172a; border-radius:999px; overflow:hidden; }
  .bar-fill { height:100%; border-radius:999px; }
  .table-wrap { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:10px; border-bottom:1px solid var(--border); vertical-align:top; }
  th { color:var(--muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.4px; }
  .sub-path { font-size:11.5px; color:var(--muted); margin-top:2px; }
  .tag { display:inline-block; background:#0f172a; border:1px solid var(--border); color:#cbd5e1; font-size:11px; padding:2px 8px; border-radius:999px; }
  .browser-pill { display:inline-block; background:rgba(96,165,250,.15); color:#93c5fd; border:1px solid rgba(96,165,250,.35); font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; }
  .dur-pill { display:inline-block; background:#0f172a; border:1px solid var(--border); color:var(--muted); font-size:11px; padding:2px 8px; border-radius:999px; }
  .status-badge { display:inline-block; font-size:11px; font-weight:700; padding:3px 9px; border-radius:999px; text-transform:uppercase; }
  .status-badge.passed { background:rgba(34,197,94,.16); color:#86efac; }
  .status-badge.failed { background:rgba(239,68,68,.18); color:#fca5a5; }
  .status-badge.skipped { background:rgba(245,158,11,.18); color:#fcd34d; }
  .feature-card { background:#0f172a; border:1px solid var(--border); border-radius:10px; margin-bottom:14px; overflow:hidden; }
  .feature-summary { list-style:none; cursor:pointer; padding:14px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:rgba(30,41,59,.6); }
  .feat-name { margin:0 6px; font-size:15px; }
  .feat-counts { display:flex; gap:14px; font-size:12.5px; font-weight:600; }
  .feature-body { padding:12px 14px; display:flex; flex-direction:column; gap:10px; }
  .scenario-card { background:var(--card); border:1px solid var(--border); border-radius:8px; overflow:hidden; }
  .scenario-summary { list-style:none; cursor:pointer; padding:11px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; }
  .scenario-title-wrap { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
  .sc-title { font-weight:600; font-size:13.5px; }
  .scenario-meta { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
  .scenario-body { padding:0 14px 12px; }
  .steps-table th, .steps-table td { padding:8px; font-size:12.5px; }
  .kw { color:#93c5fd; font-weight:600; }
  .step-err { margin-top:6px; font-size:12px; color:#fca5a5; background:rgba(239,68,68,.12); padding:6px 8px; border-radius:6px; white-space:pre-wrap; word-break:break-word; }
  .fail-card { background:#0f172a; border:1px solid var(--border); border-left:5px solid var(--red); border-radius:10px; padding:16px; margin-bottom:14px; }
  .fail-head { display:flex; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px; }
  .fail-head h3 { margin:0; font-size:15.5px; }
  .fail-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:8px 16px; font-size:12.5px; color:#cbd5e1; margin-bottom:10px; }
  code { background:var(--card); padding:2px 6px; border-radius:4px; color:#e2e8f0; word-break:break-all; }
  .err-box, .stack-box { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:10px 12px; margin-top:8px; }
  .box-label, .stack-box summary { font-size:11.5px; font-weight:700; text-transform:uppercase; color:#fca5a5; cursor:pointer; margin-bottom:6px; }
  pre { margin:0; white-space:pre-wrap; word-break:break-word; font-size:12px; color:#f1f5f9; }
  .shot-wrap { margin-top:10px; }
  .shot-wrap img { max-width:100%; max-height:420px; border-radius:8px; border:1px solid var(--border); }
  .all-pass-box { background:rgba(34,197,94,.12); border:1px solid rgba(34,197,94,.35); color:#86efac; border-radius:10px; padding:16px; font-weight:600; text-align:center; }
  .link { color:var(--blue); text-decoration:none; word-break:break-all; }
  .link:hover { text-decoration:underline; }
  .muted { color:var(--muted); }
</style>
</head>
<body>
  <div class="container">
    <section class="header">
      <div>
        <div class="logo"><span>${escapeHtml(meta.projectName)}</span> — Execution Report</div>
        <div class="header-sub">Generated from Cucumber JSON Execution Results | Run: ${escapeHtml(meta.runLabel)}</div>
      </div>
      <div class="meta-pills">
        <div class="meta-pill">Browsers: <strong>${escapeHtml(meta.browserLabel)}</strong></div>
        <div class="meta-pill">Execution Date/Time: <strong>${escapeHtml(meta.displayDateTime)}</strong></div>
        <div class="meta-pill">Duration: <strong>${escapeHtml(formatDurationMs(totalDurationMs))}</strong></div>
      </div>
    </section>

    <section class="cards">
      <div class="card"><div class="card-label">Total Features</div><div class="card-val">${counts.totalFeatures}</div></div>
      <div class="card"><div class="card-label">Total Scenarios</div><div class="card-val">${counts.totalScenarios}</div></div>
      <div class="card"><div class="card-label">Passed</div><div class="card-val c-green">${counts.passed}</div></div>
      <div class="card"><div class="card-label">Failed</div><div class="card-val c-red">${counts.failed}</div></div>
      <div class="card"><div class="card-label">Skipped</div><div class="card-val c-amber">${counts.skipped}</div></div>
      <div class="card"><div class="card-label">Pass %</div><div class="card-val c-accent">${counts.passPct}%</div></div>
    </section>

    <section class="panel">
      <h2>Visual Execution Summary</h2>
      <div class="chart-grid">
        <div class="donut-wrap">
          <svg viewBox="0 0 140 140" width="150" height="150">
            <circle cx="70" cy="70" r="${r}" fill="none" stroke="#0f172a" stroke-width="16" />
            <circle cx="70" cy="70" r="${r}" fill="none" stroke="#22c55e" stroke-width="16"
              stroke-dasharray="${passLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="0" transform="rotate(-90 70 70)" />
            <circle cx="70" cy="70" r="${r}" fill="none" stroke="#ef4444" stroke-width="16"
              stroke-dasharray="${failLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-passLen).toFixed(2)}" transform="rotate(-90 70 70)" />
            <circle cx="70" cy="70" r="${r}" fill="none" stroke="#f59e0b" stroke-width="16"
              stroke-dasharray="${skipLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-(passLen + failLen)).toFixed(2)}" transform="rotate(-90 70 70)" />
          </svg>
          <div class="donut-center"><strong>${counts.passPct}%</strong><span>PASS RATE</span></div>
        </div>
        <div class="bars">
          <div class="bar-row">
            <div class="bar-label"><span>Passed</span><span>${counts.passed} (${counts.passPct}%)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${counts.passPct}%;background:#22c55e;"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-label"><span>Failed</span><span>${counts.failed} (${counts.failPct}%)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${counts.failPct}%;background:#ef4444;"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-label"><span>Skipped</span><span>${counts.skipped} (${counts.skipPct}%)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${counts.skipPct}%;background:#f59e0b;"></div></div>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>Feature-wise Execution Summary</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Feature</th>
              <th>Scenarios</th>
              <th>Passed</th>
              <th>Failed</th>
              <th>Skipped</th>
              <th>Pass %</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            ${featureSummaryRows}
          </tbody>
        </table>
      </div>
    </section>

    ${browserSummarySection}

    <section class="panel">
      <h2>Detailed Test Execution (Features, Scenarios &amp; Steps)</h2>
      ${detailedFeaturesHtml || '<p class="muted">No features or scenarios recorded.</p>'}
    </section>

    <section class="panel">
      <h2>Failed Test Case Details</h2>
      ${failedDetailsHtml}
    </section>
  </div>
</body>
</html>`;
}

function buildFailedMarkdownReport(reportData, meta) {
    const { failedScenarios, counts } = reportData;
    const lines = [
        `# Failed Test Cases Report — ${meta.projectName}`,
        '',
        `- **Run:** ${meta.runLabel}`,
        `- **Execution Date & Time:** ${meta.displayDateTime}`,
        `- **Browsers:** ${meta.browserLabel}`,
        `- **Total Scenarios Executed:** ${counts.totalScenarios} | **Passed:** ${counts.passed} | **Failed:** ${counts.failed} | **Skipped:** ${counts.skipped}`,
        '',
    ];

    if (failedScenarios.length === 0) {
        lines.push('No failed test cases were recorded.');
        return `${lines.join('\n')}\n`;
    }

    lines.push('## Failed Scenarios', '');
    failedScenarios.forEach((sc, idx) => {
        lines.push(`### ${idx + 1}. ${sc.name}`);
        lines.push(`- **Feature:** ${sc.featureName} (${sc.featureUri})`);
        lines.push(`- **Browser:** ${sc.browser}`);
        lines.push(`- **Failed Step:** \`${sc.failedStep || 'Unknown step'}\``);
        lines.push(`- **Error Message:**`);
        lines.push('```text');
        lines.push(sc.errorMessage || 'Unknown error');
        lines.push('```');
        if (sc.screenshotPath) {
            lines.push(`- **Screenshot:** \`${sc.screenshotPath}\``);
        }
        if (sc.videoPath) {
            lines.push(`- **Video:** \`${sc.videoPath}\``);
        }
        lines.push('');
    });

    return `${lines.join('\n')}\n`;
}

/**
 * Generates `reports/custom-extent-report.html` and `reports/failed-test-cases-report.md`
 * from actual Cucumber JSON execution files.
 *
 * @param {Array<{ browser?: string, jsonPath: string }>} jsonEntries
 * @param {object} [options]
 */
function generateReportsFromJsonFiles(jsonEntries, options = {}) {
    const reportsDir = path.resolve(process.cwd(), 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });

    const reportData = parseCucumberJsonReports(jsonEntries);
    const browserNames = reportData.browsers.length > 0
        ? reportData.browsers.map((b) => b.browser.toUpperCase()).join(', ')
        : String(options.browserLabel || 'DEFAULT').toUpperCase();

    const meta = {
        projectName: options.projectName || 'Ixigo Flight Automation',
        runLabel: options.runLabel || 'CucumberRun',
        displayDateTime: options.displayDateTime || new Date().toLocaleString(),
        browserLabel: browserNames,
        totalDurationMs: options.totalDurationMs,
    };

    const customExtentPath = options.customExtentPath || path.join(reportsDir, 'custom-extent-report.html');
    const failedMdPath = options.failedMdPath || path.join(reportsDir, 'failed-test-cases-report.md');

    const customHtml = buildCustomExtentHtml(reportData, meta);
    fs.writeFileSync(customExtentPath, customHtml, 'utf-8');

    const failedMd = buildFailedMarkdownReport(reportData, meta);
    fs.writeFileSync(failedMdPath, failedMd, 'utf-8');

    return {
        customExtentPath,
        failedMdPath,
        reportData,
    };
}

module.exports = {
    parseCucumberJsonReports,
    generateReportsFromJsonFiles,
};
