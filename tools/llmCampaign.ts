/**
 * 最初から最後までLLMが通しプレイし、バランス調整用の統計と改善案を出力するスクリプト
 * 実行例:
 *   npx tsx tools/llmCampaign.ts [maxRuns=40] [targetThreat=5]
 *
 * 環境変数オプション:
 *   LM_URL="http://localhost:1234/v1/chat/completions"
 *   LM_MODEL="local-model"
 *   IN_RUN="hybrid" | "all"   (hybrid: 宝箱と方針決定のみLLM / all: 毎Lvアップも全てLLM)
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Game } from '../src/core/game';
import { CARDS, CARD_MAP } from '../src/core/cards';
import { ENEMIES, STAGE_BOSSES } from '../src/core/enemies';
import {
  DICE_MAP,
  DICE_TYPES,
  META_MAP,
  META_UPGRADES,
  isDiceUnlocked,
  metaCost,
  newSave,
  researchList,
  type SaveData,
} from '../src/core/meta';
import {
  applyRunResult,
  buyResearch,
  buyUpgrade,
  canBuyUpgrade,
  canResearch,
  makeRunConfig,
  maxSelectableThreat,
  metaLocked,
  researchLocked,
} from '../src/core/progress';
import { checkAchievements, claimAllAchievements } from '../src/core/achievements';
import { stageEnemies, themeIndex, themeOf } from '../src/core/themes';
import { Bot, PROFILES } from './bot';

const LM_STUDIO_URL = process.env.LM_URL ?? 'http://localhost:1234/v1/chat/completions';
const MODEL_NAME = process.env.LM_MODEL ?? 'local-model';
const IN_RUN_MODE = (process.env.IN_RUN ?? 'hybrid') as 'hybrid' | 'all';
const MAX_RUNS = Number(process.argv[2] ?? 40);
const TARGET_THREAT = Number(process.argv[3] ?? 5);

const stripMarks = (s: string) => s.replace(/\[['"]?#[0-9a-fA-F]{3,8}['"]?(?:[,/、]\s*['"]?#[0-9a-fA-F]{3,8}['"]?)?\]\s*/g, '').replace(/\[\s*\/\s*\]/g, '');

// ────────────────────── データ集計用の構造体 ──────────────────────
interface CardTelemetry {
  offered: number;
  picked: number;
  runsWithCard: number;
  clearsWithCard: number;
}

interface CampaignTelemetry {
  milestones: Record<string, { run: number; playMinutes: number }>;
  deathsByWave: Record<string, number>;
  deathsByEnemy: Record<string, number>;
  cardStats: Record<string, CardTelemetry>;
  dmgShareSum: Record<string, number>;
  dmgShareCount: number;
  diceRuns: Record<string, { runs: number; clears: number; avgWave: number }>;
  upgradeHistory: { run: number; bought: string[]; dice: string; threat: number; reason: string }[];
  runHistory: {
    run: number;
    threat: number;
    dice: string;
    wave: number;
    cleared: boolean;
    playMin: number;
    totalCoinsEarned: number;
    killer: string;
    build: string[];
  }[];
}

// ────────────────────── LM Studio API 呼び出し ──────────────────────
async function callLlmJson<T>(systemPrompt: string, userPrompt: string, schemaName: string, schema: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(LM_STUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL_NAME,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: schemaName, strict: true, schema },
        },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as any;
    let content: string = data.choices?.[0]?.message?.content ?? '{}';
    content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return JSON.parse(content) as T;
  } catch (e) {
    console.warn(`[LLM Warning (${schemaName})]:`, e);
    return null;
  }
}

