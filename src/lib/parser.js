// Rule-based email parser. It is the fallback when the Claude API is not configured or fails,
// and it is shared by the serverless function to fill any field the model leaves empty.

const STATUS_PATTERNS = [
  // Order matters: the most decisive outcomes first.
  { status: 'Offer', strong: /\b(pleased|happy|excited|delighted) to (extend|offer)|offer (letter|of employment)|extend (you )?an offer\b/i },
  {
    status: 'Rejected',
    strong:
      /(not (be )?(moving|move) forward|decided to (move forward|proceed|pursue) with other|other candidates|regret to inform|will not be (moving|proceeding)|position has been filled|not been selected|unable to offer you|decided not to proceed)/i,
    weak: /\bunfortunately\b/i,
  },
  { status: 'Withdrawn', strong: /\b(you have withdrawn|application (has been )?withdrawn|confirm(ing)? your withdrawal)\b/i },
  {
    status: 'Interview Invitation',
    strong:
      /(invite you (to|for) (an? )?(interview|onsite|final round|panel)|schedule (an? |your )?(interview|onsite|panel|technical)|interview invitation|next round of interviews|move you (forward )?to the (next|interview) (round|stage))/i,
    weak: /\b(availability|calendly|time slots?)\b/i,
  },
  { status: 'Recruiter Screen', strong: /(phone screen|recruiter (call|screen|chat)|introductory call|quick (call|chat) to (learn|discuss)|initial (call|conversation))/i },
  { status: 'Interviewing', strong: /(thank you for (interviewing|meeting|speaking) with|great (speaking|talking) with you|following up on (your|our) interview)/i },
  { status: 'Viewed', strong: /(application (has been|was) (viewed|reviewed)|is (now )?under review|currently reviewing your application|hiring team (is|has been) reviewing)/i },
  {
    status: 'Sent',
    strong:
      /(thank you for (applying|your application|your interest)|application (was |has been )?(received|submitted)|we('ve| have) received your application|successfully applied|application confirmation)/i,
  },
];

const GENERIC_DOMAINS = new Set([
  'gmail', 'yahoo', 'outlook', 'hotmail', 'icloud', 'aol', 'proton', 'protonmail',
  'myworkday', 'myworkdayjobs', 'workday', 'greenhouse', 'greenhouse-mail', 'lever', 'hire', 'smartrecruiters',
  'icims', 'taleo', 'jobvite', 'ashbyhq', 'bamboohr', 'linkedin', 'indeed', 'ziprecruiter', 'example', 'mail', 'noreply', 'no-reply',
]);

function titleCase(s) {
  return s.replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function parseSender(text) {
  const m = text.match(/^\s*from:\s*(.+)$/im);
  if (!m) {
    const email = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
    return { senderName: '', senderEmail: email ? email[0] : '' };
  }
  const line = m[1].trim();
  const angle = line.match(/^"?([^"<]*?)"?\s*<([^>]+)>/);
  if (angle) return { senderName: angle[1].trim(), senderEmail: angle[2].trim() };
  const email = line.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
  return { senderName: email ? '' : line, senderEmail: email ? email[0] : '' };
}

function companyFromEmail(email) {
  const domain = (email.split('@')[1] || '').toLowerCase();
  const parts = domain.split('.').filter(Boolean);
  // Prefer the label before the public suffix, skipping generic senders (ATS, webmail).
  for (let i = parts.length - 2; i >= 0; i--) {
    const p = parts[i].replace(/(careers|jobs|talent|recruiting|hr)$/i, '');
    if (p && !GENERIC_DOMAINS.has(parts[i]) && !GENERIC_DOMAINS.has(p) && p.length > 1) {
      return titleCase(p.replace(/[-_]/g, ' '));
    }
  }
  return '';
}

const COMPANY_PATTERNS = [
  /(?:application|applying|interest)\s+(?:to|with|at|in)\s+([A-Z][\w&'-]*(?:[ ]+[A-Z&][\w&'-]*){0,3})/,
  /(?:role|position|opportunity|team)\s+(?:at|with)\s+([A-Z][\w&'-]*(?:[ ]+[A-Z&][\w&'-]*){0,3})/,
  /(?:^|\n)\s*(?:the\s+)?([A-Z][\w&'-]*(?:[ ]+[A-Z&][\w&'-]*){0,3})\s+(?:Talent|Recruiting|Careers|Hiring)\s+Team/,
  /(?:join|joining)\s+([A-Z][\w&'-]*(?:[ ]+[A-Z&][\w&'-]*){0,3})/,
];

