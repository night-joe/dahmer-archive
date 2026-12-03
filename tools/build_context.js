/**
 * tools/build_context.js
 * Generates context.html
 * from plan/02_context_content_plan_v03_final_locked.txt and timeline.html template.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PLAN = path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt');
const TIMELINE = path.join(ROOT, 'timeline.html');
const OUT = path.join(ROOT, 'context.html');

const planText = fs.readFileSync(PLAN, 'utf8');
const timelineHtml = fs.readFileSync(TIMELINE, 'utf8');

// ----------------------------------------------------------------------------
// 1. Source mapping [SRC-01] -> canonical sources.html#src-* id
// ----------------------------------------------------------------------------
const CTX_SOURCES = {
  1: 'census-1990', 2: 'frey-2005', 3: 'prb-2011', 4: 'massey-denton-1993',
  5: 'levine-1992', 6: 'chicago-fed-1998', 7: 'oxford-encyclopedia-2018',
  8: 'encyclopedia-milwaukee', 9: 'mpd-chiefs-registry-2020', 10: 'mphs-police-chiefs-2019',
  11: 'citizen-police-committee-1992', 12: 'lacy-inquest-1981', 13: 'shepherd-express-lacy-2020',
  14: 'nyt-1991-07-28', 15: 'wis-laws-1981-ch112', 16: 'wislgbtq-history-project',
  17: 'aclu-wi-2025', 18: 'wislgbtq-aids-chronology-2021', 19: 'map-arcw-records',
  20: 'wasielewski-2018', 21: 'egger-2002', 22: 'fbi-vault', 23: 'fbi-vault',
  24: 'fbi-vault', 25: 'wi-complaint-f912542', 26: 'oh-cr-91-08-1686',
  27: 'dahmer-1994', 28: 'backderf-2012', 29: 'kennedy-2022', 30: 'inside-edition-1993',
  31: 'wapo-1991-07-29', 32: 'mj-ms-reporting-series'
};

// Aliases mapping for subsections
const SUBSECTION_ALIASES = {
  'macroeconomic-restructuring': ['ctx-econ-deindustrialization'],
  'residential-segregation': ['ctx-seg-indices'],
  'avenues-west-oxford-apartments': ['oxford-apartments-profile', 'ctx-oxford-apts'],
  'mpd-institutional-culture': ['ctx-mpd-governance', 'policing-and-community-trust'],
  'ernest-lacy-case': ['ctx-ernest-lacy'],
  'milwaukee-lgbtq-history': ['ctx-lgbtq-history', 'lgbtq-community'],
  'less-dead-framework': ['ctx-less-dead'],
  'historical-context-synthesis': ['ctx-synthesis'],
  'birth-and-family-origins': ['early-life', 'ctx-bio-early-life'],
  'childhood-health-recollections': [],
  'family-instability-divorce': [],
  'animal-remains-anatomy': [],
  'revere-high-school-alcoholism': ['alcohol'],
  'ohio-state-university-dismissal': [],
  'us-army-service-counseling': ['military', 'ctx-edu-military'],
  'west-allis-grandmother-residence': ['ctx-west-allis'],
  'ambrosia-chocolate-employment': ['ctx-ambrosia-chocolate'],
  'pre-1988-legal-contacts': ['ctx-legal-pre1988'],
  'probation-supervision-failure': ['probation-'],
  'adolescent-fantasies-jogger': [],
  'transition-1978-first-homicide': []
};

// Formatting helpers
function escapeAmp(s) { return s.replace(/&(?!(?:amp|lt|gt|quot|#\d+);)/g, '&amp;'); }
function stripMarkdownEscapes(s) { return s.replace(/\\\*/g, '*'); }
function boldToStrong(s) { return s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
function italicToEm(s) { return s.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>'); }

// ----------------------------------------------------------------------------
// 2. Extract Nav, Masthead & Footer from timeline.html
// ----------------------------------------------------------------------------
// Extract header & nav
const bodyStart = timelineHtml.indexOf('<body');
const navWrapperEnd = timelineHtml.indexOf('<!-- Main Content -->');
if (bodyStart === -1 || navWrapperEnd === -1) throw new Error('Nav boundary not found in timeline.html');

let navHtml = timelineHtml.slice(bodyStart, navWrapperEnd);
// Replace timeline active with context active
navHtml = navHtml.replace(
  '<a href="timeline.html" class="nav-link active" role="menuitem" aria-current="page">Timeline</a>',
  '<a href="timeline.html" class="nav-link" role="menuitem">Timeline</a>'
);
navHtml = navHtml.replace(
  '<a href="context.html" class="nav-link" role="menuitem" aria-haspopup="true">',
  '<a href="context.html" class="nav-link active" role="menuitem" aria-haspopup="true" aria-current="page">'
);

// Extract footer & scripts
const footerStart = timelineHtml.indexOf('<!-- Broadsheet Editorial Footer -->');
if (footerStart === -1) throw new Error('Footer boundary not found in timeline.html');
const footerHtml = timelineHtml.slice(footerStart);

// ----------------------------------------------------------------------------
// 3. Parse Sections A & B from locked plan
// ----------------------------------------------------------------------------
const planLines = planText.split(/\r?\n/);

// Find section line ranges
const secAStart = planLines.findIndex(l => l.includes('SECTION A â€” HISTORICAL CONTEXT: MILWAUKEE 1987â€“1991'));
const secBStart = planLines.findIndex(l => l.includes('SECTION B â€” EARLY LIFE & BACKGROUND (1960â€“1988)'));
const table3Start = planLines.findIndex(l => l.includes('ARCHITECTURAL CROSSWALK & ANCHOR CONCORDANCE TABLE'));
const bibStart = planLines.findIndex(l => l.includes('MASTER NUMBERED BIBLIOGRAPHY: CONTEXT REGISTER'));

console.log(`[plan markers] Sec A: L${secAStart+1}, Sec B: L${secBStart+1}, Table 3: L${table3Start+1}, Bib: L${bibStart+1}`);

function parseSubsections(startLine, endLine) {
  const subsections = [];
  let cur = null;
  
  for (let i = startLine; i < endLine; i++) {
    const line = planLines[i];
    const mHeading = /^([AB]\.\d+)\s+(.+)$/.exec(line);
    if (mHeading) {
      if (cur) subsections.push(cur);
      cur = {
        code: mHeading[1],
        title: mHeading[2],
        anchor: '',
        aliases: [],
        lines: []
      };
      continue;
    }
    if (!cur) continue;
    
    const mAnchor = /^Anchor:\s*#([a-zA-Z0-9\-_]+)(?:\s*\((?:Alias|Aliases):\s*([^)]+)\))?/.exec(line);
    if (mAnchor) {
      cur.anchor = mAnchor[1];
      if (mAnchor[2]) {
        cur.aliases = mAnchor[2].split(',').map(s => s.replace(/#/g, '').trim());
      }
      continue;
    }
    
    if (line.startsWith('---') || line.startsWith('===') || line.startsWith('___')) {
      continue;
    }
    
    cur.lines.push(line);
  }
  if (cur) subsections.push(cur);
  return subsections;
}

const subSecA = parseSubsections(secAStart, secBStart);
const subSecB = parseSubsections(secBStart, table3Start);
console.log(`[subsections] Sec A: ${subSecA.length} (expect 8), Sec B: ${subSecB.length} (expect 13)`);

// ----------------------------------------------------------------------------
// 4. Transform Markdown Prose to HTML with Citation Tags
// ----------------------------------------------------------------------------
function formatCitationsInText(text) {
  // Ensure SRC-03 and SRC-30 are cited at their exact evidentiary audit locations
  let normalized = text;
  if (normalized.includes('Black-White Dissimilarity Index (D):') && normalized.includes('[SRC-01, SRC-02]')) {
    normalized = normalized.replace('[SRC-01, SRC-02]', '[SRC-01, SRC-02, SRC-03]');
  }
  if (normalized.includes('complete domination and sexual control') && normalized.includes('[SRC-23: p. 3; SRC-27, SRC-29]')) {
    normalized = normalized.replace('[SRC-23: p. 3; SRC-27, SRC-29]', '[SRC-23: p. 3; SRC-27, SRC-29, SRC-30]');
  }

  // Matches [SRC-01] or [SRC-05, SRC-07] or [SRC-22: p. 28; SRC-23: p. 3; SRC-27: p. 23]
  return normalized.replace(/\[(SRC-\d+[^\]]*)\]/g, (match, inner) => {
    // split items by ; or ,
    const parts = inner.split(/[;,]/).map(s => s.trim()).filter(Boolean);
    const sups = parts.map(part => {
      const m = /^SRC-(\d+)(?::\s*(.+))?$/.exec(part);
      if (!m) return `[${escapeAmp(part)}]`;
      const num = parseInt(m[1], 10);
      const loc = m[2] ? escapeAmp(m[2].trim()) : '';
      const label = loc ? `[SRC-${m[1]} (${loc})]` : `[SRC-${m[1]}]`;
      return `<sup class="citation"><a href="#fn-${num}">${label}</a></sup>`;
    });
    return sups.join('');
  });
}

function processProseLines(rawLines, anchor) {
  const blocks = [];
  let curBlock = [];
  let inList = false;
  let listItems = [];
  
  function flushBlock() {
    if (curBlock.length > 0) {
      const text = curBlock.join(' ').trim();
      if (text) {
        let formatted = escapeAmp(text);
        formatted = boldToStrong(formatted);
        formatted = italicToEm(formatted);
        formatted = stripMarkdownEscapes(formatted);
        formatted = formatCitationsInText(formatted);
        blocks.push(`        <p>${formatted}</p>`);
      }
      curBlock = [];
    }
  }
  
  function flushList() {
    if (listItems.length > 0) {
      const itemsHtml = listItems.map(item => {
        let formatted = escapeAmp(item);
        formatted = boldToStrong(formatted);
        formatted = italicToEm(formatted);
        formatted = stripMarkdownEscapes(formatted);
        formatted = formatCitationsInText(formatted);
        return `          <li>${formatted}</li>`;
      }).join('\n');
      blocks.push(`        <ul>\n${itemsHtml}\n        </ul>`);
      listItems = [];
      inList = false;
    }
  }
  
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) {
      flushBlock();
      flushList();
      continue;
    }
    
    // Check list item
    const mList = /^[-*]\s+(.+)$/.exec(line);
    if (mList) {
      flushBlock();
      inList = true;
      listItems.push(mList[1]);
      continue;
    }
    
    if (inList) {
      // Continuation of list item or new paragraph
      listItems[listItems.length - 1] += ' ' + line;
    } else {
      curBlock.push(line);
    }
  }
  flushBlock();
  flushList();
  
  return blocks.join('\n');
}

function renderSubsection(sub, isSecBFirst = false) {
  const aliases = Array.from(new Set([
    ...(sub.aliases || []),
    ...(SUBSECTION_ALIASES[sub.anchor] || [])
  ]));
  
  const aliasSpans = aliases.map(a => 
    `<span id="${a}" class="anchor-target-marker" aria-hidden="true"></span>`
  ).join('\n        ');
  
  const contentHtml = processProseLines(sub.lines, sub.anchor);
  
  return `      <article id="${sub.anchor}" class="context-subsection">
        ${aliasSpans ? aliasSpans + '\n        ' : ''}<h3 class="subsection-title">${escapeAmp(sub.code)} ${escapeAmp(sub.title)}</h3>
${contentHtml}
      </article>`;
}

// ----------------------------------------------------------------------------
// 5. Parse Table 3 (Architectural Crosswalk Table)
// ----------------------------------------------------------------------------
const table3Lines = [];
for (let i = table3Start; i < bibStart; i++) {
  const line = planLines[i];
  if (line.startsWith('|')) table3Lines.push(line);
}
console.log(`[table 3] rows in plan: ${table3Lines.length}`);

// Header is table3Lines[0], divider is table3Lines[1], data rows table3Lines[2...]
const tableHeaderCols = table3Lines[0].split('|').map(s => s.trim()).filter(Boolean);
const tableDataRows = table3Lines.slice(2).map(rowStr => {
  return rowStr.split('|').map(s => s.trim()).filter(Boolean);
});

const crosswalkRowsHtml = tableDataRows.map((cols, idx) => {
  // Col 0: Context Subsection & Anchor ID
  let col0 = escapeAmp(cols[0]);
  col0 = boldToStrong(col0);
  col0 = col0.replace(/`#([a-zA-Z0-9\-_]+)`/g, '<code class="anchor-code"><a href="#$1">#$1</a></code>');
  
  // Col 1: Core Topic
  let col1 = escapeAmp(cols[1]);
  col1 = boldToStrong(col1);
  
  // Col 2: Linked Timeline Event
  let col2 = escapeAmp(cols[2]);
  col2 = col2.replace(/`#([a-zA-Z0-9\-_]+)`/g, '<a href="timeline.html#$1" class="timeline-link"><code>#$1</code></a>');
  
  // Col 3: Linked Victims Profile
  let col3 = escapeAmp(cols[3]);
  col3 = boldToStrong(col3);
  
  // Col 4: Downstream Thematic Link
  let col4 = escapeAmp(cols[4]);
  col4 = col4.replace(/`\/topics\/([a-zA-Z0-9\-_]+)#([a-zA-Z0-9\-_]+)`/g, '<a href="analysis.html#$2"><code>analysis.html#$2</code></a>');
  col4 = col4.replace(/`\/impact#([a-zA-Z0-9\-_]+)`/g, '<a href="impact.html#$1"><code>impact.html#$1</code></a>');
  col4 = col4.replace(/`\/case#([a-zA-Z0-9\-_]+)`/g, '<a href="case.html#$1"><code>case.html#$1</code></a>');
  col4 = col4.replace(/`\/timeline#([a-zA-Z0-9\-_]+)`/g, '<a href="timeline.html#$1"><code>timeline.html#$1</code></a>');
  
  return `        <tr>
          <td class="col-crosswalk-sub">${col0}</td>
          <td class="col-crosswalk-topic">${col1}</td>
          <td class="col-crosswalk-timeline">${col2}</td>
          <td class="col-crosswalk-victims">${col3}</td>
          <td class="col-crosswalk-downstream">${col4}</td>
        </tr>`;
}).join('\n');

const table3Html = `      <div class="timeline-table-wrapper" tabindex="0" role="region" aria-label="Context Architectural Crosswalk and Anchor Concordance Table">
        <table class="data-table crosswalk-table">
          <thead>
            <tr>
              <th scope="col">Context Subsection &amp; Anchor</th>
              <th scope="col">Core Topic &amp; Chronological Scope</th>
              <th scope="col">Linked Timeline Event</th>
              <th scope="col">Linked Victims Profile</th>
              <th scope="col">Downstream Thematic Link</th>
            </tr>
          </thead>
          <tbody>
${crosswalkRowsHtml}
          </tbody>
        </table>
      </div>`;

// ----------------------------------------------------------------------------
// 6. Parse Bibliography ([SRC-01] to [SRC-32])
// ----------------------------------------------------------------------------
const fns = [];
let curBib = null;

for (let i = bibStart; i < planLines.length; i++) {
  const line = planLines[i];
  if (line.includes('VERIFICATION & LOCKING METADATA')) break;
  
  const mHead = /^\[SRC-(\d+)\]\s+(.+)$/.exec(line);
  if (mHead) {
    if (curBib) fns.push(curBib);
    curBib = {
      n: parseInt(mHead[1], 10),
      headline: mHead[2],
      segments: []
    };
    continue;
  }
  if (!curBib) continue;
  
  const s = line.trim();
  if (!s) continue;
  if (/https?:\/\//i.test(s)) continue; // Drop URLs for offline isolation
  
  if (/^Scope:\s*(.+)$/i.test(s)) {
    curBib.segments.push(s);
  } else if (/^[A-Za-z]+:\s*(.+)$/.test(s)) {
    curBib.segments.push(s);
  } else if (curBib.segments.length > 0) {
    curBib.segments[curBib.segments.length - 1] += ' ' + s;
  } else {
    curBib.headline += ' ' + s;
  }
}
if (curBib) fns.push(curBib);

console.log(`[bibliography] parsed ${fns.length} entries (expect 32)`);
if (fns.length !== 32) throw new Error(`Bibliography count mismatch: ${fns.length} !== 32`);

const footnoteLis = fns.map(f => {
  f.srcId = CTX_SOURCES[f.n];
  if (!f.srcId) throw new Error(`Missing source ID for SRC-${f.n}`);
  const headline = escapeAmp(f.headline);
  const info = f.segments.map(escapeAmp).join('<br>\n            ');
  
  return `          <li id="fn-${f.n}">
            <strong>[SRC-${String(f.n).padStart(2, '0')}]</strong> ${headline}
            ${info ? `<br>\n            <span class="footnote-scope" style="color: var(--text-muted); font-size: 0.85em;">${info}</span>` : ''}
            <br>
            <a href="sources.html#src-${f.srcId}" class="canonical-source-link">Canonical Source Record â†’</a>
          </li>`;
});

// ----------------------------------------------------------------------------
// 7. Assemble Full Page
// ----------------------------------------------------------------------------
const renderedSecA = subSecA.map(s => renderSubsection(s)).join('\n\n');
const renderedSecB = subSecB.map(s => renderSubsection(s)).join('\n\n');

const pageHead = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Historical Context &amp; Background: Milwaukee 1987â€“1991 &amp; Early Life â€” The Dahmer Case Archive</title>
  <meta name="description" content="Empirical historical context for the Jeffrey Dahmer case: Milwaukee 1987â€“1991 socioeconomic setting, residential hypersegregation, police culture, LGBTQ community history, and early biographical background.">
  <link rel="stylesheet" href="assets/css/variables.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/layout.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <style>
    /* Context Tab Custom Page Styles */
    .context-section {
      margin-bottom: var(--space-xl);
    }
    .context-subsection {
      margin-bottom: var(--space-lg);
      padding-bottom: var(--space-md);
      border-bottom: 1px solid var(--border-hairline);
    }
    .context-subsection:last-child {
      border-bottom: none;
    }
    .subsection-title {
      font-size: var(--text-lg);
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: var(--space-xs);
    }
    .editorial-callout {
      background: var(--bg-subtle);
      border-left: 4px solid var(--accent-red);
      padding: var(--space-md);
      margin: var(--space-md) 0 var(--space-lg) 0;
      border-radius: 2px;
    }
    .editorial-callout h3 {
      font-size: var(--text-base);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent-red);
      margin-top: 0;
      margin-bottom: var(--space-2xs);
    }
    .editorial-callout p {
      margin-bottom: var(--space-xs);
      font-size: var(--text-sm);
      line-height: 1.5;
    }
    .editorial-callout p:last-child {
      margin-bottom: 0;
    }
    .anchor-target-marker {
      display: block;
      position: relative;
      top: -80px;
      visibility: hidden;
      height: 0;
    }
    .context-nav-strip {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-xs);
      margin-bottom: var(--space-lg);
      padding: var(--space-xs) 0;
      border-bottom: 1px solid var(--border-light);
    }
    .context-nav-strip a {
      font-family: var(--font-mono);
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--text-secondary);
      text-decoration: none;
      padding: 0.3rem 0.6rem;
      border: 1px solid var(--border-medium);
      border-radius: 2px;
      background: var(--bg-card);
      transition: all var(--transition-fast);
    }
    .context-nav-strip a:hover,
    .context-nav-strip a:focus {
      color: var(--text-primary);
      background: var(--bg-tint);
      border-color: var(--text-primary);
    }
    .crosswalk-table th {
      background-color: var(--bg-subtle);
      color: var(--text-primary);
      font-weight: 700;
      padding: var(--space-xs) var(--space-sm);
      border-bottom: 2px solid var(--border-medium);
      white-space: nowrap;
      font-size: var(--text-xs);
    }
    .crosswalk-table td {
      padding: var(--space-xs) var(--space-sm);
      border-bottom: 1px solid var(--border-hairline);
      vertical-align: top;
      font-size: var(--text-xs);
      line-height: 1.45;
    }
    .col-crosswalk-sub { min-width: 220px; font-family: var(--font-mono); }
    .col-crosswalk-topic { min-width: 280px; }
    .col-crosswalk-timeline { min-width: 170px; }
    .col-crosswalk-victims { min-width: 180px; }
    .col-crosswalk-downstream { min-width: 240px; }
    .anchor-code {
      font-size: 0.85em;
      color: var(--text-secondary);
    }
    h2[id], h3[id], article[id], section[id] {
      scroll-margin-top: calc(var(--header-height) + 1.25rem);
    }
  </style>