// ────────────────────── 1. ハブ画面（強化・研究・編成）のLLM判断 ──────────────────────
async function llmHubPhase(
  save: SaveData,
  runNumber: number,
  lastRunSummary: string,
): Promise<{ bought: string[]; priorityCards: string[]; reason: string }> {
  const bought: string[] = [];

  // 購入可能な永久強化と研究をリストアップ
  const getAffordableUpgrades = () =>
    META_UPGRADES.filter((m) => canBuyUpgrade(save, m.id)).map((m) => {
      const lv = save.upgrades[m.id] ?? 0;
      const cost = metaCost(m, lv);
      return `- ID: "${m.id}" | 【強化】${m.name} (Lv${lv}→${lv + 1}/${m.maxLv}) コスト:${cost} | 効果: ${stripMarks(m.effect(lv + 1))}`;
    });

  const getAffordableResearch = () =>
    researchList()
      .filter((r) => canResearch(save, r.id))
      .map((r) => `- ID: "${r.id}" | 【研究:${r.kind === 'dice' ? '新ダイス' : '新カード'}】${r.name} コスト:${r.cost} | 効果: ${stripMarks(r.desc)}`);

  const unlockedDice = DICE_TYPES.filter((d) => isDiceUnlocked(save, d.id));
  const maxThreat = maxSelectableThreat(save);

  // 各危険度のステージ情報
  const stageInfos: string[] = [];
  for (let t = 0; t <= maxThreat; t++) {
    const foes = stageEnemies(t).map((e) => e.name).join('・');
    const clearedMark = save.maxThreatCleared >= t ? 'クリア済' : `最高W${save.bestWaveByThreat[t] ?? 0}`;
    stageInfos.push(`- 危険度${t} (${themeOf(t).name}) [${clearedMark}]: 特有の敵=${foes || '標準のみ'}`);
  }

  const upList = getAffordableUpgrades();
  const resList = getAffordableResearch();

  const prompt = `
現在は Run #${runNumber} 開始前のハブ画面です。
所持コイン: ${Math.floor(save.coins)}
これまでの最高到達Wave: W${save.bestWave} / 最高クリア危険度: ${save.maxThreatCleared}
直前のラン結果: ${lastRunSummary}

【現在の主な永久強化レベル】
${Object.entries(save.upgrades).map(([k, v]) => `${META_MAP[k]?.name ?? k}:Lv${v}`).join(', ') || 'まだなし'}

【現在購入可能な永久強化】
${upList.length ? upList.join('\n') : '購入可能な強化なし'}

【現在解放可能な研究（カードプール追加・新ダイス解放）】
${resList.length ? resList.join('\n') : '解放可能な研究なし'}

【使用可能なダイス（キャラクター）】
${unlockedDice.map((d) => `- ID: "\${d.id}" | ${d.name}:${stripMarks(d.desc)}`).join('\n')}

【選択可能な危険度（ステージ）】
${stageInfos.join('\n')}

以下を決定してください：
1. \`shoppingPlan\`: 所持コイン(${Math.floor(save.coins)})の範囲内で、順番に購入したい強化・研究のID配列（同じ強化を複数回買う場合は ["m_atk", "m_atk", "explosion"] のように複数回並べてOK）。
2. \`selectedDice\`: 今回のランで使うダイスID。
3. \`selectedThreat\`: 今回のランで挑む危険度（0〜${maxThreat}）。基本は未クリアの最高危険度（${maxThreat}）に挑戦し、歯が立たない場合やコイン稼ぎたい場合は1つ下を選んでください。
4. \`priorityCards\`: 今回のステージとダイスに合わせて、ラン中に優先して集めたいカードIDを最大8個まで指定してください（例: ["multi", "lightning", "reload", "evo_thunder", "power"]）。
`.trim();

  const validCardIds = CARDS.filter((c) => c.kind !== 'util').map((c) => c.id);
  const validDiceIds = unlockedDice.map((d) => d.id);

  const decision = await callLlmJson<{
    reason: string;
    shoppingPlan: string[];
    selectedDice: string;
    selectedThreat: number;
    priorityCards: string[];
  }>(
    'あなたはローグライク×インクリメンタルゲーム「ダイスボード」のプレイヤー兼バランステスターです。最小のラン数で危険度を進めてクリアできるよう、コインの投資先とビルド方針を最適化してください。',
    prompt,
    'hub_decision',
    {
      type: 'object',
      properties: {
        reason: { type: 'string', description: '今回の投資・ダイス選択・ビルド方針の理由（1〜2文）' },
        shoppingPlan: {
          type: 'array',
          items: { type: 'string' },
          description: '購入したい強化IDまたは研究IDの配列（優先順）',
        },
        selectedDice: { type: 'string', enum: validDiceIds },
        selectedThreat: { type: 'integer', minimum: 0, maximum: maxThreat },
        priorityCards: {
          type: 'array',
          items: { type: 'string', enum: validCardIds },
          description: '今回のランで優先取得したいカードIDリスト',
        },
      },
      required: ['reason', 'shoppingPlan', 'selectedDice', 'selectedThreat', 'priorityCards'],
      additionalProperties: false,
    },
  );

  if (decision) {
    // 1. LLMの買い物リストを順番に実行
    for (const id of decision.shoppingPlan) {
      if (META_MAP[id] && canBuyUpgrade(save, id)) {
        buyUpgrade(save, id);
        bought.push(id);
      } else if (canResearch(save, id)) {
        buyResearch(save, id);
        bought.push(id);
      }
    }
    // 新ダイスを研究で買った場合も考慮してダイス選択を反映
    if (isDiceUnlocked(save, decision.selectedDice)) {
      save.selectedDice = decision.selectedDice;
    }
    save.selectedThreat = Math.max(0, Math.min(maxSelectableThreat(save), decision.selectedThreat));
  } else {
    save.selectedThreat = maxSelectableThreat(save);
  }

  // もしコインが余っていてまだ買えるものがあれば、コスパ順で使い切る（買い忘れ防止）
  for (;;) {
    let best: { id: string; kind: 'up' | 'res'; cost: number } | null = null;
    for (const m of META_UPGRADES) {
      if (!canBuyUpgrade(save, m.id)) continue;
      const cost = metaCost(m, save.upgrades[m.id] ?? 0);
      if (!best || cost < best.cost) best = { id: m.id, kind: 'up', cost };
    }
    for (const r of researchList()) {
      if (!canResearch(save, r.id)) continue;
      if (!best || r.cost < best.cost) best = { id: r.id, kind: 'res', cost: r.cost };
    }
    if (!best || best.cost > save.coins) break;
    if (best.kind === 'up') buyUpgrade(save, best.id);
    else buyResearch(save, best.id);
    bought.push(best.id);
  }

  return {
    bought,
    priorityCards: decision?.priorityCards ?? [],
    reason: decision?.reason ?? 'フォールバック自動選択',
  };
}

