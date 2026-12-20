import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { syntaxThemes } from './src/themes/syntax.mjs';

// Only prose text nodes qualify. Preserve code, links and explicit math.
function complexityMath() {
  const bounds = /(?<![\w])([OΩΘ])\(((?:[^()\n]|\([^()\n]*\))+)\)/gu;
  const powers = { '²': '2', '³': '3', 'ⁿ': 'n', 'ᶜ': 'c', 'ᴱ': 'E' };
  function format(node) {
    if (node.children && !['link', 'heading', 'linkReference'].includes(node.type)) {
      node.children = node.children.flatMap(format);
    }
    if (node.type !== 'text') return node;
    const parts = [];
    let start = 0;
    for (const [raw, symbol, expression] of node.value.matchAll(bounds)) {
      if (!/^[a-zA-Z0-9αφ√·²³ⁿᶜᴱ +!,|()-]+$/u.test(expression)) continue;
      const pos = node.value.indexOf(raw, start);
      if (pos > start) parts.push({ type: 'text', value: node.value.slice(start, pos) });
      const body = expression.replace(/[²³ⁿᶜᴱ]/gu, c => '^{' + powers[c] + '}')
        .replace(/log|min/g, op => '\\' + op + ' ')
        .replace(/degree|capacity|rows|cols/g, w => '\\mathrm{' + w + '}')
        .replaceAll('√n', '\\sqrt{n}').replaceAll('·', '\\cdot ')
        .replaceAll('α', '\\alpha ').replaceAll('φ', '\\varphi ');
      const value = ({ O: 'O', Θ: '\\Theta', Ω: '\\Omega' })[symbol] + '(' + body + ')';
      parts.push({ type: 'inlineMath', value, data: { hName: 'code',
        hProperties: { className: ['language-math', 'math-inline'] },
        hChildren: [{ type: 'text', value }] } });
      start = pos + raw.length;
    }
    if (!parts.length) return node;
    if (start < node.value.length) parts.push({ type: 'text', value: node.value.slice(start) });
    return parts;
  }
  return format;
}
export default defineConfig({
  site: "https://larpnotes.pages.dev",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, complexityMath],
      rehypePlugins: [[rehypeKatex, { strict: "error", throwOnError: true }]],
    }),
    shikiConfig: { themes: syntaxThemes },
  },
});
