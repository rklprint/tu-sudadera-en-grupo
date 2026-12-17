import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [base, label] = process.argv.slice(2);
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) || !/^[a-z-]+$/.test(label)) throw Error('Use a local URL and a report name.');
const output = 'outputs/premium/' + label;
fs.mkdirSync(output, { recursive: true });
const cli = path.resolve(process.env.QA_TOOLS || 'node_modules', 'lighthouse/cli/index.js');
const runs = [];
for (const route of ['inicio', 'personalizador']) {
  for (const device of ['mobile', 'desktop']) {
    for (let i=1;i<=3;i++) {
      const file = path.resolve(output, [route,device,i].join('-')+'.json');
      if (!fs.existsSync(file)) {
        const run = spawnSync(process.execPath, [cli, base + (route === 'inicio' ? '/' : '/personalizador'),
          '--chrome-flags=--headless --disable-gpu --no-first-run', '--only-categories=performance,accessibility,best-practices',
          '--output=json', '--output-path='+file, '--quiet', ...(device === 'desktop' ? ['--preset=desktop'] : [])],
          { stdio: 'inherit', timeout: 125000 });
        if (run.status !== 0) throw Error('Lighthouse failed: '+run.status);
      }
      const result = JSON.parse(fs.readFileSync(file, 'utf8'));
      const stats = {route,device,i, performance: result.categories.performance.score,
        accessibility: result.categories.accessibility.score, practices: result.categories['best-practices'].score,
        lcp: result.audits['largest-contentful-paint'].numericValue, cls: result.audits['cumulative-layout-shift'].numericValue,
        tbt: result.audits['total-blocking-time'].numericValue};
      console.log(stats);
      runs.push(stats);
      fs.writeFileSync(output+'/summary.json', JSON.stringify(runs, null, 2));
    }
  }
}