// ────────────────────── 2. ラン中のカード選択（LLM） ──────────────────────
async function llmPickCardInRun(g: Game, bot: Bot, priorityCards: string[]): Promise<string> {
  const offer = g.offer!;
  const validCards = offer.cards;

  // アクション選択肢: カードID または リロール / 除外
  const canReroll = !offer.start && g.rerollsLeft > 0;
  const optionsText = validCards
    .map((id) => {
      const c = CARD_MAP[id];
      const cur = g.owned[id] ?? 0;
      const next = cur + 1;
      return `- ID: "${id}" | [${c.kind.toUpperCase()}] ${c.name} (Lv${cur}→${next}/${c.maxLv}): ${stripMarks(c.desc(next))}`;
    })
    .join('\n');

  const prompt = `
【戦況】Wave ${g.wave}/30 | Lv ${g.level} | ライフ ${Math.round(g.wallHp)}/${g.stats.wallMaxHp} | スキル枠 ${g.skillCount}/${g.stats.skillSlots}
【事前ビルド方針】優先カード: ${priorityCards.join(', ') || '特になし'}
【現在の所持カード】${Object.entries(g.owned).map(([k, v]) => `\${CARD_MAP[k]?.name}(${k}:Lv${v})`).join(', ') || 'なし'}
【今回のオファー(${offer.start ? '開始時スキル選択' : offer.chest ? '宝箱' : 'Lvアップ'})】
${optionsText}
${canReroll ? `※ リロール残り \${g.rerollsLeft}回（欲しいカードが1つも無い場合は action="reroll" を選択可能）` : ''}
`.trim();

  const res = await callLlmJson<{ action: 'pick' | 'reroll'; cardId: string }>(
    '提示されたカードから最も勝率を高める1枚を選んでください。',
    prompt,
    'in_run_choice',
    {
      type: 'object',
      properties: {
        action: { type: 'string', enum: canReroll ? ['pick', 'reroll'] : ['pick'] },
        cardId: { type: 'string', enum: validCards },
      },
      required: ['action', 'cardId'],
      additionalProperties: false,
    },
  );

  if (res?.action === 'reroll' && g.reroll()) {
    // リロール後のカードから再度選択
    const afterCards = g.offer!.cards;
    return bot.pickCard(afterCards);
  }
  if (res && validCards.includes(res.cardId)) return res.cardId;
  return bot.pickCard(validCards);
}

