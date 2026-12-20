// Shared TextMate roles keep the palette consistent across language grammars.
export const syntaxPalettes = {
  light: {
    background: '#f5f5f5', foreground: '#343b48', comment: '#63717b',
    keyword: '#705b98', function: '#3d6592', type: '#356e69',
    string: '#4d7054', literal: '#75618f', operator: '#516986', punctuation: '#586575',
  },
  dark: {
    background: '#2b2b2b', foreground: '#d4dae4', comment: '#9ba6b1',
    keyword: '#bea9dc', function: '#a6c3e5', type: '#a6d1c9',
    string: '#b2cda9', literal: '#c6b5e2', operator: '#9fbad8', punctuation: '#bbc4d0',
  },
};

function makeTheme(mode) {
  const p = syntaxPalettes[mode];
  const rule = (scope, foreground, fontStyle = '') => ({ scope, settings: { foreground, fontStyle } });
  return {
    name: `larpnotes-${mode}`, type: mode,
    colors: { 'editor.background': p.background, 'editor.foreground': p.foreground },
    tokenColors: [
      rule(['comment', 'punctuation.definition.comment'], p.comment),
      rule(['keyword', 'storage', 'storage.type', 'storage.modifier'], p.keyword),
      rule(['entity.name.function', 'support.function', 'variable.function'], p.function),
      rule(['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.other.inherited-class'], p.type),
      rule(['string', 'punctuation.definition.string', 'markup.inline.raw'], p.string),
      rule(['constant', 'variable.language'], p.literal),
      rule(['variable', 'variable.parameter', 'support.variable'], p.foreground),
      rule(['variable.function'], p.function),
      rule(['variable.language'], p.literal),
      rule(['keyword.operator'], p.operator),
      rule(['punctuation'], p.punctuation),
      rule(['punctuation.definition.string'], p.string),
      rule(['punctuation.definition.comment'], p.comment),
      rule(['entity.name.tag', 'entity.name.section', 'markup.heading'], p.function),
      rule(['entity.other.attribute-name', 'meta.preprocessor', 'keyword.control.directive'], p.keyword),
      rule(['markup.inserted'], p.string),
      rule(['markup.deleted', 'markup.changed', 'invalid', 'invalid.illegal', 'invalid.deprecated'], p.literal),
      rule(['markup.bold'], p.foreground, 'bold'),
      rule(['markup.italic'], p.foreground, 'italic'),
    ],
  };
}

export const syntaxThemes = { light: makeTheme('light'), dark: makeTheme('dark') };