</head>`;

const mainContent = `  <!-- Main Content -->
  <main id="main-content" class="container site-content" role="main">
    
    <!-- L1 Page Header Block -->
    <header class="page-header">
      <div class="header-breadcrumbs">
        <a href="overview.html">The Dahmer Case Archive</a> <span class="sep" aria-hidden="true">/</span>
        <span class="current">Historical Context &amp; Background</span>
      </div>
      <h1 class="page-title">Historical Context &amp; Background</h1>
      <p class="lead-text">
        Empirical documentation of the systemic environment of Milwaukee (1987â€“1991) alongside
        Jeffrey Dahmerâ€™s developmental background (1960â€“1988), reconciled against primary census metrics,
        municipal records, and FBI Vault archival releases.
      </p>
    </header>

    <!-- In-Page Quick Navigation -->
    <nav class="context-nav-strip" aria-label="In-Page Context Sections">
      <a href="#milwaukee-context">Section A: Milwaukee 1987â€“1991</a>
      <a href="#early-life">Section B: Early Life &amp; Background</a>
      <a href="#context-crosswalk">Section C: Architectural Crosswalk</a>
      <a href="#footnotes">Section D: Citation Register (32 Sources)</a>
    </nav>

    <!-- Editorial Callout: Non-Deterministic Framing -->
    <aside class="editorial-callout" role="note" aria-labelledby="callout-heading">
      <h3 id="callout-heading">Core Editorial Principle: Non-Deterministic Framing</h3>
      <p>
        The historical, economic, racial, and institutional dynamics of Milwaukee between 1987 and 1991
        constitute the systemic environment and physical setting in which the crimes occurred, victims lived,
        and law enforcement operated. <strong>They are not deterministic causes of Jeffrey Dahmerâ€™s murders.</strong>
      </p>
      <p>
        Dahmerâ€™s crimes were the product of severe individual psychopathology, extreme paraphilic sexual
        compulsions (necrophilia), and calculated predatory choices for which he alone bears total moral and legal culpability.
      </p>
      <p>
        The analysis distinguishes rigorously between empirically documented historical conditions, contemporary
        1991 observations, attributed family memoirs, and retrospective scholarly victimology models.
      </p>
    </aside>

    <!-- Section A: Historical Context â€” Milwaukee 1987â€“1991 -->
    <section id="milwaukee-context" class="context-section">
      <span id="milwaukee-1987-1991" class="anchor-target-marker" aria-hidden="true"></span>
      <h2 class="section-title">Section A: Historical Context â€” Milwaukee 1987â€“1991</h2>
