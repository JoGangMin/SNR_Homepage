// tokens.json → tokens.css. 의존성 없음. 실행: node design-system/tokens/build-tokens.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = JSON.parse(readFileSync(join(here, "tokens.json"), "utf8"));

// 토큰 경로 → CSS 변수 이름. color.gray.100 → --color-gray-100
const varName = (path) => "--" + path.join("-");

const fmt = (t) => {
  const v = t.$value;
  if (typeof v === "string" && /^\{.+\}$/.test(v)) return `var(${varName(v.slice(1, -1).split("."))})`;
  if (t.$type === "fontFamily") return v.map((f) => (/\s/.test(f) || /^[A-Z]/.test(f) && f !== "sans-serif" ? `"${f}"` : f)).join(", ");
  if (t.$type === "cubicBezier") return `cubic-bezier(${v.join(", ")})`;
  return v;
};

// 토큰 모으기. theme.* 는 따로 처리
const flat = [];
const walk = (node, path) => {
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("$")) continue;
    if (v && typeof v === "object" && "$value" in v) flat.push([path.concat(k), v]);
    else if (v && typeof v === "object") walk(v, path.concat(k));
  }
};
const { theme, ...rest } = src;
walk(rest, []);

const line = ([p, t]) => `  ${varName(p)}: ${fmt(t)};${t.$description ? ` /* ${t.$description} */` : ""}`;
const themeBlock = (name) =>
  Object.entries(theme[name]).filter(([k]) => !k.startsWith("$")).map(([k, t]) => line([[k], t])).join("\n");

const css = `/* 자동 생성 파일. 직접 고치지 말고 tokens.json을 고친 뒤
   node design-system/tokens/build-tokens.mjs 를 실행하세요. */

:root {
${flat.map(line).join("\n")}
}

/* 역할 색: 기본은 어두운 지면 */
:root,
[data-theme="dark"] {
${themeBlock("dark")}
}

/* 반전된 흰 지면 (녹음 섹션 등) */
[data-theme="light"] {
${themeBlock("light")}
}
`;

writeFileSync(join(here, "tokens.css"), css);
console.log(`tokens.css: ${flat.length} tokens + theme dark/light`);
