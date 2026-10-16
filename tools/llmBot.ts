/**
 * LM Studio 連携ボット＆データ収集スクリプト
 * 実行例: npx tsx tools/llmBot.ts [runs=5] [metaLevel=12] [threat=0]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Game } from '../src/core/game';
import { CARD_MAP } from '../src/core/cards';
import { ENEMIES, STAGE_BOSSES } from '../src/core/enemies';
import { makeRunConfig } from '../src/core/progress';
import { themeOf, stageEnemies, themeIndex } from '../src/core/themes';
import { Bot, PROFILES } from './bot';
import { snapshot } from './balance';

const LM_STUDIO_URL = process.env.LM_URL ?? 'http://localhost:1234/v1/chat/completions';
const MODEL_NAME = process.env.LM_MODEL ?? 'local-model'; // LM Studio側で1つロードしていれば任意の名前で通ります
const RUNS = Number(process.argv[2] ?? 5);
const META_LEVEL = Number(process.argv[3] ?? 12);
const THREAT = Number(process.argv[4] ?? 0);

// 収集データの型定義
interface DecisionLog {
  wave: number;
  level: number;
  hpRatio: number;
  offered: { id: string; name: string; kind: string; nextLv: number; desc: string }[];
  llmPick: string;
  llmReason: string;
  botPick: string; // 既存スマートBotなら何を選んだか（比較用）
  latencyMs: number;
}

interface LlmRunLog {
  timestamp: string;
  model: string;
  seed: number;
  metaLevel: number;
  threat: number;
  stageName: string;
  wave: number;
  cleared: boolean;
  timeSec: number;
  level: number;
  gold: number;
  kills: number;
  owned: Record<string, number>;
  dmgBySource: Record<string, number>;
  combos: { pair: number; triple: number };
  decisions: DecisionLog[];
}

/** 現在のゲーム状態をLLMが理解しやすいテキストに要約する */
function buildStatePrompt(g: Game): string {
  const s = g.stats;
  const theme = themeOf(g.threat);
  const tIdx = themeIndex(g.threat);
  const bosses = STAGE_BOSSES[tIdx];
  const bossNames = bosses
    ? `W10:${ENEMIES[bosses[0]].name} / W20:${ENEMIES[bosses[1]].name} / W30:魔王ダイスイーター`
    : 'ランダムボス / W30:魔王ダイスイーター';
  const specialEnemies = stageEnemies(g.threat)
    .map((e) => `${e.name}(${e.desc})`)
    .join('、');

  // 所持カード一覧
  const ownedSkills: string[] = [];
  const ownedStats: string[] = [];
  for (const [id, lv] of Object.entries(g.owned)) {
    if (!lv) continue;
    const c = CARD_MAP[id];
    if (!c) continue;
    if (c.kind === 'skill' || c.kind === 'evo') {
      ownedSkills.push(`${c.name}(id:${id}, Lv${lv}/${c.maxLv})`);
    } else {
      ownedStats.push(`${c.name}(id:${id}, Lv${lv})`);
    }
  }

  // 提示されている選択肢の詳細
  const offer = g.offer!;
  const optionsText = offer.cards
    .map((id) => {
      const c = CARD_MAP[id];
      const curLv = g.owned[id] ?? 0;
      const nextLv = curLv + 1;
      return `- ID: "${id}" | 【${c.kind.toUpperCase()}】${c.name} (現在Lv${curLv} → Lv${nextLv}/${c.maxLv}): ${c.desc(nextLv)}`;
    })
    .join('\n');

  return `
【ステージ情報】
ステージ: ${theme.name} (危険度${g.threat})
ステージボス: ${bossNames}
ステージ特有の敵: ${specialEnemies || '標準の敵のみ'}

【現在の戦況】
Wave: ${g.wave} / 30 | プレイヤーLv: ${g.level}
自陣ライフ: ${Math.round(g.wallHp)} / ${s.wallMaxHp} (${Math.round((g.wallHp / s.wallMaxHp) * 100)}%)
盤面の生存敵数: ${g.enemies.filter((e) => e.alive).length}体

【現在の主要ステータス】
攻撃力: ${s.atk.toFixed(1)} | 装填時間: ${s.reloadTime.toFixed(2)}s | 最大ストック: ${s.maxStock}
1投のダイス数: ${s.dicePerThrow} | 貫通数: ${s.pierce} | ダイスサイズ: x${s.size.toFixed(2)}
出目下限(イカサマ): ${s.minFace} | スキル枠上限: ${s.skillSlots}

【所持スキル・進化】(${ownedSkills.length}/${s.skillSlots}枠)
${ownedSkills.length ? ownedSkills.join(', ') : 'なし'}

【所持ステータス強化】
${ownedStats.length ? ownedStats.join(', ') : 'なし'}

【今回提示されたカード選択肢】
${optionsText}

上記の戦況・シナジー・進化条件（スキルLv5＋対応する強化カード）・自陣ライフ状況を考慮し、最もクリア確率を高めるカードを1つ選んでください。
`.trim();
}