// ────────────────────── 3. バランス診断レポート生成（LLM） ──────────────────────
async function generateBalanceAdvice(telemetry: CampaignTelemetry, save: SaveData): Promise<string> {
  // カード別のピック率と勝率を整理
  const cardReport = Object.entries(telemetry.cardStats)
    .filter(([, s]) => s.offered >= 3)
    .map(([id, s]) => {
      const c = CARD_MAP[id];
      const pickRate = Math.round((s.picked / s.offered) * 100);
      const winRate = s.runsWithCard > 0 ? Math.round((s.clearsWithCard / s.runsWithCard) * 100) : 0;
      return `- ${c?.name ?? id} (${id}, ${c?.kind}): 提示${s.offered}回 / 選択${s.picked}回 (選択率${pickRate}%) | 所持時クリア率 ${winRate}% (${s.clearsWithCard}/${s.runsWithCard}ラン)`;
    })
    .sort()
    .join('\n');

  // ダメージソース平均シェア
  const dmgReport = Object.entries(telemetry.dmgShareSum)
    .sort((a, b) => b[1] - a[1])
    .map(([src, sum]) => `- ${src}: 平均ダメージ寄与率 ${(sum / Math.max(1, telemetry.dmgShareCount)).toFixed(1)}%`)
    .join('\n');

  const summaryPrompt = `
以下は「ダイスボード」を初期データから ${telemetry.runHistory.length} ラン通しでプレイした統計データです。

【1. マイルストーン到達ペース】
${Object.entries(telemetry.milestones).map(([k, v]) => `- \${k}: Run #${v.run} (累計プレイ時間 ${v.playMinutes.toFixed(1)}分)`).join('\n')}

【2. ゲームオーバー発生Waveの分布（詰まりポイント）】
${Object.entries(telemetry.deathsByWave).sort((a, b) => b[1] - a[1]).map(([w, n]) => `- ${w}:${n}回敗北`).join('\n')}

【3. 敗北時の主な原因（盤面に残っていた最大の敵）】
${Object.entries(telemetry.deathsByEnemy).sort((a, b) => b[1] - a[1]).map(([e, n]) => `- ${e}:${n}回`).join('\n')}

【4. ダイス（キャラ）別の成績】
${Object.entries(telemetry.diceRuns).map(([d, s]) => `- \${DICE_MAP[d]?.name ?? d} (${d}):${s.runs}ラン / クリア${s.clears}回 / 平均到達W${(s.avgWave / s.runs).toFixed(1)}`).join('\n')}

【5. ダメージソース別の平均寄与率】
${dmgReport}

【6. カード別の提示回数・選択率・所持時クリア率】
${cardReport}

これらのデータに基づき、ゲームバランス調整の提案レポートを日本語のMarkdownで作成してください。
以下の項目を必ず含めてください：
1. **進行ペースと経済バランスの評価**（コイン獲得量・強化コスト \`src/config/balance.ts\` の観点）
2. **強すぎる（OP）カード／弱すぎる（死に枠）カードの特定と数値調整案**（\`src/config/cards.ts\` の具体的なパラメータ変更案）
3. **詰まりやすいWave・強すぎる敵やボスの特定と調整案**（\`src/config/enemies.ts\` の具体的なパラメータ変更案）
`.trim();

  const res = await callLlmJson<{ markdownReport: string }>(
    'あなたはローグライク・タワーディフェンス専門のシニアゲームバランスデザイナーです。実測テレメトリデータに基づき、定量的で具体的な数値変更案を提示してください。',
    summaryPrompt,
    'balance_report',
    {
      type: 'object',
      properties: {
        markdownReport: { type: 'string', description: 'Markdown形式の詳細なバランス分析と数値調整提案' },
      },
      required: ['markdownReport'],
      additionalProperties: false,
    },
  );

  return res?.markdownReport ?? 'レポート生成に失敗しました（集計JSONデータを参照してください）。';
}

