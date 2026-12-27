export const CATEGORIES = ['Adventure', 'Movement', 'Make', 'Food', 'Mind', 'Technology', 'Nature', 'Culture', 'Connection', 'Everyday'];

// Plain Markdown is the source of truth. Never interpret its contents as HTML.
export function parseIdeas(markdown) {
  const sections = markdown.replace(/\r\n?/g, '\n').split(/^### /m).slice(1);
  const ids = new Set();
  const ideas = sections.map(section => {
    const lines = section.trim().split('\n');
    const title = lines.shift().trim();
    const field = name => lines.find(line => line.startsWith(`- ${name}: `))?.slice(name.length + 4).trim();
    const idea = { id: field('ID'), title, category: field('Category'), time: field('Time'), cost: field('Cost'), description: lines.find(line => line.trim() && !line.startsWith('- ') && !line.startsWith('>'))?.trim(), step: lines.find(line => line.startsWith('> Start small: '))?.slice(15).trim() };
    if (Object.values(idea).some(value => !value)) throw new Error(`“${title || 'Untitled idea'}” is missing a field. Check the format in ideas.md.`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(idea.id)) throw new Error(`“${title}” needs a lowercase ID with hyphens.`);
    if (ids.has(idea.id)) throw new Error(`Duplicate idea ID: ${idea.id}. Each ID must be unique.`);
    if (!CATEGORIES.includes(idea.category)) throw new Error(`Unknown category “${idea.category}” in “${title}”. Use one of the categories listed in ideas.md.`);
    ids.add(idea.id);
    return idea;
  });
  if (!ideas.length) throw new Error('No ideas found. Add an idea under a ### heading in ideas.md.');
  return ideas;
}

export function restoreState(raw, ideas) {
  const knownIds = new Set(ideas.map(idea => idea.id));
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set();
  return parsed.filter(entry => {
    if (!entry || !knownIds.has(entry.id) || seen.has(entry.id) || !['yes', 'no'].includes(entry.choice)) return false;
    seen.add(entry.id);
    return true;
  }).map(({ id, choice }) => ({ id, choice }));
}

export function pendingIdeas(ideas, history, category = 'all') {
  const reviewed = new Set(history.map(entry => entry.id));
  return ideas.filter(idea => !reviewed.has(idea.id) && (category === 'all' || idea.category === category));
}

export function savedIdeas(ideas, history) {
  const byId = new Map(ideas.map(idea => [idea.id, idea]));
  return history.filter(entry => entry.choice === 'yes').map(entry => byId.get(entry.id)).filter(Boolean);
}

export function exportMarkdown(ideas) {
  return '# My 2027\n\nA collection of things I’d like to do and learn.\n\n' + ideas.map(idea => `- [ ] **${idea.title}** — ${idea.category}\n  ${idea.description}\n  Start small: ${idea.step}\n`).join('\n');
}
