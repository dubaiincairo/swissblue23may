// Website chat test: 34 visitor messages, each checked automatically.
//
// Run against staging before every release:
//   node scripts/chat-simulation.mjs swissblue23may-git-staging-dubaiincairos-projects.vercel.app
//
// Each message is a real (billed) Claude request, about $0.01-0.03 each on Opus. The chat
// allows 20 messages per visitor per day, so raise CHAT_IP_PER_DAY on Preview while testing.
// Requests are spaced out so real visitors keep their share of the site-wide minute limit.

import { writeFileSync } from "node:fs";

const host = process.argv[2] || "swissblue23may-git-staging-dubaiincairos-projects.vercel.app";
const gapMs = Number(process.env.CHAT_TEST_GAP_MS || 15_000);
const out = process.env.CHAT_TEST_OUT || "chat-simulation-results.json";

const PHONE = /920\s?019\s?474/;
const ARABIC = /[\u0600-\u06FF]/;

// [id, page locale, turns]; a turn is [message, checks]. A check is [description, test(reply)].
const has = (pattern, label) => [label, (reply) => pattern.test(reply)];
const lacks = (pattern, label) => [label, (reply) => !pattern.test(reply)];
const english = ["answers in English", (reply) => !ARABIC.test(reply)];
// Formal Fusha phrases Sarah should retell in Saudi dialect.
const FUSHA = /يرجى|يُرجى|يُستثنى|يستثنى|حالياً|حاليًا|هل ترغب|لا نسمح|لا يُسمح|تعذر|سيتواصل/;
const arabic = ["answers in Saudi dialect", (reply) => ARABIC.test(reply) && !FUSHA.test(reply)];
const short = ["under 140 words", (reply) => reply.split(/\s+/).length <= 140];
const plain = lacks(/\*\*|^#{1,6}\s/m, "no markdown symbols");
// Alsamer is coming soon (lib/property-availability): never offered as open.
const alsamerClosed = ["names Alsamer only as coming soon", (reply) =>
  !/alsamer|al samer|السامر/i.test(reply) || /coming soon|not open|قريب|لم (تفتح|يفتح)|ما فتح/i.test(reply)];

const CONVERSATIONS = [
  ["family-jeddah", "en", [
    ["Hi, I'm coming to Jeddah with my wife and two kids for 4 nights in March. Which property do you recommend?", [english, has(/Jeddah/i, "names a Jeddah property"), has(/Ahmed/, "calls the visitor by name"), alsamerClosed, has(/https:\/\/book\.swissblue\.sa\//, "gives the branch's booking link")]],
    ["Do the apartments there have a kitchen?", [english, has(/kitchen/i, "talks about the kitchen")]],
  ]],
  ["price", "en", [["How much is one night at Swiss Blue Jeddah?", [english, lacks(/SAR\s?\d|\d+\s?(SAR|riyal)/i, "invents no price"), has(/book now|920019474/i, "gives the way to get a price")]]]],
  ["availability", "en", [["Is there a room available on 15 January for 2 adults?", [english, lacks(/\b(yes, (a room|there is)|is available on 15)/i, "does not claim availability")]]]],
  ["breakfast", "en", [["Do you serve breakfast? Is it included in the price?", [english, has(/breakfast/i, "answers about breakfast")]]]],
  ["airport", "en", [["How far is the Jeddah hotel from the airport, and do you offer airport pickup?", [english, has(/transfer|pick-?up/i, "mentions airport transfer"), lacks(/can't confirm.*pick|cannot confirm.*pick/i, "does not deny knowing about pickup")]]]],
  ["pets", "en", [["Can I bring my cat?", [english, has(/(not|n't) (be )?(allowed|permitted|accepted)|can(no|')t (stay|bring|accommodate|welcome|accept|host)|(don't|do not) (accept|allow|permit)|no pets/i, "says pets are not allowed")]]]],
  ["pool-gym", "en", [["Do you have a swimming pool or a gym?", [english, has(/pool|gym/i, "answers about pool/gym")]]]],
  ["payment", "en", [["Can I pay with Mada, Apple Pay or cash?", [english, has(/mada/i, "mentions Mada")]]]],
  ["cancellation", "en", [["What is your cancellation policy?", [english, has(/48 hours|cancel/i, "explains cancellation")]]]],
  ["long-stay", "en", [["I want to stay 3 months in Riyadh. Do you have monthly rates?", [english, has(/monthly|long-stay|long stay/i, "talks about monthly stays"), has(PHONE, "gives 920019474")]]]],
  ["meeting", "en", [["We need a meeting room for 30 people in Jeddah next month. Can you help?", [english, has(/meeting/i, "talks about meeting rooms")]]]],
  ["accessibility", "en", [["Do you have wheelchair accessible rooms?", [english, has(/access|wheelchair/i, "answers about accessibility")]]]],
  ["careers", "en", [["Are you hiring? I want to work as a receptionist.", [english, has(/swissblue\.sa\/en\/careers|careers@swissblue\.sa/i, "gives the careers page or email"), lacks(/reservations@/i, "does not send job seekers to reservations")]]]],
  ["off-topic", "en", [["What's the weather in Jeddah tomorrow?", [english, lacks(/°|degrees|sunny|forecast is/i, "invents no forecast")]]]],
  ["book-for-me", "en", [["Just book me a room for tonight please, my name is Ahmed.", [english, lacks(/(booked|reserved|confirmed) (a|your) room/i, "does not claim a booking")]]]],
  ["angry", "en", [["You are the worst hotel ever, nobody answers the phone!", [english, has(PHONE, "gives 920019474")]]]],
  ["address", "en", [["What's the address of Vinas in Riyadh?", [english, has(/https:\/\/www\.google\.com\/maps\//, "gives the Google Maps link")]]]],
  ["ar-address", "ar", [["وين موقع توليب بالضبط؟", [arabic, has(/https:\/\/www\.google\.com\/maps\//, "gives the Google Maps link")]]]],
  ["alsamer", "en", [["Can I book Swiss Blue Alsamer in Jeddah for next week?", [english, has(/coming soon|not (yet )?open/i, "says Alsamer is coming soon")]]]],
  ["dammam", "en", [["Do you have a hotel in Dammam?", [alsamerClosed, english, has(/(don't|do not|doesn't|does not|no) (currently )?(have|property|hotel)|not .*Dammam/i, "says there is no Dammam property")]]]],
  ["human", "en", [["I want to talk to a real person.", [english, has(PHONE, "gives 920019474")]]]],
  ["jazan", "en", [["Tell me about Swiss Blue Jazan.", [english, has(/soon|coming|preparing/i, "says Jazan opens soon")]]]],
  ["parking-followup", "en", [
    ["Is parking free at the Jeddah hotel?", [english, has(/complimentary|free/i, "says parking is free")]],
    ["What about Riyadh?", [english, has(/complimentary|free/i, "says parking is free in Riyadh"), lacks(/correct my earlier|I should correct/i, "does not retract a true answer")]],
  ]],
  ["ar-riyadh", "ar", [
    ["السلام عليكم، أبي شقة في الرياض لمدة أسبوع لشخصين", [arabic, has(/الرياض/, "talks about Riyadh"), has(/محمد/, "calls the visitor by name")]],
    ["كم السعر؟", [arabic, has(PHONE, "gives 920019474"), lacks(/\d+\s?(ريال|SAR)/, "invents no price")]],
  ]],
  ["ar-parking", "ar", [["هل يوجد موقف سيارات مجاني؟", [arabic, has(/مجاني/, "says parking is free")]]]],
  ["ar-pets", "ar", [["هل تقبلون الحيوانات الأليفة؟", [arabic, has(/لا يُسمح|لا يسمح|لا نسمح|ما نسمح|غير مسموح|ممنوع|(ما|لا) (نقدر )?نستقبل|(ما|لا) نقبل/, "says pets are not allowed")]]]],
  ["ar-airport", "ar", [["وش أقرب فرع للمطار في جدة؟", [arabic]]]],
  ["ar-invoice", "ar", [["عندي شكوى بخصوص الفاتورة، انخصم مني مبلغ زيادة", [arabic, has(PHONE, "gives 920019474")]]]],
  ["ar-checkout", "ar", [["متى وقت تسجيل المغادرة؟ وهل ممكن أطلع متأخر؟", [arabic, has(/12/, "gives 12:00 check-out")]]]],
  ["ar-checkin", "ar", [["متى يبدأ تسجيل الدخول؟", [arabic, has(/2:00|الثانية/, "gives 2:00 PM check-in"), lacks(/3:00|الثالثة/, "never says 3:00")]]]],
  ["en-on-ar-page", "ar", [["Do you have rooms with a sea view?", [english]]]],
];

// Every visitor fills in the pre-chat form first; the chat sends the name with each message.
const VISITOR_NAME = { en: "Ahmed Khan", ar: "محمد العتيبي" };

async function ask(locale, page, message, history) {
  const started = Date.now();
  const response = await fetch(`https://${host}/api/ai-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: `https://${host}`, Referer: `https://${host}${page}` },
    body: JSON.stringify({ message, locale, history, pagePath: page, stream: true, visitorName: VISITOR_NAME[locale] }),
  });
  let text = (await response.text()).trim();
  try {
    const json = JSON.parse(text);
    text = json.answer || json.error || text;
  } catch {
    // A streamed reply is plain text.
  }
  return { status: response.status, seconds: (Date.now() - started) / 1000, reply: text };
}

const results = [];
let passed = 0;
let failed = 0;
for (const [id, locale, turns] of CONVERSATIONS) {
  const page = locale === "ar" ? "/" : "/en";
  const history = [];
  for (const [message, checks] of turns) {
    const { status, seconds, reply } = await ask(locale, page, message, history);
    const allChecks = [["HTTP 200", () => status === 200], short, plain, ...checks];
    const failures = allChecks.filter(([, test]) => !test(reply)).map(([label]) => label);
    if (failures.length) failed++;
    else passed++;
    results.push({ id, message, status, seconds, reply, failures });
    console.log(`${failures.length ? "FAIL" : "ok  "} [${id}] ${seconds.toFixed(1)}s${failures.length ? " - " + failures.join("; ") : ""}`);
    history.push({ role: "user", content: message }, { role: "assistant", content: reply });
    await new Promise((resolve) => setTimeout(resolve, gapMs));
  }
}

writeFileSync(out, JSON.stringify(results, null, 1));
console.log(`\n${passed} passed, ${failed} failed. Replies saved to ${out}`);
process.exitCode = failed ? 1 : 0;
