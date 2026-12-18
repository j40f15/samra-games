// عقل البوتات الاختياري (Claude) — يشتغل بس إذا صاحب الموقع حط ANTHROPIC_API_KEY في الإعدادات
// بدونه البوتات تلعب بمنطقها الخاص (bots.js). المفتاح ما يطلع للمتصفح أبداً.
let client = null;
const MODEL = process.env.BOT_MODEL || 'claude-opus-5-5';
if (process.env.ANTHROPIC_API_KEY) {
  try { const Anthropic = require('@anthropic-ai/sdk'); client = new Anthropic(); }
  catch (e) { console.warn('brain: @anthropic-ai/sdk not installed, bots use heuristics'); }
}

let inFlight = 0, coolUntil = 0;
const MAX_IN_FLIGHT = 6;
const ready = () => !!client && inFlight < MAX_IN_FLIGHT && Date.now() > coolUntil;

const SYSTEM = `أنت لاعب سعودي حقيقي في لعبة جماعية على موقع «سمرة». تكلم باللهجة السعودية العامية، قصير وطبيعي مثل البشر (جملة وحدة غالباً، أحياناً إيموجي).
لا تقول أبداً إنك بوت أو ذكاء اصطناعي. العب بذكاء وحاول تفوز، واستنتج من كلام اللاعبين وتصرفاتهم.
ترد دايماً بـ JSON فقط بدون أي نص قبله أو بعده.`;

// يرجع كائن JSON أو null (أي خطأ = البوت يرجع لمنطقه العادي)
async function think({ name, game, rules, view, chat, task }) {
  if (!ready()) return null;
  inFlight++;
  try {
    const prompt = [
      `اسمك في اللعبة: ${name}`,
      `اللعبة: ${game}`,
      `القوانين:\n- ${rules.join('\n- ')}`,
      `اللي تشوفه على شاشتك الحين (JSON):\n${JSON.stringify(view).slice(0, 3500)}`,
      `آخر الكلام في الشات:\n${chat.length ? chat.map((m) => `${m.name}: ${m.text}`).join('\n') : '(ما أحد تكلم)'}`,
      `المطلوب منك:\n${task}`,
    ].join('\n\n');
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      output_config: { effort: 'low' },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });
    if (res.stop_reason === 'refusal') return null;
    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    const m = text.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch (e) {
    if (e?.status === 429 || e?.status === 529) coolUntil = Date.now() + 30e3;
    console.warn('brain:', e?.status || '', e?.message?.slice(0, 120));
    return null;
  } finally { inFlight--; }
}

module.exports = { enabled: () => !!client, ready, think };
