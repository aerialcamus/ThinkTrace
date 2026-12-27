// Short, hand-written usage contrasts for the offline dictionary.
// Called on lookup only. The editor, storage and history belong to the host.
window.TTWordUsage = (() => {
  'use strict';
  const terms = new Map();
  const senses = new Map();
  function sense(en, pos, cue, zh, pattern, example, translation, variants = '') {
    const aliases = variants ? variants.split('|') : [];
    const item = {en, pos, cue, zh, pattern, example, translation, aliases};
    senses.set(en, item);
    for (const term of [en, ...aliases]) terms.set(term, item);
    return item;
  }
  // Each comparison leads to a full entry. Limit the first view to two contrasts.
  function contrast(...items) {
    for (const item of items) item.related = items.filter(other => other !== item).slice(0, 2);
  }

  const many = sense('be drowning in', '比喻', '多得应付不过来',
    '被大量事物“淹没”，忙不过来或挑花了眼。', 'be drowning in sth · I’m drowning in homework.',
    'I’m drowning in options. How do I pick just one?', '选项多得让我眼花缭乱。怎么才能只挑一个呢？',
    '淹没|淹沒|被淹没|被淹沒|淹没了|被淹没了|淹没在|被淹没在|被作业淹没|被选项淹没|被选择淹没|应接不暇|应付不过来|drowning in|drown in|drowned in|drown with|drowned with|drowning with|be drowned with|be drowning in sth');
  const overwhelmed = sense('be overwhelmed by', '感受', '感到不知所措',
    '事情太多或感受太强，一时招架不住。by 常引出原因，with 也可接情绪或任务。', 'be overwhelmed by choices / with work',
    'I felt overwhelmed by all the choices.', '这么多选择让我不知所措。',
    'overwhelmed by|overwhelmed|be overwhelmed by/with|overwhelmed by/with|be overwhelmed by / with|overwhelmed by / with|不知所措|手足无措|压得喘不过气|被压垮|应付不来|不堪重负|难以承受');
  const overwhelmedWith = sense('be overwhelmed with', '感受', '情绪或任务太多',
    '强烈的情绪涌上心头，或手头的事多得做不完。', 'be overwhelmed with joy / work',
    'She was overwhelmed with joy when she saw her name.', '她看到自己的名字时，心里满是喜悦。',
    'overwhelmed with|喜不自胜');
  const flood = sense('flood', '动词 · 名词', '水淹没地方',
    '水淹没道路、房屋等。作名词时指洪水。', 'flood a road · a sudden flood',
    'Heavy rain flooded the playground.', '大雨淹没了操场。',
    'flooded|floods|flooding|洪水|水灾|淹水|水淹|淹没道路|淹没村庄|被水淹没|淹了|淹');
  const drown = sense('drown', '动词', '人或动物溺水',
    '溺亡，或使人、动物溺亡。说正在溺水可用 be drowning。', 'nearly drown · be drowning',
    'I nearly drowned in the river last summer.', '去年夏天，我在河里差点淹死。',
    'drowns|drowned|drowning|溺水|淹死|溺亡|溺死');
  const overwhelm = sense('overwhelm', '动词', '让人难以应付',
    '使人不知所措。让引发感受的事物作主语。', 'overwhelm someone',
    'Loud noises and crowds overwhelm me.', '喧闹声和人群让我不知所措。',
    'overwhelms|使不知所措|压垮');
  const overwhelming = sense('overwhelming', '形容词', '让人难以承受的',
    '形容事情或感受强烈得让人难以招架。也可表示压倒性的。', 'an overwhelming feeling · feel overwhelming',
    'Even a short quiz felt overwhelming that day.', '那天，连一场小测验都让我觉得难以应付。',
    '压倒性的|令人不知所措的|令人不知所措');
  const floodedWith = sense('be flooded with', '比喻', '一下子涌来很多',
    '大量信息、来信或请求在短时间内涌来。', 'be flooded with messages / requests',
    'Our inbox was flooded with questions.', '问题一下子涌进了我们的收件箱。',
    'flooded with|收到大量|大量涌来');
  const drownOut = sense('drown out', '短语', '声音盖过另一种声音',
    '一个声音太响，让另一个声音听不清。', 'drown out a voice / the music',
    'The cheers drowned out my voice.', '欢呼声盖过了我的声音。',
    'drowns out|drowning out|drowned out|盖过|盖过声音|淹没了声音|声音被淹没');
  many.related = [overwhelmed, flood];
  overwhelmed.related = [many, overwhelmedWith];
  overwhelmedWith.related = [overwhelmed, many];
  flood.related = [many, floodedWith];
  drown.related = [many, drownOut];
  drownOut.related = [drown, many];
  overwhelm.related = [overwhelmed, overwhelming];
  overwhelming.related = [overwhelmed, overwhelm];
  floodedWith.related = [flood, many];

  const difficult = sense('difficult', '形容词', '一般的难、有难度',
    '需要花力气或动脑筋才能做好的。', 'find it difficult to do sth',
    'I find it difficult to put my feelings into words.', '我觉得很难用语言说出自己的感受。',
    '难|難|难的|很难|非常难|有点难|太难了|好难|困难的|有难度|difficult to|more difficult|most difficult');
  const tough = sense('tough', '形容词', '很费劲，难熬',
    '强调需要坚持或承受压力，也能形容人坚强。', 'a tough week · a tough decision',
    'It was a tough week, with three exams in two days.', '这周很难熬，两天里考了三门。',
    'tougher|toughest|艰难|艰难的|难熬|难熬的|艰苦的');
  const challenging = sense('challenging', '形容词', '有挑战，值得一试',
    '有难度，需要用上本领或尝试新办法。', 'a challenging task · find sth challenging',
    'The hike was challenging, but I enjoyed it.', '这次徒步很有挑战性，但我乐在其中。',
    '有挑战|有挑战的|有挑战性|有挑战性的|富有挑战性|富有挑战性的');
  const hard = sense('hard', '形容词 · 副词', '日常说做起来难',
    '形容事情难做，也可以说物体坚硬。修饰动词时可表示努力地。', 'hard to do · work hard',
    'It was hard to say goodbye.', '要说再见真难。',
    'harder|hardest|hard to|难以');
  contrast(difficult, tough, challenging);
  hard.related = [difficult, tough];
  const trouble = sense('have trouble', '短语', '做某事不顺利',
    '做某事有困难。后面用动词的 -ing 形式。', 'have trouble doing sth · have trouble with sth',
    'I had trouble finding the right words.', '我一时找不到合适的词。',
    'had trouble|has trouble|having trouble|have trouble doing|have trouble doing sth|have trouble with|做某事有困难|遇到困难|有困难|有麻烦');
  const difficulty = sense('difficulty', '名词', '难处或困难',
    '表示做事有困难时常用单数。具体的难题可以用复数 difficulties。', 'have difficulty doing sth · face difficulties',
    'I had difficulty following the directions.', '我看不太懂这些说明。',
    'difficulties|困难|难处|难点|have difficulty|have difficulty doing|have difficulty doing sth');
  const troubleNoun = sense('trouble', '名词 · 动词', '麻烦，困扰',
    '指麻烦或困难。作动词时表示使人苦恼。', 'get into trouble · cause trouble',
    'We got into trouble for being late.', '我们因为迟到挨了批评。',
    'troubles|troubled|troubling|麻烦|困扰');
  contrast(trouble, difficulty, troubleNoun);
  difficulty.related = [trouble, difficult];
  trouble.related = [difficult, difficulty];

  const anxious = sense('anxious', '形容词', '为某件事焦虑',
    '想到可能发生的事就担心、不安。', 'feel anxious about sth / doing sth',
    'I felt anxious about speaking in front of the class.', '想到要在全班面前发言，我就很不安。',
    '焦虑|焦慮|焦虑的|感到焦虑|很焦虑|不安|焦急|焦虑不安|感到不安|担忧的|anxious about|feel anxious|felt anxious|be anxious about|feel anxious about');
  const anxiety = sense('anxiety', '名词', '焦虑这种感受',
    '对将来的事感到担忧、不安。', 'anxiety about sth · exam anxiety',
    'My anxiety about finals kept me awake.', '我担心期末考试，晚上睡不着。',
    'anxieties|anxiety about|exam anxiety|test anxiety|焦虑感|焦虑情绪|考试焦虑|我的焦虑|担忧');
  const worry = sense('worry', '动词 · 名词', '担心某个后果',
    '担心，或让人担心。作名词可指心事。', 'worry about sth · worry that …',
    'I worry that I might forget my lines.', '我担心自己会忘词。',
    'worries|worrying|worry about|担心|忧虑|担忧某事');
  const worried = sense('worried', '形容词', '因为某件事担心',
    '担心某人遇到困难，或有不好的事发生。', 'be worried about sb / sth',
    'I was worried about my little brother.', '我很担心弟弟。',
    'be worried|worried about|be worried about|feel worried|felt worried|感到担心|担心的');
  contrast(anxious, anxiety, worry);
  worry.related = [worried, anxious];
  worried.related = [worry, anxious];

  const choice = sense('choice', '名词', '选择或决定',
    '可指做出的决定，也可指能选的事物。', 'make a choice · too many choices',
    'I had to make a choice between art and music.', '我得在美术和音乐之间做个选择。',
    'choices|选择|做出选择|作出选择|做选择|作选择|make a choice|made a choice|too many choices|选择太多|太多选择');
  const option = sense('option', '名词', '可选的方案',
    '可供选择的方案。说多个选项时用复数 options。', 'consider your options · another option',
    'Walking home was still an option.', '我们还可以选择走路回家。',
    'options|选项|选择项|可选项|可选的方案|选择太多了|选项太多|太多选项|too many options');
  const choose = sense('choose', '动词', '从中挑选',
    '挑选，决定。过去式是 chose，过去分词是 chosen。', 'choose between A and B · choose to do sth',
    'I chose to stay and help.', '我选择留下来帮忙。',
    'chooses|chose|chosen|choosing|choose to|choose between|挑选|选|选择做某事');
  contrast(choice, option, choose);

  const pressure = sense('pressure', '名词', '要求带来的压力',
    '外界的期待或自己给自己的要求带来的压力。也可指物理上的压强。', 'under pressure · pressure to do sth',
    'I felt pressure to get every answer right.', '我觉得每道题都得答对，压力很大。',
    '压力|学习压力|考试压力|有压力|压力大|压力很大|under pressure|feel pressure|felt pressure|pressure to');
  const stress = sense('stress', '名词', '身心的紧张感',
    '忙碌或担忧带来的精神压力。', 'deal with stress · reduce stress',
    'A short walk helps me deal with stress.', '散一小会儿步有助于我缓解压力。',
    '精神压力|心理压力|缓解压力|reduce stress|deal with stress');
  const stressed = sense('stressed', '形容词', '感到有压力',
    '形容人因为压力而紧张、疲惫。', 'feel stressed about sth · feel stressed out',
    'I felt stressed about the deadline.', '想到截止日期，我就感到压力很大。',
    'stressed out|feel stressed|stressed about|感到压力|感到有压力|感到压力很大');
  contrast(pressure, stress, stressed);

  const express = sense('express', '动词', '表达想法或情感',
    '把想法、感情等表达出来。', 'express an idea · express yourself',
    'I can express myself more easily in a letter.', '写信时，我更容易表达自己的想法。',
    'expressed|expressing|expresses|express myself|express yourself|表达|表达自己|表达感情|表达想法|表达情感');
  const expression = sense('expression', '名词', '词语、说法或表情',
    '指有特定意思的词语或说法，也可指脸上的表情。', 'a useful expression · a facial expression',
    'I wrote down two useful expressions from the story.', '我记下了故事里两个实用的说法。',
    'expressions|useful expressions|good expressions|表达方式|说法|表情|词语|好的表达|地道的表达');
  const describe = sense('describe', '动词', '描述具体的样子',
    '用文字或语言让人知道某物什么样，或某人感觉如何。', 'describe sth to someone · describe how you feel',
    'Can you describe how you felt on stage?', '你能描述一下自己站在台上时的感受吗？',
    'described|describes|describing|描述|描写|形容|描述感受');
  contrast(express, expression, describe);

  const vivid = sense('vivid', '形容词', '画面感强',
    '描述或记忆清晰得像能看见一样，也可形容色彩鲜艳。', 'a vivid description · a vivid memory',
    'I still have a vivid memory of that rainy morning.', '我依然清楚地记得那个下雨的早晨。',
    '生动|生动的|形象生动|鲜明|鲜明的|栩栩如生|更生动|more vivid');
  const precise = sense('precise', '形容词', '意思说得准',
    '表达准确、具体，让人清楚你想说什么。', 'a precise word · a precise time',
    '“Whisper” is more precise than “say” here.', '这里用 whisper 比用 say 更准确。',
    '准确|准确的|精确的|精确|贴切|贴切的|more precise');
  const natural = sense('natural', '形容词', '读起来顺口',
    '形容说法符合习惯，也可表示天然的。', 'sound natural · a natural way to say sth',
    'This sentence sounds more natural when I read it aloud.', '我把这句话念出来，觉得更顺口了。',
    '自然的|自然地道|地道|地道的|更自然|more natural|sound natural|sounds natural');
  contrast(vivid, precise, natural);

  const essay = sense('essay', '名词', '围绕一个主题写的短文',
    '作文、短文。单数开头用 an，如 an English essay。', 'write an essay on sth',
    'I wrote an essay on life without a phone.', '我写了一篇关于没有手机的生活的作文。',
    '作文|英语作文|英文作文|文章|短文|写作文|写英语作文|essays|an essay|english essay|an english essay|write an essay|write english essay|writing english essay');
  const draft = sense('draft', '名词 · 动词', '还会修改的草稿',
    '文章的初稿或草稿。也可作动词，表示起草。', 'a first draft · draft a letter',
    'In my first draft, the story ended here.', '在初稿里，故事写到这里就结束了。',
    'drafts|first draft|a first draft|my first draft|drafted|drafting|草稿|初稿|打草稿|起草');
  const paragraph = sense('paragraph', '名词', '文章中的一段',
    '围绕同一个意思写在一起的几句话。', 'the opening paragraph · start a new paragraph',
    'The last paragraph made me laugh.', '最后一段把我逗笑了。',
    'paragraphs|段落|一段话|一段|自然段');
  contrast(essay, draft, paragraph);

  const finals = sense('finals', '复数名词', '学期末的一组考试',
    '常指一学期结束时的几门考试。也可指体育比赛的决赛阶段。', 'study for finals · during finals week',
    'We studied for finals in the library.', '我们在图书馆复习，准备期末考试。',
    '期末|期末考|期末考试|期末考试周|final exams|final examinations|finals week');
  const exam = sense('exam', '名词', '一场考试',
    '一场正式的考试。说一门课的期末考试可用 a final exam。', 'take an exam · pass an exam',
    'My final exam in history is on Friday.', '我的历史期末考试在周五。',
    'exams|an exam|考试|参加考试|final exam|a final exam');
  const quiz = sense('quiz', '名词', '小测验',
    '通常比正式考试短，内容范围也小。', 'a spelling quiz · a quiz on sth',
    'We had a quiz on the first chapter.', '我们就第一章的内容做了次小测验。',
    'quizzes|小测验|小测|随堂测验');
  contrast(finals, exam, quiz);

  const want = sense('want to', '短语', '直接说自己的愿望',
    '想要做某事，后接动词原形。', 'want to do sth',
    'I want to say this in my own words.', '我想用自己的话来说。',
    'wants to|wanted to|want to do|想要|想要做某事|想说|我想说|want to say');
  const wanna = sense('wanna', '非正式', '模仿口语的写法',
    '口语中 want to 的连读写法。适合对话，正式作文中通常写 want to。', 'wanna do sth',
    'Do you wanna sit with us?', '你想跟我们一起坐吗？',
    'wanna say|i wanna|i wanna say');
  const would = sense('would like to', '短语', '语气更客气',
    '委婉地表达愿望或提出请求。', 'I’d like to do sth',
    'I would like to ask a question.', '我想问一个问题。',
    "i'd like to|i would like to|我想要");
  contrast(want, wanna, would);
  const unsure = sense('be unsure', '短语', '拿不准',
    '对一件事没有把握。可接 how、what 或 whether 引导的内容。', 'be unsure how to do sth',
    'I was unsure how to begin.', '我拿不准该怎么开头。',
    'unsure|unsure about|unsure how to|拿不准|没有把握|没把握');
  const notSure = sense('I’m not sure', '短语', '不确定',
    '说自己不确定时，用 I’m not sure。', 'I’m not sure how to do sth',
    'I’m not sure which word fits best.', '我不确定哪个词最合适。',
    "not sure|i'm not sure|i am not sure|i not sure|not sure how to|不确定|不太确定|我不确定|不肯定");
  const uncertain = sense('uncertain', '形容词', '结果尚不明朗',
    '可形容情况还不明朗，也可形容人没有把握。', 'an uncertain future · remain uncertain',
    'The date of the trip is still uncertain.', '旅行的日期还没定下来。',
    '不确定的|未确定的|未定的');
  contrast(notSure, unsure, uncertain);

  // Reuse the built-in transcriptions. Keep other senses available on demand.
  const base = new Map();
  for (const [en, ipa, definitions] of window.TT_LOCAL_WORDS?.words || []) {
    if (!senses.has(en)) continue;
    if (ipa) senses.get(en).ipa = '/' + ipa + '/';
    base.set(en, definitions);
  }
  const water = /洪水|暴雨|河水|海水|雨水|村庄|街道|道路|农田|房屋|水淹|\b(?:rains?|rainfall|rivers?|floods?|villages?|roads?|streets?|fields?|houses?|water|storm|sea|lake|coast)\b/i;
  const workload = /作业|选择|选项|任务|信息|邮件|消息|\b(?:options?|choices?|homework|assignments?|work|tasks?|messages?|emails?|information|books?|paperwork)\b/i;
  const sound = /声音|喧闹|喧嚣|掌声|欢呼声|\b(?:noise|voice|cheers?|applause|music|laughter)\b/i;
  const emotion = /情绪|情感|喜悦|悲伤|恐惧|\b(?:grief|sadness|joy|emotion|fear|relief|gratitude)\b/i;
  const immersion = /^(?:(?:be|am|is|are|was|were|i'm|we're|they're|you're) )?drown(?:s|ing|ed)? (?:in|with)(?: (?:too many |so many |all (?:the |my )?|my )?(?:sth|something|choices?|options?|homework|work|emails?|messages?|books?|assignments?|tasks?|paperwork|information))?$/;
  const feeling = /^(?:(?:be|am|is|are|was|were|feel|felt|feeling|i'm|we're|they're|you're) )?overwhelmed(?: (by|with)(?: (?:too many |so many |all (?:the |my )?|my )?(?:sth|something|choices?|options?|homework|work|tasks?|joy|grief|fear|relief))?)?$/;

  function find(key, context = '') {
    const q = /[一-鿿]/.test(key) ? key.replace(/\s+/g, '') : key;
    const item = terms.get(q);
    if (item === many || item === drown || immersion.test(q)) {
      const area = q + ' ' + context;
      if (workload.test(area)) return many;
      if (item === drown) return /\bdrown(?:ed|s|ing)? out\b/i.test(area) ? drownOut : drown;
      if (sound.test(area)) return drownOut;
      if (emotion.test(area)) return overwhelmedWith;
      if (water.test(area)) return /^[a-z]/.test(q) ? drown : flood;
      return many;
    }
    const match = q.match(feeling);
    if (match) return match[1] === 'with' ? overwhelmedWith : overwhelmed;
    if (/^(焦虑|焦慮)$/.test(q) && /\b(?:my|his|her|our|their|the|this|exam|test)\s*["'“‘]?\s*(焦虑|焦慮)/i.test(context)) return anxiety;
    if (item === choice && /\b(?:to|can|could|should|must|will|would|may)\s*["'“‘]?\s*选择/i.test(context)) return choose;
    if (item === troubleNoun && /\b(?:have|had|having|has) (?:some |a lot of )?trouble\b/i.test(context)) return trouble;
    if (item === flood && /\bflooded with\b/i.test(context)) return floodedWith;
    return item;
  }

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function compare(panel, result, entry) {
    result.classList.add('usage');
    const pattern = node('p', 'pattern', entry.pattern);
    pattern.lang = 'en';
    result.querySelector('.zh').after(pattern);
    const list = node('div', 'contrasts');
    list.append(node('p', 'compare-title', '用法对比'));
    for (const other of entry.related) {
      const row = node('div', 'contrast');
      const open = node('button', 'meaning');
      open.type = 'button';
      const term = node('span', 'term', other.en);
      term.lang = 'en';
      if (other === overwhelmed && entry !== overwhelmedWith) term.append(' / with');
      const cue = node('span', 'cue', other.cue);
      const sample = node('span', 'sample', other.example);
      sample.lang = 'en';
      open.append(term, cue, sample);
      open.onclick = () => {
        panel.lookup(other.en);
        const dialog = panel.closest('dialog');
        if (dialog) dialog.scrollTop = 0;
        panel.input.focus({preventScroll: true});
        panel.input.select();
      };
      row.append(open, panel.copyButton(other.en, true));
      list.append(row);
    }
    result.append(list);
    const definitions = base.get(entry.en);
    if (definitions && (definitions.length > 1 || /[，]/.test(definitions[0][1]))) {
      const details = node('details', 'dictionary-senses');
      details.append(node('summary', '', '基础释义'));
      for (const [pos, meaning] of definitions) {
        const line = node('p', 'sense');
        line.append(node('span', '', pos), meaning);
        details.append(line);
      }
      result.append(details);
    }
  }

  const style = `
    :host{
      --paper:#fff;--base:#f8f7fc;--ink:#2c2941;--muted:#696578;
      --line:#e7e5ee;--accent:#6846b3;--tint:#f1edfc;--fill:#f7f5fd;
      --button-ink:white;--teal:#5e4699;--teal-tint:#f2eefb;
      font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;
    }
    .panel{padding-top:19px;padding-bottom:9px}
    .head{margin-bottom:15px}
    .search{border:1px solid #cdc3e8}
    .go{background:#6e49bf}
    .usage{padding:18px 0 5px}
    .usage h3{font-size:clamp(23px,6.8cqw,30px);letter-spacing:-.02em}
    .usage .zh{margin-top:6px;font-size:15px;color:#48435c;line-height:1.65}
    .pattern{font:500 17px/1.4 var(--en);margin-top:5px;color:var(--accent)}
    .usage .example{margin:13px 0 17px;padding:10px 15px 12px;border-radius:12px}
    .usage .example .en{margin:2px 0 4px;font-size:19px}
    .usage .example b::before{display:none}
    .compare-title{font-weight:600;font-size:13px;color:var(--muted);margin:0 0 1px}
    .contrast{display:flex;gap:6px;align-items:center}
    .contrast+.contrast{border-top:1px solid var(--line)}
    .meaning{display:flex;flex-wrap:wrap;min-width:0;flex:1;align-items:baseline;column-gap:9px;row-gap:2px;text-align:left;padding:9px 0;border-radius:5px}
    .term{font:600 18px/1.3 var(--en);color:var(--accent)}
    .meaning:hover .term,.meaning:focus-visible .term{text-decoration:underline;text-underline-offset:3px}
    .cue{font-size:13px;color:var(--muted)}
    .sample{flex:0 0 100%;font:16px/1.36 var(--en);color:#49435d}
    .contrast .copy{border:0;padding:8px;justify-content:center;min-width:36px}
    .dictionary-senses{font-size:14px;color:var(--muted)}
    .dictionary-senses summary{cursor:pointer;padding:8px 0}
    .dictionary-senses .sense{font-size:14px;margin:0 0 6px}
    .recent{padding-top:4px}
    .panel:has(.usage) .recent{border-top:1px solid var(--line)}
    .panel:has(.usage) .end{margin-top:0}
    @container(max-width:360px){
      .panel{padding-top:14px}
      .usage h3{font-size:22px}
      .usage .tag{font-size:11px;padding:1px 6px}
      .usage .example .en{font-size:18px}
      .term{font-size:17px}
    }
    @media(pointer:coarse){.contrast .copy{min-width:44px}}
  `;
  return Object.freeze({find, compare, style});
})();
