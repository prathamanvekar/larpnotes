import { cp, mkdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve, sep } from "node:path";

const root = process.cwd();
const isolated = resolve(root, ".work", "independent-website");
if (!isolated.startsWith(root + sep))
  throw new Error("Verification must stay inside the workspace.");
await mkdir(isolated, { recursive: true });
// Copy only the website's own inputs. Never read, rename or copy knowledge/.
for (const name of [
  "src",
  "public",
  "astro.config.mjs",
  "tsconfig.json",
  "package.json",
]) {
  await cp(resolve(root, name), resolve(isolated, name), { recursive: true });
}
const result = spawnSync(
  process.execPath,
  [
    resolve(root, "node_modules/astro/bin/astro.mjs"),
    "build",
    "--root",
    isolated,
  ],
  { cwd: root, stdio: "inherit" },
);
if (result.status !== 0) process.exit(result.status ?? 1);
const html = await readFile(resolve(isolated, "dist/operating-systems/index.html"), "utf8");
const chapters = [...html.matchAll(/data-chapter=/g)].length;
const labs = [...html.matchAll(/data-lab=/g)].length;
const teachingLabs = [...html.matchAll(/data-teaching=/g)].length;
if (chapters !== 10 || labs !== 3 || teachingLabs !== 3)
  throw new Error(`Unexpected output: ${chapters} chapters, ${labs} labs.`);
const networkHtml = await readFile(resolve(isolated, "dist/computer-networks/index.html"), "utf8");
const networkChapters = [...networkHtml.matchAll(/data-chapter=/g)].length;
const networkFigures = [...networkHtml.matchAll(/class="diagram network-figure"/g)].length;
if (networkChapters !== 8 || networkFigures !== 4)
  throw new Error(`Unexpected network output: ${networkChapters} chapters, ${networkFigures} figures.`);
const oopHtml = await readFile(resolve(isolated, 'dist/object-oriented-programming/index.html'), 'utf8');
if ([...oopHtml.matchAll(/data-chapter=/g)].length !== 8 || [...oopHtml.matchAll(/data-motion="oop-/g)].length !== 7 || [...oopHtml.matchAll(/data-static-figure="oop-/g)].length !== 5)
  throw new Error('The independent OOP build must contain eight chapters and twelve teaching figures.');
const dbmsHtml = await readFile(resolve(isolated, 'dist/database-management-systems/index.html'), 'utf8');
if ([...dbmsHtml.matchAll(/data-chapter=/g)].length !== 9 || [...dbmsHtml.matchAll(/<figure\b[^>]*\bdata-db-figure=/g)].length !== 8)
  throw new Error('The independent DBMS build must contain nine chapters and eight teaching figures.');
const dsaHtml = await readFile(resolve(isolated, 'dist/data-structures-and-algorithms/index.html'), 'utf8');
if ([...dsaHtml.matchAll(/data-chapter=/g)].length !== 27 || [...dsaHtml.matchAll(/data-dsa=/g)].length !== 31) throw new Error('Expected 27 DSA chapters and 31 figures.');
console.log(
  "PASS: complete website built from isolated inputs, without a knowledge directory.",
);