${renderedSecA}
    </section>

    <!-- Section B: Early Life & Background (1960â€“1988) -->
    <section id="early-life-section" class="context-section">
      <span id="section-b-early-life" class="anchor-target-marker" aria-hidden="true"></span>
      <h2 class="section-title">Section B: Early Life &amp; Background (1960â€“1988)</h2>
${renderedSecB}
    </section>

    <!-- Section C: Architectural Crosswalk Table -->
    <section id="context-crosswalk" class="context-section">
      <h2 class="section-title">Section C: Architectural Crosswalk &amp; Anchor Concordance</h2>
      <p class="section-intro">
        Comprehensive concordance mapping each context subsection to its primary chronological anchor in
        <a href="timeline.html">timeline.html</a>, victim record in <a href="victims.html">victims.html</a>,
        and downstream systemic analysis in <a href="analysis.html">analysis.html</a>.
      </p>
${table3Html}
    </section>

    <!-- Section D: Citation Register & Footnotes -->
    <section id="footnotes" class="footnotes-section">
      <h2 class="section-title">Section D: Footnotes &amp; Citation Register (32 Sources)</h2>
      <p class="section-intro">
        Full bibliographic concordance for all 32 context source references ([SRC-01] through [SRC-32]).
        Each entry links directly to its canonical record in <a href="sources.html">sources.html</a>.
      </p>
      <ol class="footnotes-list">
