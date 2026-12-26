// Reads public data from GitHub. No key and no server: any browser may ask 60 times an hour.
export const USER = 'Perrodevs';
const API = 'https://api.github.com/',
  KEY = 'retroos.github',
  FRESH = 10 * 60 * 1000;

async function ask(path, accept) {
  let answer;
  try {
    answer = await fetch(API + path, accept ? { headers: { Accept: accept } } : {});
  } catch {
    throw new Error('Can’t reach GitHub. Check your connection.');
  }
  if (answer.ok) return accept ? answer.text() : answer.json();
  if (answer.status === 429 || answer.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(answer.headers.get('x-ratelimit-reset')) * 1000;
    throw new Error(
      'GitHub only answers 60 questions an hour.' +
        (reset ? ` Try again at ${new Date(reset).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.` : ' Try again later.'),
    );
  }
  throw Object.assign(new Error(`GitHub answered with an error (${answer.status}).`), { status: answer.status });
}

export function tidy(user, repos) {
  return {
    user: {
      login: user.login,
      name: user.name || user.login,
      bio: user.bio ?? '',
      avatar: user.avatar_url,
      blog: user.blog ?? '',
      followers: user.followers,
      following: user.following,
    },
    // Their own work only: no forks, and not the repository that holds the profile page.
    repos: repos
      .filter((r) => !r.fork && !r.private && r.name.toLowerCase() !== user.login.toLowerCase())
      .map((r) => ({
        name: r.name,
        about: r.description ?? '',
        language: r.language ?? '',
        stars: r.stargazers_count,
        forks: r.forks_count,
        pushed: r.pushed_at,
        license: r.license && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : '',
        page: /^https:\/\//.test(r.homepage ?? '')
          ? r.homepage
          : !r.has_pages
            ? ''
            : `https://${user.login.toLowerCase()}.github.io/` + (r.name.toLowerCase() === `${user.login.toLowerCase()}.github.io` ? '' : r.name + '/'),
      }))
      .sort((a, b) => b.pushed.localeCompare(a.pushed)),
  };
}

/** The profile and its repositories. If GitHub fails, the last copy we saw, with a warning. */
export async function profile(again) {
  let copy = null;
  try {
    copy = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* no storage */
  }
  if (copy && !again && Date.now() - copy.at < FRESH) return copy;
  try {
    const user = await ask(`users/${USER}`),
      repos = [];
    for (let page = 1; ; page++) {
      const some = await ask(`users/${USER}/repos?per_page=100&page=${page}`);
      repos.push(...some);
      if (some.length < 100) break;
    }
    copy = { at: Date.now(), ...tidy(user, repos) };
    try {
      localStorage.setItem(KEY, JSON.stringify(copy));
    } catch {
      /* no storage */
    }
    return copy;
  } catch (e) {
    if (copy) return { ...copy, warning: e.message };
    throw e;
  }
}

const seen = new Map();
/** Remembers each answer until the page is closed. */
function once(key, get) {
  if (!seen.has(key))
    seen.set(
      key,
      get().catch((e) => {
        seen.delete(key);
        throw e;
      }),
    );
  return seen.get(key);
}
const path = (p) => p.split('/').map(encodeURIComponent).join('/');
export const repoUrl = (name) => `https://github.com/${USER}/${name}`;
export const rawUrl = (name, file) => `https://raw.githubusercontent.com/${USER}/${name}/HEAD/${path(file)}`;
export const readme = (name) =>
  once(`readme ${name}`, () =>
    ask(`repos/${USER}/${name}/readme`, 'application/vnd.github.html').catch((e) => {
      if (e.status === 404) return '';
      throw e;
    }),
  );
export const tree = (name) =>
  once(`tree ${name}`, () => ask(`repos/${USER}/${name}/git/trees/HEAD?recursive=1`).then((t) => t.tree.filter((f) => f.type === 'blob')));
export const fileText = (name, file) =>
  once(`file ${name}/${file}`, async () => {
    const answer = await fetch(rawUrl(name, file)).catch(() => null);
    if (!answer?.ok) throw new Error('Can’t open this file right now.');
    return answer.text();
  });

/** What a folder shows: its folders first, then its files. */
export function folder(files, at) {
  const folders = new Set(),
    here = [];
  for (const f of files) {
    if (!f.path.startsWith(at)) continue;
    const rest = f.path.slice(at.length),
      cut = rest.indexOf('/');
    if (cut < 0) here.push({ name: rest, path: f.path, size: f.size });
    else folders.add(rest.slice(0, cut));
  }
  return [...[...folders].sort().map((name) => ({ name, path: `${at}${name}/`, folder: true })), ...here.sort((a, b) => a.name.localeCompare(b.name))];
}

export function ago(date, now = Date.now()) {
  const say = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' }),
    s = (new Date(date) - now) / 1000;
  for (const [unit, n] of [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ])
    if (-s >= n) return say.format(Math.round(s / n), unit);
  return 'just now';
}
