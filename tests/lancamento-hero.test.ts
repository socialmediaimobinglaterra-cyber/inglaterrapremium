import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeHeroSettings } from "../lib/lancamento-hero";
import { normalizeLancamentoContent, parseEditorialForm } from "../lib/lancamento-content";

test("existing launches receive photo-preserving defaults without changing editorial fields", () => {
  const content = normalizeLancamentoContent({ subtitulo: "Original", areasComuns: ["Academia"] });
  assert.equal(content.hero.overlay, 0);
  assert.equal(content.hero.alignment, "right");
  assert.equal(content.subtitulo, "Original");
  assert.deepEqual(content.areasComuns, ["Academia"]);
});
test("hero choices round-trip separately for desktop and mobile through the saved raw contract", () => {
  const form = new FormData();
  for (const [key,value] of Object.entries({hero_alignment:"left",hero_text_color:"light",hero_overlay:"18",hero_desktop_x:"25",hero_desktop_y:"35",hero_mobile_x:"80",hero_mobile_y:"60"}))form.set(key,value);
  const persisted=JSON.parse(JSON.stringify(parseEditorialForm(form)));
  assert.deepEqual(normalizeLancamentoContent(persisted).hero,{imageSource:"official",alignment:"left",textColor:"light",overlay:18,desktopX:25,desktopY:35,mobileX:80,mobileY:60});
});
test("invalid positions, styles and excessive overlay cannot reach hero styles", () => {
  assert.deepEqual(normalizeHeroSettings({alignment:"evil",textColor:"red",desktopX:-20,desktopY:200,mobileX:"NaN",mobileY:null,overlay:999}),{imageSource:"official",alignment:"right",textColor:"dark",desktopX:0,desktopY:100,mobileX:50,mobileY:50,overlay:60});
  assert.equal(normalizeHeroSettings({overlay:""}).overlay,0);
});
