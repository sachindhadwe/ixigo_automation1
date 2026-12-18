const fs = require('fs');
const path = require('path');
const { ConfigReader } = require('./ConfigReader');

function findLatestJsonReport(reportsRoot) {
    if (!fs.existsSync(reportsRoot)) return null;

    const candidates = [];
    const entries = fs.readdirSync(reportsRoot, { withFileTypes: true });
    for (const entry of entries) {
        if (entry.isDirectory()) {
            const subDir = path.join(reportsRoot, entry.name);
            for (const subFile of fs.readdirSync(subDir)) {
                if (/^cucumber-report.*\.json$/i.test(subFile)) {
                    const fullPath = path.join(subDir, subFile);
                    const stat = fs.statSync(fullPath);
                    if (stat.size > 0) {
                        candidates.push({ fullPath, mtimeMs: stat.mtimeMs });
                    }
                }
            }
        } else if (/^cucumber-report.*\.json$/i.test(entry.name)) {
            const fullPath = path.join(reportsRoot, entry.name);
            const stat = fs.statSync(fullPath);
            if (stat.size > 0) {
                candidates.push({ fullPath, mtimeMs: stat.mtimeMs });
            }
        }
    }

    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return candidates[0]?.fullPath || null;
}

const reportsRoot = path.resolve(process.cwd(), 'reports');
const jsonReportPath = findLatestJsonReport(reportsRoot);
const htmlOutputDir = path.resolve(reportsRoot, 'rich-report');

if (!jsonReportPath || !fs.existsSync(jsonReportPath)) {
    console.warn(`Cucumber JSON report not found under: ${reportsRoot}`);
    process.exit(0);
}

let reporter;
try {
    reporter = require('multiple-cucumber-html-reporter');
} catch {
    console.warn(
        'Optional dependency "multiple-cucumber-html-reporter" is not installed yet. Run "npm install" to enable rich HTML dashboards.'
    );
    process.exit(0);
}

const config = ConfigReader.getConfig();

reporter.generate({
    jsonDir: path.dirname(jsonReportPath),
    reportPath: htmlOutputDir,
    reportName: 'Ixigo Automation Execution Report',
    pageTitle: 'Ixigo Automation Report',
    displayDuration: true,
    metadata: {
        browser: {
            name: config.browser,
            version: 'latest',
        },
        device: 'Local / CI Runner',
        platform: {
            name: process.platform,
            version: process.version,
        },
    },
    customData: {
        title: 'Execution Configuration',
        data: [
            { label: 'Base URL', value: config.baseUrl },
            { label: 'Browser', value: config.browser },
            { label: 'Headless', value: String(config.headless) },
            { label: 'Parallel Workers', value: String(config.parallel) },
        ],
    },
});
