const themes = ['default', 'dracula', 'solarized', 'nord'];
const aliases = { english: 'en', german: 'de', deutsch: 'de', french: 'fr', français: 'fr', albanian: 'sq', shqip: 'sq' };

const text = (value, type = 'text') => ({ type, text: String(value) });

function calculate(input) {
  if (!input || input.length > 160 || !/^[\d\s.+*/^()\-]+$/.test(input)) throw new Error('Use only numbers, parentheses, +, -, *, / and ^ (maximum 160 characters).');
  let pos = 0;
  let depth = 0;
  const skip = () => { while (/\s/.test(input[pos] || '') && pos < input.length) pos++; };
  const take = (symbol) => { skip(); if (input[pos] === symbol) { pos++; return true; } return false; };
  function expression() {
    let result = term();
    while (true) {
      if (take('+')) result += term();
      else if (take('-')) result -= term();
      else return result;
    }
  }
  function term() {
    let result = unary();
    while (true) {
      if (take('*')) result *= unary();
      else if (take('/')) {
        const divisor = unary();
        if (divisor === 0) throw new Error('Division by zero.');
        result /= divisor;
      } else return result;
    }
  }
  function unary() {
    if (take('+')) return unary();
    if (take('-')) return -unary();
    return power();
  }
  function power() {
    const base = primary();
    return take('^') ? base ** unary() : base;
  }
  function primary() {
    if (++depth > 40) throw new Error('Expression is too deeply nested.');
    try {
      if (take('(')) {
        const value = expression();
        if (!take(')')) throw new Error('Missing closing parenthesis.');
        return value;
      }
      skip();
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(input.slice(pos));
      if (!match) throw new Error('Expected a number.');
      pos += match[0].length;
      return Number(match[0]);
    } finally { depth--; }
  }
  const result = expression();
  skip();
  if (pos !== input.length) throw new Error(`Unexpected character at position ${pos + 1}.`);
  if (!Number.isFinite(result)) throw new Error('Result is outside the supported numeric range.');
  return Object.is(result, -0) ? 0 : result;
}

const simpleCommands = {
  about({ portfolio }) {
    return [text('ABOUT', 'heading'), text(portfolio.profile.bio), ...portfolio.about.map(part => text(`${part.before}${part.highlight}${part.after}`))];
  },
  whoami({ portfolio }) {
    const { name, title, location, availability } = portfolio.profile;
    return [text(name, 'heading'), text(`${title} · ${location}`), text(availability)];
  },
  experience({ portfolio }) {
    return [text('EXPERIENCE', 'heading'), ...portfolio.experience.flatMap(role => [text(`${role.title} · ${role.organization} (${[role.startDate, role.endDate].filter(Boolean).join('–')})`), text(`${role.location} — ${role.description}`, 'muted'), text(role.technologies.join(' / '), 'muted')])];
  },
  skills({ portfolio }) {
    return [text('SKILLS', 'heading'), ...portfolio.skills.map(group => text(`${group.symbol} ${group.category}: ${group.items.join(', ')}`)), text('Type skills-visual for a category chart.', 'muted')];
  },
  education({ portfolio }) {
    return [text('EDUCATION', 'heading'), ...portfolio.education.flatMap(item => [text(`${item.degree} · ${item.institution}`), text(`${item.period} · ${item.location} · ${item.note}`, 'muted')]), text('LANGUAGES', 'heading'), ...portfolio.languages.map(item => text(`${item.name} · ${item.level}`))];
  },
  contact({ portfolio }) {
    return [text('CONTACT', 'heading'), text(`${portfolio.profile.name} · ${portfolio.profile.location}`), { type: 'link', text: portfolio.profile.email, url: `mailto:${portfolio.profile.email}` }];
  },
  social({ portfolio }) {
    return [text('SOCIAL PROFILES', 'heading'), ...portfolio.socials.map(item => ({ type: 'link', text: item.label, url: item.url }))];
  },
};

export const commandNames = Object.freeze(['help', 'about', 'whoami', 'experience', 'skills', 'projects', 'education', 'contact', 'social', 'clear', 'history', 'theme', 'language', 'resume', 'snake', 'game', 'skills-visual', 'calc', 'matrix']);
export const themeNames = Object.freeze(themes);

