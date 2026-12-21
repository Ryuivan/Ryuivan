// Fetches the numbers the metric cards show and writes assets/metrics.json.
// Counts may include private work (GitHub only exposes it as anonymous totals);
// names, messages and languages come from public repos only.
// Usage (from design/): node build/data.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const LOGIN = 'Ryuivan';
const gql = (query, vars = {}) => {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [k, v] of Object.entries(vars)) args.push('-F', `${k}=${v}`);
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 << 20 })).data;
};

const { user } = gql(`query($login:String!){ user(login:$login){
  repositories(ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false, first:100, orderBy:{field:PUSHED_AT, direction:DESC}){
    totalCount nodes{ name pushedAt stargazerCount }
  }
  contributionsCollection{
    totalCommitContributions totalPullRequestContributions restrictedContributionsCount
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } }
    commitContributionsByRepository(maxRepositories:100){
      contributions{ totalCount } repository{ isPrivate name owner{ login } primaryLanguage{ name color } }
    }
  }
}}`, { login: LOGIN });

const cc = user.contributionsCollection;
const weeks = cc.contributionCalendar.weeks.map(w => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
const days = cc.contributionCalendar.weeks.flatMap(w => w.contributionDays);

// Streaks: a day with zero contributions breaks the run. Today counting as
// zero doesn't break the current streak yet (the day isn't over).
let best = 0, run = 0;
for (const d of days) { run = d.contributionCount ? run + 1 : 0; best = Math.max(best, run); }
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount) current++;
  else if (i === days.length - 1) continue;
  else break;
}
const active = days.filter(d => d.contributionCount).length;
const weekday = [0, 0, 0, 0, 0, 0, 0];
for (const d of days) weekday[d.weekday] += d.contributionCount;
const busiest = days.reduce((a, d) => (d.contributionCount > a.contributionCount ? d : a));

// All-time, per calendar year since the account was created.
const { user: acct } = gql(`query($login:String!){ user(login:$login){
  id createdAt
  prs:pullRequests{ totalCount } merged:pullRequests(states:MERGED){ totalCount }
} }`, { login: LOGIN });
const years = [];
for (let y = new Date(acct.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++) {
  const { user: u } = gql(`query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
    contributionsCollection(from:$from, to:$to){ contributionCalendar{ totalContributions } }
  } }`, { login: LOGIN, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` });
  years.push({ year: y, total: u.contributionsCollection.contributionCalendar.totalContributions });
}

// Commit hours (UTC+7), commit count and languages from the default branch of
// every repo the token can read, public and private. Only timestamps, counts and
// language names are kept, never repo names or messages.
const TZ = 7, since = new Date(Date.now() - 365 * 864e5).toISOString();
const hours = Array.from({ length: 7 }, () => new Array(24).fill(0));
const targets = new Map(cc.commitContributionsByRepository.map(r => [`${r.repository.owner.login}/${r.repository.name}`, r.repository]));
let privateRepos = 0;
for (let after = null; ;) {
  const { viewer } = gql(`query($after:String){ viewer{ repositories(first:100, after:$after, privacy:PRIVATE,
    affiliations:[OWNER, COLLABORATOR, ORGANIZATION_MEMBER], ownerAffiliations:[OWNER, COLLABORATOR, ORGANIZATION_MEMBER]){
    pageInfo{ hasNextPage endCursor } nodes{ name owner{ login } primaryLanguage{ name color } } } } }`, after ? { after } : {});
  for (const r of viewer.repositories.nodes) { targets.set(`${r.owner.login}/${r.name}`, r); privateRepos++; }
  if (!viewer.repositories.pageInfo.hasNextPage) break;
  after = viewer.repositories.pageInfo.endCursor;
}
let hourCommits = 0;
const lang = new Map();
for (const r of targets.values()) {
  let after = null, repoCommits = 0;
  do {
    const { repository: repo } = gql(`query($owner:String!,$name:String!,$author:ID!,$since:GitTimestamp!,$after:String){
      repository(owner:$owner, name:$name){ defaultBranchRef{ target{ ... on Commit{
        history(first:100, after:$after, since:$since, author:{id:$author}){ pageInfo{ hasNextPage endCursor } nodes{ authoredDate } }
      } } } } }`, { owner: r.owner.login, name: r.name, author: acct.id, since, ...(after ? { after } : {}) });
    const h = repo?.defaultBranchRef?.target?.history;
    if (!h) break;
    for (const c of h.nodes) {
      const t = new Date(new Date(c.authoredDate).getTime() + TZ * 36e5);
      hours[t.getUTCDay()][t.getUTCHours()]++; hourCommits++; repoCommits++;
    }
    after = h.pageInfo.hasNextPage ? h.pageInfo.endCursor : null;
  } while (after);
  if (repoCommits && r.primaryLanguage) {
    const { name, color } = r.primaryLanguage;
    const e = lang.get(name) ?? { name, color, commits: 0 };
    e.commits += repoCommits;
    lang.set(name, e);
  }
}

// Languages weighted by the commits counted above (each repo's primary language).
const langTotal = [...lang.values()].reduce((s, l) => s + l.commits, 0);
const languages = [...lang.values()].sort((a, b) => b.commits - a.commits)
  .map(l => ({ ...l, pct: Math.round((l.commits / langTotal) * 1000) / 10 }));

console.error(`hours: ${hourCommits} commits from ${targets.size} repos (${privateRepos} private)`);
const latest = user.repositories.nodes[0];
const out = {
  generatedAt: new Date().toISOString(),
  total: cc.contributionCalendar.totalContributions,
  commits: hourCommits,
  pullRequests: cc.totalPullRequestContributions,
  publicRepos: user.repositories.totalCount,
  stars: user.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0),
  activeDays: active, totalDays: days.length,
  streak: { current, best },
  busiestDay: { date: busiest.date, count: busiest.contributionCount },
  weeks, weekday, languages, years, hours,
  allTime: years.reduce((s, y) => s + y.total, 0),
  since: acct.createdAt,
  prsAllTime: acct.prs.totalCount, prsMerged: acct.merged.totalCount,
  latestPush: { repo: latest.name, at: latest.pushedAt },
};
fs.writeFileSync('assets/metrics.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ...out, weeks: out.weeks.length + ' weeks' }, null, 1));