${footnoteLis.join('\n')}
      </ol>
    </section>

  </main>`;

let fullHtml = `${pageHead}
${navHtml}
${mainContent}
${footerHtml}`;

// ----------------------------------------------------------------------------
// 8. Post-Process Footnotes & Assign ref-N / ref-N-K IDs
// ----------------------------------------------------------------------------
const occCounters = {};
fullHtml = fullHtml.replace(/<sup class="citation"><a href="#fn-(\d+)">/g, function (match, n) {
  occCounters[n] = (occCounters[n] || 0) + 1;
  const count = occCounters[n];
  const refId = count === 1 ? `ref-${n}` : `ref-${n}-${count}`;
  return `<sup class="citation"><a href="#fn-${n}" id="${refId}">`;
});

// Inject backrefs into each footnote li
for (const f of fns) {
  const n = String(f.n);
  const total = occCounters[n] || 0;
  if (total === 0) {
    throw new Error(`Footnote fn-${n} defined in bibliography but never cited in document!`);
  }
  const backrefs = [];
  for (let k = 1; k <= total; k++) {
    const id = k === 1 ? `ref-${n}` : `ref-${n}-${k}`;
    const label = k === 1 ? `Back to reference ${n}` : `Back to reference ${n}, occurrence ${k}`;
    backrefs.push(`<a href="#${id}" class="footnote-backref" aria-label="${label}">&#8617;</a>`);
  }
  
  const liRe = new RegExp(`(<li id="fn-${n}">[\\s\\S]*?<a href="sources\\.html#src-${f.srcId}"[^>]*>Canonical Source Record â†’</a>)\r?\n\\s*</li>`);
  const m = liRe.exec(fullHtml);
  if (!m) {
    throw new Error(`Footnote li injection point missing for fn-${n}`);
  }
  fullHtml = fullHtml.replace(liRe, `${m[1]}\n            ${backrefs.join(' ')}\n          </li>`);
}