/** Pure command parser. The UI owns side effects described by `effect` and renders entries as text nodes. */
export function runCommand(raw, { portfolio, history, theme, language }) {
  const [command = '', ...words] = raw.trim().split(/\s+/);
  const name = command.toLowerCase();
  const argument = words.join(' ');
  const locale = portfolio.terminalLocales[language];
  if (!name) return { entries: [] };

  if (name === 'help') {
    if (argument) {
      const key = argument.toLowerCase();
      return { entries: portfolio.terminalCommands[key]
        ? [text(`${key} — ${portfolio.terminalCommands[key]}`)]
        : [text(`No help entry for ${argument}. Type help for all commands.`, 'error')] };
    }
    return { entries: [text(locale.helpHeading, 'heading'), ...commandNames.map(key => text(`${key.padEnd(15)} ${portfolio.terminalCommands[key]}`))] };
  }
  if (name === 'calc') {
    try { return { entries: [text(`${argument} = ${calculate(argument)}`)] }; }
    catch (error) { return { entries: [text(`calc: ${error.message}`, 'error')] }; }
  }
  if (name === 'theme') {
    if (!argument) return { entries: [text(`Theme: ${theme}. Available: ${themes.join(', ')}.`)] };
    const choice = argument.toLowerCase();
    if (!themes.includes(choice)) return { entries: [text(`Unknown theme: ${argument}. Choose ${themes.join(', ')}.`, 'error')] };
    return { entries: [text(`Theme set to ${choice}.`)], effect: { type: 'theme', value: choice } };
  }
  if (name === 'language') {
    const locales = portfolio.terminalLocales;
    if (!argument) return { entries: [text(`Language: ${locales[language].name}. Available: ${Object.entries(locales).map(([code, value]) => `${code} (${value.name})`).join(', ')}.`)] };
    const choice = argument.toLowerCase();
    const code = locales[choice] ? choice : aliases[choice] || Object.keys(locales).find(key => locales[key].name.toLowerCase() === choice);
    if (!code || !locales[code]) return { entries: [text(`Unknown language: ${argument}. Choose en, de, fr or sq.`, 'error')] };
    return { entries: [text(`Language set to ${locales[code].name}. ${locales[code].greeting}`)], effect: { type: 'language', value: code } };
  }
  if (name === 'projects') {
    const selected = argument && portfolio.projects.find(project => [project.id, project.name].some(value => value.toLowerCase() === argument.toLowerCase()));
    if (argument && !selected) return { entries: [text(`Project not found: ${argument}. Type projects to browse all.`, 'error')] };
    return { entries: [text(selected ? `Opening ${selected.name}.` : 'Opening projects viewer.')], effect: { type: 'projects', value: selected?.id } };
  }
  if (name === 'history') {
    if (argument) return { entries: [text('history does not take arguments.', 'error')] };
    return { entries: history.length
      ? [text('COMMAND HISTORY', 'heading'), ...history.map((entry, index) => text(`${index + 1}  ${entry}`))]
      : [text('No commands yet.')] };
  }
  if (simpleCommands[name]) {
    if (argument) return { entries: [text(`${name} does not take arguments.`, 'error')] };
    return { entries: simpleCommands[name]({ portfolio }) };
  }
  const actions = {
    clear: { type: 'clear' }, resume: { type: 'resume' }, snake: { type: 'snake' }, game: { type: 'snake' },
    'skills-visual': { type: 'skills-visual' }, matrix: { type: 'matrix' },
  };
  if (actions[name]) {
    if (argument) return { entries: [text(`${name} does not take arguments.`, 'error')] };
    return { entries: ['clear', 'resume'].includes(name) ? [] : [text(name === 'matrix' ? 'Toggling matrix rain.' : `Opening ${name === 'skills-visual' ? 'skills chart' : 'Snake'}.`)], effect: actions[name] };
  }
  return { entries: [text(`${locale.unknown}: ${name}. Type help for available commands.`, 'error')] };
}