const ROLE_PATTERNS = [
  /(?:role|position|job title)\s*:\s*([^\n]{3,70})/i,
  /for (?:the|our)\s+([A-Za-z][\w,/&()\- ]{2,70}?)\s+(?:role|position|opening|opportunity)/i,
  /(?:as|as an?|as our)\s+([A-Z][\w/&\- ]{2,60}?)\s+(?:at|with)\s/,
  /\b(?:the|our)\s+([A-Z][\w/&\- ]{2,60}?)\s+(?:role|position)\b/,
];

function clean(s = '') {
  return s.replace(/\s+/g, ' ').replace(/^[\s,.:-]+|[\s,.:!-]+$/g, '').trim();
}

const NOT_COMPANY = new Set(['Thank', 'Thanks', 'We', 'Our', 'The', 'Your', 'Unfortunately', 'Hi', 'Hello', 'Dear', 'Best', 'Regards', 'Us']);

export function parseCompany(text, senderEmail = '') {
  const subject = (text.match(/^\s*subject:\s*(.+)$/im) || [])[1] || '';
  const body = `${subject}\n${text}`;
  for (const re of COMPANY_PATTERNS) {
    const m = body.match(re);
    if (m) {
      const c = clean(m[1]).replace(/\s+(for|as|and|on|in)$/i, '');
      if (c && !NOT_COMPANY.has(c.split(' ')[0])) return c;
    }
  }
  return senderEmail ? companyFromEmail(senderEmail) : '';
}

export function parseRole(text) {
  const subject = (text.match(/^\s*subject:\s*(.+)$/im) || [])[1] || '';
  for (const src of [subject, text]) {
    for (const re of ROLE_PATTERNS) {
      const m = src.match(re);
      if (m) {
        const r = clean(m[1]);
        if (r.length >= 3 && r.split(' ').length <= 8) return r;
      }
    }
  }
  return '';
}

export function parseStatus(text) {
  for (const p of STATUS_PATTERNS) {
    if (p.strong.test(text)) return { status: p.status, confidence: 0.9 };
  }
  for (const p of STATUS_PATTERNS) {
    if (p.weak && p.weak.test(text)) return { status: p.status, confidence: 0.6 };
  }
  return { status: null, confidence: 0.3 };
}

export function parseDate(text) {
  const m = text.match(/^\s*date:\s*(.+)$/im);
  if (m) {
    const d = new Date(m[1].trim());
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

/** Full fallback parse. Shape matches the `/api/classify` response. */
export function parseEmail(text = '') {
  const input = String(text).slice(0, 8000);
  const { senderName, senderEmail } = parseSender(input);
  const { status, confidence } = parseStatus(input);
  const company = parseCompany(input, senderEmail);
  const role = parseRole(input);
  // Missing company lowers confidence because the email can't be matched reliably.
  const adjusted = company ? confidence : Math.min(confidence, 0.5);
  return {
    company,
    role,
    status,
    senderName,
    senderEmail,
    date: parseDate(input),
    confidence: adjusted,
    summary: status ? `Looks like: ${status}${company ? ` at ${company}` : ''}.` : 'Could not tell what this email means.',
    source: 'rules',
  };
}

/** Phrases that should surface support resources in the companion (PRD F9, F13). */
const DISTRESS = /(hopeless|worthless|can'?t go on|want to give up on (life|everything)|end it all|kill myself|suicid|self[- ]harm|no point (in )?living|depressed|panic attack|can'?t cope)/i;

export function detectDistress(text = '') {
  return DISTRESS.test(text);
}
