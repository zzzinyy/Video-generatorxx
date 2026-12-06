import fs from "fs";
const files = ["server/aiDirector.ts", "server/propBuilder.ts", "server/scriptEnhancer.ts", "server/index.ts", "server/envStore.ts", "studio/components/StudioTabsPanel.tsx"];
for (const f of files) {
  let s = fs.readFileSync(f, "utf8");
  let s2 = s.replace(/`[^`]*`/g, "").replace(/'[^']*'/g, "").replace(/"[^"]*"/g, "");
  const openB = (s2.match(/\{/g) || []).length;
  const closeB = (s2.match(/\}/g) || []).length;
  const openP = (s2.match(/\(/g) || []).length;
  const closeP = (s2.match(/\)/g) || []).length;
  console.log(f, "{", openB, "}", closeB, "(", openP, ")", closeP, openB === closeB && openP === closeP ? "BALANCEADO" : "DESBALANCEADO");
}