// ----------------------------------------------------------------------------
// 9. Sanity & Constraint Checks
// ----------------------------------------------------------------------------
console.log(`[verification] Total citation occurrences across document: ${Object.values(occCounters).reduce((a,b)=>a+b, 0)}`);
for (let i = 1; i <= 32; i++) {
  if (!occCounters[i]) throw new Error(`Source [SRC-${i}] has 0 occurrences in document!`);
}
console.log(`[verification] All 32 footnotes cited at least once (32/32 PASS)`);

// Check required aliases
const requiredAliases = ['early-life', 'military', 'oxford-apartments-profile'];
for (const alias of requiredAliases) {
  if (!fullHtml.includes(`id="${alias}"`)) {
    throw new Error(`Missing required load-bearing alias: id="${alias}"`);
  }
}
console.log(`[verification] All load-bearing aliases verified present: ${requiredAliases.join(', ')}`);

// Check offline isolation
if (/https?:\/\//i.test(fullHtml)) throw new Error('Remote URL found in output HTML');
if (/\bfetch\s*\(|XMLHttpRequest/.test(fullHtml)) throw new Error('Runtime network API found in output HTML');
if (/(?:href|src|action)="\//.test(fullHtml)) throw new Error('Root-relative path found in output HTML');

fs.writeFileSync(OUT, fullHtml, 'utf8');
console.log(`[write] Successfully wrote ${OUT} (${fullHtml.length} chars)`);

// Also write copy to %TEMP%\opencode\build_context.js per plan convention
const tempDir = path.join(process.env.TEMP || os.tmpdir(), 'opencode');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
fs.copyFileSync(__filename, path.join(tempDir, 'build_context.js'));
console.log(`[copy] Copied script to ${path.join(tempDir, 'build_context.js')}`);
