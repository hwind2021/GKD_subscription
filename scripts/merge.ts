/**
 * GKD 订阅整合脚本
 * 从多个活跃开源源拉取最新规则，合并生成统一订阅文件
 *
 * 主源: Lin-arm/GKD_subscription (社区续更，最全面 1021+ 应用)
 * 补充源: Lin-arm/gkd-Rules (个人优化规则，特定 App)
 */

import { defineGkdSubscription } from '@gkd-kit/tools';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(__dirname, '..', 'dist');
const MERGED_DIR = join(__dirname, '..', '.merged');

// 上游源配置
const SOURCES = [
  {
    name: 'Lin-arm/GKD_subscription',
    url: 'https://raw.githubusercontent.com/Lin-arm/GKD_subscription/main/dist/gkd.json5',
    type: 'primary',
    description: '社区续更主源，1021+ 应用规则',
  },
  {
    name: 'Lin-arm/gkd-Rules',
    url: 'https://raw.githubusercontent.com/Lin-arm/gkd-Rules/main/dist/gkd.json5',
    type: 'supplementary',
    description: '个人优化补充源，特定 App 精细规则',
  },
];

async function fetchSource(url: string, name: string): Promise<any | null> {
  try {
    console.log(`[fetch] ${name} ...`);
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) {
      console.warn(`[fetch] ${name} HTTP ${res.status}, skipping`);
      return null;
    }
    const text = await res.text();
    // GKD json5 格式，直接解析（简单处理：替换注释和尾逗号）
    const json = parseJson5(text);
    console.log(`[fetch] ${name} OK, ${Object.keys(json.apps || {}).length} apps`);
    return json;
  } catch (err) {
    console.warn(`[fetch] ${name} failed: ${err.message}`);
    return null;
  }
}

function parseJson5(text: string): any {
  // 简易 JSON5 解析：移除单行注释、多行注释、尾逗号
  let cleaned = text
    .replace(/\/\/.*$/gm, '')        // 单行注释
    .replace(/\/\*[\s\S]*?\*\//g, '') // 多行注释
    .replace(/,\s*([}\]])/g, '$1');   // 尾逗号
  return JSON.parse(cleaned);
}

function mergeSources(sources: Array<{ name: string; data: any; type: string }>): any {
  if (sources.length === 0) {
    throw new Error('No sources available');
  }

  const primary = sources.find(s => s.type === 'primary') || sources[0];
  const result = JSON.parse(JSON.stringify(primary.data)); // 深拷贝主源

  // 合并补充源的 app 规则（补充源的同名 app 规则会覆盖主源）
  for (const src of sources) {
    if (src.type === 'primary') continue;
    const srcApps = src.data?.apps || {};
    for (const [pkg, rules] of Object.entries(srcApps)) {
      if (result.apps[pkg]) {
        console.log(`[merge] overwrite app: ${pkg} from ${src.name}`);
      } else {
        console.log(`[merge] new app: ${pkg} from ${src.name}`);
      }
      result.apps[pkg] = rules;
    }
  }

  return result;
}

async function main() {
  console.log('=== GKD Subscription Merge ===\n');

  // 确保目录存在
  mkdirSync(MERGED_DIR, { recursive: true });
  mkdirSync(DIST_DIR, { recursive: true });

  // 拉取所有源
  const fetched: Array<{ name: string; data: any; type: string }> = [];
  for (const src of SOURCES) {
    const data = await fetchSource(src.url, src.name);
    if (data) {
      fetched.push({ name: src.name, data, type: src.type });
      // 缓存到 .merged 目录
      writeFileSync(
        join(MERGED_DIR, `${src.name.replace(/[/\.]/g, '_')}.json5`),
        JSON.stringify(data, null, 2)
      );
    }
  }

  if (fetched.length === 0) {
    console.error('All sources failed, keeping existing dist file');
    process.exit(1);
  }

  // 合并
  const merged = mergeSources(fetched);

  // 写入最终订阅文件
  const outPath = join(DIST_DIR, 'gkd.json5');
  writeFileSync(outPath, JSON.stringify(merged, null, 2));
  console.log(`\n[done] Merged subscription written to ${outPath}`);
  console.log(`[stats] ${Object.keys(merged.apps || {}).length} apps, ${Object.keys(merged.globalGroups || {}).length} global groups`);
}

main().catch(err => {
  console.error('Merge failed:', err);
  process.exit(1);
});
