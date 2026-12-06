import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildFlatExplainerRichPlan } from "../server/flatExplainerDirector";
import { buildPropsForStyle } from "../server/propBuilder";
import { buildSocialCopyText, buildViralScript } from "../server/scriptEnhancer";
import { buildSocialCopyPackage } from "../src/utils/socialCopy";

async function main() {
  // 1. Check SFX audio assets + HyperFrames fonts exist
  for (const fontName of [
    "EBGaramond-400.woff2",
    "EBGaramond-700.woff2",
    "Inter-400.woff2",
    "Inter-700.woff2",
    "JetBrainsMono-400.woff2",
    "JetBrainsMono-700.woff2",
  ]) {
    const fontPath = path.resolve(process.cwd(), "public", "fonts", fontName);
    assert.ok(fs.existsSync(fontPath), `Missing HyperFrames font: ${fontPath}`);
  }
  for (const name of ["ambient_loop.wav", "pop.wav", "whoosh.wav"]) {
    const filePath = path.resolve(process.cwd(), "public", "sfx", name);
    assert.ok(fs.existsSync(filePath), `Missing SFX file: ${filePath}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 1000, `SFX file too small: ${name} (${stat.size}B)`);
    console.log(`SFX OK: ${name} (${stat.size} bytes)`);
  }

  // 2. Test buildFlatExplainerRichPlan across studio features (counters 0€, 40%, PROHIBIDO shake, expressions, magnifier, poll-card, summary, closing)
  const sampleSegments = [
    "Atención: prohíben circular sin etiqueta en Madrid a más de 20.000 coches desde este mes.",
    "Primero, el IVA pasa del 0% al 40% tras 12 meses mientras PSOE, PP y VOX chocan en el Congreso.",
    "Segundo, revisa el documento y los datos del mapa en Cataluña y Andalucía con la cifra real.",
    "Tercero, los barcos de carga mueven 7.000 toneladas por puerto y bajan el coste a 0€.",
    "Cuarto, llega una mejora y solución para millones de familias con ayudas de ahorro directo.",
    "Quinto, en resumen: precios claros, plazos reales y control en toda España.",
    "¿Tú qué opinas sobre esta medida? Te leo en comentarios.",
  ];
  const durations = sampleSegments.map(() => 3.5);
  const scenes = buildFlatExplainerRichPlan(sampleSegments, durations, "Prohibición de coches en Madrid");

  assert.equal(scenes.length, sampleSegments.length + 1, "Expected spoken scenes + closing card");

  const layoutsSeen = new Set(scenes.map((s) => s.layout));
  console.log("Layouts generated:", [...layoutsSeen]);
  assert.ok(layoutsSeen.has("poll-card"), "Expected interactive poll-card before closing");
  assert.ok(layoutsSeen.has("summary-grid"), "Expected summary-grid scene");
  assert.ok(layoutsSeen.has("closing-card"), "Expected closing-card scene");
  assert.ok(layoutsSeen.has("horizontal-compare"), "Expected horizontal-compare when multiple parties present");

  // Check poll-card placement right before closing-card
  assert.equal(scenes[scenes.length - 2].layout, "poll-card", "Poll card must appear right before closing");
  assert.deepEqual(scenes[scenes.length - 2].pollOptions, ["Sí", "No", "Depende"]);

  // Check PROHIBIDO stamp + impactShake + 0€ counter + alert/positive pawn moods + magnifier
  const firstScene = scenes[0];
  assert.equal(firstScene.impactShake, true, "Prohibition sentence should trigger impactShake");
  assert.ok(
    firstScene.objects?.some((o) => o.overlayBadge === "prohibited" && o.overlayText === "PROHIBIDO"),
    "Expected PROHIBIDO stamp on prohibition sentence"
  );
  assert.ok(
    firstScene.objects?.some((o) => o.kind.startsWith("pawn-") && o.mood === "alert"),
    "Expected alert pawn expression on crisis/prohibition sentence"
  );

  const zeroEuroScene = scenes[3];
  assert.ok(
    zeroEuroScene.cards?.some((c) => c.variant === "counter" && c.counterEnd === 0 && c.counterSuffix === " €"),
    "Expected 0 € counter card"
  );

  const positiveScene = scenes[4];
  assert.ok(
    positiveScene.objects?.some((o) => o.kind.startsWith("pawn-") && o.mood === "positive"),
    "Expected positive pawn expression on solution/help sentence"
  );

  const magScene = scenes[2];
  assert.equal(magScene.scanWithMagnifier, true, "Expected magnifier scan on document/map data sentence");

  // Summary card checks
  const summaryScene = scenes.find((s) => s.layout === "summary-grid");
  assert.ok(summaryScene, "Expected a summary-grid scene");
  assert.equal(summaryScene.summaryItems?.length, 4, "Summary must have exactly 4 items");
  const summaryIcons = new Set(summaryScene.summaryItems!.map((i) => i.icon));
  assert.equal(summaryIcons.size, 4, "All 4 summary items must have distinct icons");
  for (const item of summaryScene.summaryItems!) {
    assert.ok(!item.text.includes("..."), `Summary item has ellipsis: ${item.text}`);
    assert.ok(item.text.split(/\s+/).length <= 3, `Summary item exceeds 3 words: ${item.text}`);
  }
  console.log("Summary items verified:", summaryScene.summaryItems);

  // Closing card checks: full clean topic title
  const closingScene = scenes[scenes.length - 1];
  assert.equal(closingScene.layout, "closing-card");
  assert.ok(closingScene.headline.includes("Madrid"), `Closing headline should keep full clean topic, got: ${closingScene.headline}`);
  console.log("Closing verified:", closingScene.headline, "|", closingScene.sourcesLine);

  // No markdown & no "En Plata" anywhere
  const serialized = JSON.stringify(scenes);
  assert.ok(!/\*\*|##/.test(serialized), "Markdown leaked into scenes");
  assert.ok(!/en\s*plata/i.test(serialized), '"En Plata" leaked into scenes');

  // 3. Test Viral Script Enhancer (Concrete, zero filler clichés!)
  const spanishScript = await buildViralScript("subida de impuestos a los coches eléctricos", "flat-explainer");
  console.log("\nEnhanced Spanish script:\n", spanishScript);
  assert.ok(!/\*\*|#/.test(spanishScript), "Markdown present in Spanish viral script");
  assert.ok(!/contraste visual es claro|promete resultados r[aá]pidos/i.test(spanishScript), "Generic filler phrase leaked!");
  assert.ok(spanishScript.includes("?"), "Spanish viral script should end with a comment question");

  const robloxScript = await buildViralScript("misterio en el colegio abandonado con 20 jugadores", "roblox-story");
  console.log("\nEnhanced Roblox English script:\n", robloxScript);
  assert.ok(!/[áéíóúñ¿¡]/i.test(robloxScript), "Roblox script should be in English");
  assert.ok(robloxScript.toLowerCase().includes("comments"), "Roblox script should ask for comments");

  // 4. Test buildPropsForStyle + Social Copy Package & TXT generation
  const builtFlat = await buildPropsForStyle("flat-explainer", spanishScript, {
    durationMode: "auto",
  });
  const pkgEs = buildSocialCopyPackage(builtFlat.props, "flat-explainer", spanishScript);
  assert.equal(pkgEs.options.length, 3, "Expected 3 social copy options");
  assert.ok(!/sabes cu[aá]nto cuesta|lo que nadie te explic/i.test(pkgEs.topic), `Generic phrase leaked into topic: ${pkgEs.topic}`);
  assert.ok(/subida de impuestos|coches el[eé]ctricos/i.test(pkgEs.topic), `Expected real topic in pkgEs.topic, got: ${pkgEs.topic}`);

  const socialTxtEs = buildSocialCopyText(builtFlat.props, "flat-explainer", spanishScript);
  console.log("\nSocial Copy ES preview:\n", socialTxtEs.split("\n").slice(0, 14).join("\n"));
  for (const opt of pkgEs.options) {
    assert.ok(opt.combined.includes("\n"), "Option must combine title + newline + hashtags");
    assert.ok(socialTxtEs.includes(opt.combined), `TXT missing combined option ${opt.id}`);
  }

  console.log("\nALL TESTS PASSED!");
}

main().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