/** LM Studio の API を呼び出してカードを選択させる */
async function askLlmForCard(g: Game, fallbackBot: Bot): Promise<{ pick: string; reason: string; latencyMs: number }> {
  const validCards = g.offer!.cards;
  const prompt = buildStatePrompt(g);
  const t0 = performance.now();

  try {
    const res = await fetch(LM_STUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL_NAME,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'あなたは3Dダイスタワーディフェンス・ローグライク「ダイスボード」の熟練プレイヤーです。状況とシナジーを分析し、提示された選択肢から最善のカードIDをJSON形式で出力してください。',
          },
          { role: 'user', content: prompt },
        ],
        // Structured Outputs で確実に選択肢内のカードIDのみを返させる
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'card_choice',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                reason: {
                  type: 'string',
                  description: '戦況やシナジーを踏まえてそのカードを選んだ簡潔な理由（1〜2文）',
                },
                pick: {
                  type: 'string',
                  enum: validCards,
                  description: '選択するカードのID',
                },
              },
              required: ['reason', 'pick'],
              additionalProperties: false,
            },
          },
        },
      }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as any;
    let content: string = data.choices?.[0]?.message?.content ?? '{}';

    // Reasoningモデル（<think>タグ付き）対策のクリーニング
    content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const parsed = JSON.parse(content);
    const pick = validCards.includes(parsed.pick) ? parsed.pick : validCards[0];

    return {
      pick,
      reason: parsed.reason ?? '',
      latencyMs: Math.round(performance.now() - t0),
    };
  } catch (err) {
    console.warn('[LLM Error / Fallback to Bot]:', err);
    return {
      pick: fallbackBot.pickCard(validCards),
      reason: 'APIエラーのためBotフォールバック',
      latencyMs: Math.round(performance.now() - t0),
    };
  }
}

/** 1ランを非同期で実行してログを返す */
async function playLlmRun(seed: number): Promise<LlmRunLog> {
  const save = snapshot(META_LEVEL);
  save.maxThreatCleared = THREAT - 1;
  save.selectedThreat = THREAT;

  const g = new Game(makeRunConfig(save, 1000 + seed));
  // 投擲アクションは normal プロファイルのBotに担当させる
  const bot = new Bot(g, PROFILES.normal, seed);
  const decisions: DecisionLog[] = [];
  const dt = 1 / 30;
  const maxTime = 60 * 40;

  while ((g.phase === 'playing' || g.phase === 'choice') && g.time < maxTime) {
    if (g.phase === 'choice' && g.offer) {
      const offered = g.offer.cards.map((id) => {
        const c = CARD_MAP[id];
        const nextLv = (g.owned[id] ?? 0) + 1;
        return { id, name: c.name, kind: c.kind, nextLv, desc: c.desc(nextLv) };
      });
      const botPick = bot.pickCard(g.offer.cards);
      const { pick, reason, latencyMs } = await askLlmForCard(g, bot);

      decisions.push({
        wave: g.wave,
        level: g.level,
        hpRatio: Number((g.wallHp / g.stats.wallMaxHp).toFixed(2)),
        offered,
        llmPick: pick,
        llmReason: reason,
        botPick,
        latencyMs,
      });

      console.log(
        `  [W${String(g.wave).padStart(2)} Lv${String(g.level).padStart(2)}] ` +
          `LLM: ${CARD_MAP[pick].name} (${pick}) [Bot案: ${CARD_MAP[botPick].name}] (${latencyMs}ms) — ${reason}`,
      );

      g.choose(pick);
      continue;
    }

    bot.tick();
    g.step(dt);
    g.events.length = 0;
  }

  return {
    timestamp: new Date().toISOString(),
    model: MODEL_NAME,
    seed,
    metaLevel: META_LEVEL,
    threat: THREAT,
    stageName: themeOf(THREAT).name,
    wave: g.wave,
    cleared: g.phase === 'victory',
    timeSec: Math.round(g.time),
    level: g.level,
    gold: Math.round(g.gold),
    kills: g.kills,
    owned: { ...g.owned },
    dmgBySource: { ...(g.dmgBySource as Record<string, number>) },
    combos: { ...g.combos },
    decisions,
  };
}

async function main() {
  const outDir = path.join(process.cwd(), 'logs');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'llm_runs.jsonl');

  console.log(`=== LM Studio データ収集開始 (Runs=${RUNS}, Meta=${META_LEVEL}, Threat=${THREAT}) ===`);

  for (let i = 1; i <= RUNS; i++) {
    console.log(`\n--- Run ${i}/${RUNS} (Seed ${i}) ---`);
    const result = await playLlmRun(i);
    fs.appendFileSync(outFile, JSON.stringify(result) + '\n', 'utf-8');

    console.log(
      `=> 結果: ${result.cleared ? 'CLEAR!' : `Wave \${result.wave} 敗北`} ` +
        `(Lv${result.level}, 選択回数: ${result.decisions.length}回) -> ${outFile} に追記完了`,
    );
  }
}

main();