// ────────────────────── メインループ ──────────────────────
async function main() {
  const save = newSave();
  const telemetry: CampaignTelemetry = {
    milestones: {},
    deathsByWave: {},
    deathsByEnemy: {},
    cardStats: {},
    dmgShareSum: {},
    dmgShareCount: 0,
    diceRuns: {},
    upgradeHistory: [],
    runHistory: [],
  };

  let playMinutes = 0;
  let lastRunSummary = 'まだプレイしていません（初回ラン）';

  console.log(`=== 通しプレイ＆バランス検証開始 (最大${MAX_RUNS}ラン / 目標:危険度${TARGET_THREAT}クリア / IN_RUN=${IN_RUN_MODE}) ===`);

  for (let run = 1; run <= MAX_RUNS; run++) {
    // 1. 実績のチェックと報酬コインの一括受け取り（実プレイヤーと同じ挙動）
    checkAchievements(save);
    const [claimedCount, claimedCoins] = claimAllAchievements(save);
    if (claimedCoins > 0) {
      console.log(`  [実績報酬] ${claimedCount}件達成 → +${claimedCoins} coins 獲得!`);
    }

    // 2. ハブ画面での買い物・ダイス＆危険度選択・ビルド方針決定をLLMに実行させる
    const hub = await llmHubPhase(save, run, lastRunSummary);
    telemetry.upgradeHistory.push({
      run,
      bought: hub.bought,
      dice: save.selectedDice,
      threat: save.selectedThreat,
      reason: hub.reason,
    });

    console.log(
      `\n[Run #${run}] 危険度${save.selectedThreat}(${themeOf(save.selectedThreat).name}) | ` +
        `ダイス:${DICE_MAP[save.selectedDice]?.name} | 購入:${hub.bought.length}件 | 方針:[${hub.priorityCards.slice(0, 4).join(',')}]`,
    );
    console.log(`  理由: ${hub.reason}`);

    // 3. ランの開始
    const cfg = makeRunConfig(save, 10000 + run);
    const g = new Game(cfg);
    // LLMが指定した priorityCards を Bot の forced リストに渡すことで hybrid モードでも方針を反映
    const bot = new Bot(g, { ...PROFILES.normal, forced: hub.priorityCards }, run);

    const dt = 1 / 30;
    const maxTime = 60 * 40;
    const pickedThisRun = new Set<string>();

    while ((g.phase === 'playing' || g.phase === 'choice') && g.time < maxTime) {
      if (g.phase === 'choice' && g.offer) {
        const cards = g.offer.cards;
        for (const id of cards) {
          telemetry.cardStats[id] ??= { offered: 0, picked: 0, runsWithCard: 0, clearsWithCard: 0 };
          telemetry.cardStats[id].offered++;
        }

        // IN_RUN='all' なら毎回LLM、'hybrid' なら開始時スキル選択・宝箱のみLLMに聞く
        let pick: string;
        if (IN_RUN_MODE === 'all' || g.offer.chest || g.offer.start) {
          pick = await llmPickCardInRun(g, bot, hub.priorityCards);
        } else {
          pick = bot.pickCard(cards);
        }

        telemetry.cardStats[pick] ??= { offered: 0, picked: 0, runsWithCard: 0, clearsWithCard: 0 };
        telemetry.cardStats[pick].picked++;
        pickedThisRun.add(pick);

        g.choose(pick);
        continue;
      }
      bot.tick();
      g.step(dt);
      g.events.length = 0;
    }

    // 4. ラン終了後の集計処理
    const cleared = g.phase === 'victory';
    playMinutes += g.time / 60 + 0.5;
    const rew = applyRunResult(save, g, g.time);
    checkAchievements(save);

    // マイルストーン記録
    const recordMilestone = (key: string) => {
      if (!telemetry.milestones[key]) {
        telemetry.milestones[key] = { run, playMinutes: Number(playMinutes.toFixed(1)) };
      }
    };
    if (g.wave >= 10) recordMilestone('Wave10到達');
    if (g.wave > 10 || cleared) recordMilestone('Wave10ボス撃破');
    if (g.wave >= 20) recordMilestone('Wave20到達');
    if (g.wave > 20 || cleared) recordMilestone('Wave20ボス撃破');
    if (cleared) recordMilestone(`危険度${rew.threat}(${themeOf(rew.threat).name})クリア`);

    // 敗因の特定（負けた時に盤面にいた一番最大HPが高い敵 or 一番自陣に近い敵）
    let killer = 'なし(クリア)';
    if (!cleared) {
      const wKey = `危険度${rew.threat}_W${g.wave}`;
      telemetry.deathsByWave[wKey] = (telemetry.deathsByWave[wKey] ?? 0) + 1;
      const alive = g.enemies.filter((e) => e.alive).sort((a, b) => b.maxHp - a.maxHp);
      const topEnemy = alive[0];
      killer = topEnemy ? `${ENEMIES[topEnemy.kind].name}(残HP${Math.round((topEnemy.hp / topEnemy.maxHp) * 100)}%)` : '時間切れ/自爆';
      const killerKind = topEnemy ? ENEMIES[topEnemy.kind].name : 'ボム兵/その他';
      telemetry.deathsByEnemy[killerKind] = (telemetry.deathsByEnemy[killerKind] ?? 0) + 1;
    }

    // カードのクリア貢献度・ダメージシェア集計
    for (const id of pickedThisRun) {
      telemetry.cardStats[id].runsWithCard++;
      if (cleared) telemetry.cardStats[id].clearsWithCard++;
    }
    const totDmg = Object.values(g.dmgBySource).reduce((a, b) => a + (b ?? 0), 0);
    if (totDmg > 0) {
      telemetry.dmgShareCount++;
      for (const [src, val] of Object.entries(g.dmgBySource)) {
        telemetry.dmgShareSum[src] = (telemetry.dmgShareSum[src] ?? 0) + ((val ?? 0) / totDmg) * 100;
      }
    }

    // ダイス別統計
    const dStat = (telemetry.diceRuns[save.selectedDice] ??= { runs: 0, clears: 0, avgWave: 0 });
    dStat.runs++;
    if (cleared) dStat.clears++;
    dStat.avgWave += cleared ? 30 : g.wave;

    const buildList = Object.entries(g.owned)
      .filter(([k]) => CARD_MAP[k]?.kind === 'skill' || CARD_MAP[k]?.kind === 'evo')
      .map(([k, v]) => `${CARD_MAP[k].name}:Lv${v}`);

    telemetry.runHistory.push({
      run,
      threat: rew.threat,
      dice: save.selectedDice,
      wave: g.wave,
      cleared,
      playMin: Number((g.time / 60).toFixed(1)),
      totalCoinsEarned: rew.total,
      killer,
      build: buildList,
    });

    lastRunSummary = `危険度${rew.threat}を${DICE_MAP[save.selectedDice]?.name}で挑戦 → ${
      cleared ? '見事クリア!' : `Wave ${g.wave} で敗北 (主な敵: ${killer})`
    } / 獲得コイン: +${rew.total} / 主力スキル: [${buildList.join(', ')}]`;

    console.log(`  => 結果: ${lastRunSummary}`);

    if (save.maxThreatCleared >= TARGET_THREAT) {
      console.log(`\n🎉 目標の危険度 ${TARGET_THREAT} をクリアしました！ (Run #${run}, 累計 ${playMinutes.toFixed(1)}分)`);
      break;
    }
  }

  // 5. ログ保存とLLMによるバランス診断レポート出力
  const outDir = path.join(process.cwd(), 'logs');
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, 'campaign_telemetry.json');
  fs.writeFileSync(jsonPath, JSON.stringify({ save, telemetry }, null, 2), 'utf-8');
  console.log(`\n📊 統計データを ${jsonPath} に保存しました。LLMによるバランス診断レポートを生成中...`);

  const reportMd = await generateBalanceAdvice(telemetry, save);
  const reportPath = path.join(outDir, 'balance_report.md');
  fs.writeFileSync(reportPath, reportMd, 'utf-8');

  console.log(`\n==================== バランス診断レポート (${reportPath}) ====================\n`);
  console.log(reportMd);
}

main();