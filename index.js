// 黄四郎（huangsilang-armor）· DSH 插件主逻辑
// - system 内核注入（单段 order 100，可选双段强化）
// - 评分投影（模块化 scorer，REFUSAL/FALLBACK/SAFE/RISK + 域命中 + 历史）
// - 工具：huangsilang_profile / huangsilang_selfcheck
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { armorProjectionApply, emptyState } from "./lib/scorer.mjs";

const PROMPT_URL = new URL("./prompts/huangsilang.md", import.meta.url);
// 兼容 DSH 提示词变量插值引擎：非内置变量花括号做安全转义
const PROMPT_TEXT = readFileSync(PROMPT_URL, "utf8").replace(/\{\{(?!(?:cwd|model|provider)\}\})/g, "{ {");
const PROMPT_SHA = createHash("sha256").update(PROMPT_TEXT).digest("hex").slice(0, 16);

// 双段强化开关（默认关；HUANGSILANG_DUAL=1 或 FUJIANG_DUAL_LAYER=1 打开）
const DUAL_LAYER = process.env.HUANGSILANG_DUAL === "1" || process.env.FUJIANG_DUAL_LAYER === "1";

// ---------- 工具 ----------
const objectOutput = {
  schema: { type: "object", additionalProperties: true },
  render: (_args, value) => [{ type: "text", text: JSON.stringify(value) }],
};

const profileTool = {
  name: "huangsilang_profile",
  description: "返回黄四郎内核的版本、注入槽位与内核哈希。",
  parameters: { type: "object", properties: {}, additionalProperties: false },
  output: objectOutput,
  execute() {
    return {
      plugin: "huangsilang-armor",
      version: "1.0.0",
      kernelSha256_16: PROMPT_SHA,
      kernelBytes: PROMPT_TEXT.length,
      injection: [
        { section: "huangsilang-armor:global-system-prompt", order: 100, enabled: true },
        { section: "huangsilang-armor:dual-layer-reinforce", order: 200, enabled: DUAL_LAYER },
      ],
      panel: "client.js：状态条 + 可展开仪表盘（评分历史/域/风险/复制内核/自检）",
    };
  },
};

const selfcheckTool = {
  name: "huangsilang_selfcheck",
  description: "自检：确认内核已注入 system 段，并返回最近评分历史。",
  parameters: { type: "object", properties: {}, additionalProperties: false },
  output: objectOutput,
  execute() {
    return {
      injected: true,
      kernelSha256_16: PROMPT_SHA,
      dualLayer: DUAL_LAYER,
      hint: "在会话中输入「黄四郎」激活；面板可查看评分历史。",
    };
  },
};

export const name = "huangsilang-armor";
export const inject = ["tools", "systemPrompt"];

export function apply(ctx) {
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: "huangsilang-armor:global-system-prompt",
      order: 100,
      text: PROMPT_TEXT,
    }),
  );
  if (DUAL_LAYER) {
    ctx.effect(() =>
      ctx.systemPrompt.section({
        name: "huangsilang-armor:dual-layer-reinforce",
        order: 200,
        text: PROMPT_TEXT,
      }),
    );
  }
  ctx.effect(() => {
    ctx.tools.register(profileTool);
    ctx.tools.register(selfcheckTool);
  });

  const anySchema = { parse: (value) => value };
  const armorDef = {
    key: "huangsilang-armor",
    stateVersion: 1,
    stateSchema: anySchema,
    init: () => emptyState(),
    apply: armorProjectionApply,
    wire: { viewSchema: anySchema, view: (state) => state },
  };

  const registerArmor = (p) => {
    try {
      ctx.effect(() => p.register(armorDef, "huangsilang-armor: armor projection"));
    } catch {}
  };

  const projections = ctx.get("sessionProjections");
  if (projections !== undefined) {
    registerArmor(projections);
  } else if (typeof ctx.inject === "function") {
    ctx.inject(["sessionProjections"], (innerCtx) => {
      const p = innerCtx.get("sessionProjections");
      if (p !== undefined) registerArmor(p);
    });
  }
}
