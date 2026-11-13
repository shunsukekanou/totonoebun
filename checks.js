/* 文章の自動組み立てと自動チェック（画面なしでも試験できるよう、中身をここに分ける） */
(function (root) {
  'use strict';

  var TYPES = ['依頼', '相談', '共有', '確認', '提案', '決裁'];
  var TITLE_MAX = 30;

  /*
   * 種類ごとの入力枠（UNCOMMONの型：総論＝結論と背景、各論＝詳細）。
   * id     … 入力の保存名。種類を切り替えても同じ id の入力は残る。
   * label  … 画面に出す枠の名前
   * hint   … 薄い文字の見本
   * kind   … text（1行）／area（複数行）／list（［＋項目を追加］で増やせる箇条書き）
   * role   … lead＝結論（完成文の最初に出す）／title＝タイトルになる用件
   * out    … 完成文での見出し（lead と title 以外）
   * need   … true なら、空のとき「入力してください」と知らせる
   */
  var TEMPLATES = {
    依頼: {
      closer: 'ご対応のほど、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：明日のフィルター清掃分担の変更', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景（なぜ依頼するのか）', hint: '例：欠席者が出るため', kind: 'area', out: '背景', need: true },
        { id: 'ketsuron', label: '依頼内容・結論（どうしてほしいか）', hint: '例：明日のフィルター清掃の分担を、下記のとおり変更してください。', kind: 'area', role: 'lead', need: true },
        { id: 'items', label: '詳しい項目', hint: '例：Aさん：ブラッシング', kind: 'list', out: '詳細' },
        { id: 'kigen', label: '期限（いつまでに）', hint: '例：明日の始業前まで', kind: 'text', out: '期限' }
      ]
    },
    相談: {
      closer: 'ご助言のほど、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：新人の指導担当の決め方', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景（これまでの経緯）', hint: '例：来月から新人が2名入るため', kind: 'area', out: '背景', need: true },
        { id: 'ketsuron', label: '相談したいこと・結論（何を判断・助言してほしいか）', hint: '例：指導担当を1名にするか、2名で分けるかを相談させてください。', kind: 'area', role: 'lead', need: true },
        { id: 'items', label: '考えている案・選択肢', hint: '例：案A：Aさん1名で担当', kind: 'list', out: '考えている案' },
        { id: 'jibun', label: '自分の考え（あれば）', hint: '例：負担を分けるため、2名で分ける案がよいと考えています。', kind: 'area', out: '自分の考え' },
        { id: 'kigen', label: '回答の期限（いつまでに）', hint: '例：今週金曜日まで', kind: 'text', out: '回答期限' }
      ]
    },
    共有: {
      closer: '以上、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：月次点検の結果', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景（なぜ共有するのか）', hint: '例：先日実施した月次点検が完了したため', kind: 'area', out: '背景', need: true },
        { id: 'ketsuron', label: '共有したい結論', hint: '例：異常は見つかりませんでした。', kind: 'area', role: 'lead', need: true },
        { id: 'items', label: '詳細', hint: '例：実施日：11月10日', kind: 'list', out: '詳細' },
        { id: 'onegai', label: '相手にお願いしたいこと', hint: '例：対応不要です／各自ご確認ください', kind: 'text', out: 'お願い' }
      ]
    },
    確認: {
      closer: 'ご確認のほど、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：見積書の金額の確認', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景（確認が必要な理由）', hint: '例：発注書の金額と見積書の金額が異なっていたため', kind: 'area', out: '背景', need: true },
        { id: 'ketsuron', label: '確認したいこと・結論（はい・いいえで答えられる形）', hint: '例：見積書の金額は、税込でよろしいでしょうか。', kind: 'area', role: 'lead', need: true },
        { id: 'ninshiki', label: '現時点の認識（自分はこう理解している）', hint: '例：税抜の金額だと理解しています。', kind: 'area', out: '現時点の認識' },
        { id: 'items', label: '詳しい項目', hint: '例：見積書：120,000円', kind: 'list', out: '詳細' },
        { id: 'kigen', label: '回答の期限（いつまでに）', hint: '例：明日の正午まで', kind: 'text', out: '回答期限' }
      ]
    },
    提案: {
      closer: 'ご検討のほど、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：工具置き場の配置変更', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景・理由（なぜその提案か）', hint: '例：工具を探す時間が長いため', kind: 'area', out: '理由', need: true },
        { id: 'ketsuron', label: '提案内容・結論（何を提案するか）', hint: '例：使用頻度の高い工具を、作業台の手前へ移すことを提案します。', kind: 'area', role: 'lead', need: true },
        { id: 'koka', label: '期待できる効果', hint: '例：探す時間が減り、作業の待ちが減ります。', kind: 'area', out: '効果' },
        { id: 'items', label: '進め方（いつ・誰が・何を）', hint: '例：11月20日：配置案の確認', kind: 'list', out: '進め方' },
        { id: 'kigen', label: '実施の時期・返事の期限', hint: '例：12月1日から実施したい', kind: 'text', out: '時期' }
      ]
    },
    決裁: {
      closer: 'ご決裁のほど、よろしくお願いいたします。',
      fields: [
        { id: 'youken', label: '用件（タイトルになる短い言葉）', hint: '例：研削盤の砥石交換の購入', kind: 'text', role: 'title', need: true },
        { id: 'haikei', label: '背景・理由（なぜ必要か）', hint: '例：現在の砥石が使用限度に近いため', kind: 'area', out: '理由', need: true },
        { id: 'ketsuron', label: '決裁をお願いしたいこと・結論（何を承認してほしいか）', hint: '例：砥石2本の購入をご承認ください。', kind: 'area', role: 'lead', need: true },
        { id: 'hiyo', label: '費用・影響（金額・影響範囲）', hint: '例：費用は合計○○円です。生産への影響はありません。', kind: 'area', out: '費用・影響' },
        { id: 'items', label: '詳しい項目', hint: '例：砥石A：1本 ○○円', kind: 'list', out: '詳細' },
        { id: 'kigen', label: '決裁の期限（いつまでに）', hint: '例：11月20日まで', kind: 'text', out: '決裁期限' }
      ]
    }
  };

  // 重複表現（同じ意味を二重に言っている）
  var DUPLICATES = [
    'まず最初', '一番最初', '一番最も', '最も一番', '必ず必要', '各それぞれ', 'それぞれ各',
    '違和感を感じ', '被害を被', '返事を返', '後で後悔', '過信しすぎ', '思い起こ',
    '頭痛が痛', '馬から落馬', '犯罪を犯', 'あとで後悔', '再度もう一度', 'もう一度再度',
    '元旦の朝', '今現在', 'まだ未だ', '未だまだ'
  ];

  // こそあど言葉（「それぞれ」「これから」など、よく使う無害な語は除く）
  var KOSOADO = /(これ(?!から|まで|ぞれ)|(?<!お)それ(?!ぞれ|なり)|あれ(?!これ)|この(?!度|ように|通り|とおり)|その(?!他|通り|とおり|ため)|あの|ここ|そこ|あそこ|こちら|そちら|あちら|こんな|そんな|あんな)/g;

  function len(s) { return Array.from(s).length; }

  /*
   * 送り先：chat＝社内チャット（挨拶なし・要件直入）／mail＝社外メール（件名・宛名・挨拶・丁寧な結び）
   * 入力する基本情報（用件・背景・結論・箇条書き・期限）は共通。
   */
  var MODES = { chat: '社内チャット用', mail: '社外メール用' };
  var MODE_KEYS = ['chat', 'mail'];
  var MAIL_TAG = { 依頼: 'ご依頼', 相談: 'ご相談', 共有: 'ご共有', 確認: 'ご確認', 提案: 'ご提案', 決裁: 'ご承認' };
  var MAIL_GREETING = 'いつも大変お世話になっております。';
  var MAIL_CLOSER = {
    依頼: 'お忙しいところ恐れ入りますが、ご対応のほど何卒よろしくお願い申し上げます。',
    相談: 'お忙しいところ恐れ入りますが、ご助言を賜れますと幸いです。何卒よろしくお願い申し上げます。',
    共有: '以上、何卒よろしくお願い申し上げます。',
    確認: 'お忙しいところ恐れ入りますが、ご確認のほど何卒よろしくお願い申し上げます。',
    提案: 'ご検討のほど、何卒よろしくお願い申し上げます。',
    決裁: 'ご承認のほど、何卒よろしくお願い申し上げます。'
  };

  function tagOf(type, mode) { return mode === 'mail' ? MAIL_TAG[type] : type; }

  /*
   * 社外メール用の敬語の補正。決まった言い回しだけを、文の終わりで置き換える（意味を判断して書き直すものではない）。
   *   〜してください → 〜していただけますと幸いです／ご確認ください → ご確認いただけますと幸いです
   *   お願いします → お願い申し上げます／〜してほしい → 〜していただきたく存じます／〜したいです → 〜したく存じます
   * 文の途中の語や、ここに無い言い回しは変えない。もう一度かけても同じ結果になる。
   */
  var END = '(?=[。！？!?\\n]|$)';
  var POLITE_RULES = [
    [new RegExp('([てで])ください' + END, 'gm'), '$1いただけますと幸いです'],
    [new RegExp('ください' + END, 'gm'), 'いただけますと幸いです'],
    [new RegExp('お願いします' + END, 'gm'), 'お願い申し上げます'],
    [new RegExp('([てで])ほしい(?:です)?' + END, 'gm'), '$1いただきたく存じます'],
    [new RegExp('(?<=[しきぎちにびみりい])たいです' + END, 'gm'), 'たく存じます']
  ];
  function politeMail(s) {
    var t = String(s == null ? '' : s);
    POLITE_RULES.forEach(function (r) { t = t.replace(r[0], r[1]); });
    return t;
  }

  // 入力のそろえ方：改行をそろえ、行末の空白を除く
  function clean(s) {
    return String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n')
      .map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').trim();
  }

  // 文末に句点がなければ「。」を足す
  function endPeriod(s) {
    return /[。！？!?]$/.test(s) ? s : s + '。';
  }

  // タイトル：先頭に【種類】を自動で付ける（用件に同じタグがすでにあれば重ねない）
  // mode が mail のときは、【ご依頼】のように丁寧にする
  function buildTitle(type, youken, mode) {
    var y = clean(youken).replace(/\s+/g, ' ').replace(/^【[^】]*】\s*/, '');
    return '【' + tagOf(type, mode) + '】' + y;
  }

  function checkTitle(type, youken, mode) {
    var y = clean(youken);
    var label = mode === 'mail' ? '件名' : 'タイトル';
    if (y === '') return [{ level: 'info', text: '「用件」を入力すると、ここに' + label + 'の判定が出ます。' }];
    var tag = '【' + tagOf(type, mode) + '】';
    var full = buildTitle(type, y, mode);
    var n = len(full);
    var results = [];
    results.push(n <= TITLE_MAX
      ? { level: 'ok', text: label + 'の文字数：' + n + '文字（30文字以内）' }
      : { level: 'ng', text: label + 'が' + n + '文字です。30文字以内に短くしてください（あと' + (n - TITLE_MAX) + '文字）。' + tag + 'の' + len(tag) + '文字も数えます。' });
    results.push(/について/.test(y)
      ? { level: 'ng', text: '「〜について」は何を言いたいかが伝わりません。「〜のお願い」「〜の確認」など用件で締めてください。' }
      : { level: 'ok', text: '「〜について」は使っていません。' });
    return results;
  }

  function splitSentences(body) {
    return body.split(/(?<=[。！？!?])|\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function snippet(s) {
    var a = Array.from(s);
    return a.length > 40 ? a.slice(0, 40).join('') + '…' : s;
  }

  function checkBody(body) {
    var results = [];
    if (body.trim() === '') {
      return [{ level: 'info', text: '枠に文章を入力すると、ここに判定が出ます。' }];
    }
    var sentences = splitSentences(body);

    // ① 「て・り・し・が」で長くつながっている文
    var longOnes = [];
    sentences.forEach(function (s) {
      var links = (s.match(/[てりしが]、/g) || []).length; // 「、」のつなぎ目の数
      var n = len(s);
      if (links >= 2 || (links >= 1 && n > 60) || n > 90) longOnes.push(s);
    });
    if (longOnes.length === 0) {
      results.push({ level: 'ok', text: '「て・り・し・が」で長くつながった文はありません。' });
    } else {
      longOnes.forEach(function (s) {
        results.push({ level: 'ng', text: '長くつながっています：「' + snippet(s) + '」→ 句点（。）で区切り、1文1メッセージにしてください。' });
      });
    }

    // ② こそあど言葉
    var found = {};
    (body.match(KOSOADO) || []).forEach(function (w) { found[w] = (found[w] || 0) + 1; });
    var words = Object.keys(found);
    results.push(words.length === 0
      ? { level: 'ok', text: 'こそあど言葉（これ・それ等）はありません。' }
      : { level: 'ng', text: 'こそあど言葉があります：' + words.map(function (w) { return '「' + w + '」×' + found[w]; }).join('、') + ' → 指すものを具体的に書き直してください。' });

    // ③ 重複表現
    var dups = DUPLICATES.filter(function (d) { return body.indexOf(d) >= 0; });
    var yaku = body.match(/約[0-9０-９一二三四五六七八九十百千]+[^、。\s]{0,3}(ほど|くらい|ぐらい|程度)/);
    if (yaku) dups.push(yaku[0]);
    results.push(dups.length === 0
      ? { level: 'ok', text: '重複表現（まず最初 等）はありません。' }
      : { level: 'ng', text: '重複表現があります：' + dups.map(function (d) { return '「' + d + '」'; }).join('、') + ' → どちらか一方にしてください。' });

    return results;
  }

  // 入力のうち、本文として判定する部分（用件は除く。箇条書きは1項目ずつ）
  function bodyText(type, values) {
    var parts = [];
    TEMPLATES[type].fields.forEach(function (f) {
      if (f.role === 'title') return;
      if (f.kind === 'list') {
        (values[f.id] || []).forEach(function (it) { var c = clean(it); if (c) parts.push(c); });
      } else {
        var c = clean(values[f.id]);
        if (c) parts.push(c);
      }
    });
    return parts.join('\n');
  }

  // 空の必須枠の知らせ
  function checkRequired(type, values) {
    var missing = [];
    TEMPLATES[type].fields.forEach(function (f) {
      if (f.need && clean(values[f.id]) === '') missing.push(f.label.replace(/（.*$/, ''));
    });
    return missing.length === 0
      ? [{ level: 'ok', text: '必ず書く枠（用件・背景・結論）は埋まっています。' }]
      : [{ level: 'warn', text: 'まだ空の枠があります：' + missing.join('、') }];
  }

  /*
   * 理由（背景）と結論を、1つの自然な文につなぐ。「背景：」のような見出しは付けない。
   *   理由「明日、急用で休むため」＋結論「…変更してください。」→「明日、急用で休むため、…変更してください。」
   * 理由が「ため／ので／から」などで終わっていればそのままつなぐ。「ためです」は「ため」に直す。
   * 言い切りの文（「入ります」など）のときは、無理につながず「。そのため、」で続ける。
   */
  var REASON_STEM = /(ため|ので|から|ており|おり|ですが|ますが|まして)$/;
  function joinReason(reason, lead) {
    var r = clean(reason).replace(/\s*\n\s*/g, '').replace(/[。！.]+$/, '');
    r = r.replace(/(ためです|ためでした|ためだ)$/, 'ため').replace(/(からです|からだ)$/, 'から');
    if (!r) return lead;
    if (!lead) return endPeriod(r);
    if (REASON_STEM.test(r)) return r + '、' + lead;
    return r + '。そのため、' + lead;
  }

  // 社外メールでの期限の見出し（社内チャットは、枠のままの見出し）
  var MAIL_LABEL = { '期限': '回答希望期限', '回答期限': '回答希望期限', '決裁期限': '回答希望期限' };

  // 名乗り：「株式会社○○の叶」→「株式会社○○の叶です。」（堅すぎない「です」で終える）
  function buildSender(s) {
    var t = clean(s).replace(/\s*\n\s*/g, ' ');
    if (!t) return '';
    if (/[。！]$/.test(t)) return t;
    return t.replace(/(でございます|です)$/, '') + 'です。';
  }

  /*
   * 完成文を組み立てる（ピラミッド構成：結論を先に、理由は結論の文の中へ、詳細、期限、結び）
   * 「背景：」「理由：」のような見出しは使わない（理由は結論の文頭に自然につなぐ）。
   *   【社内チャット】                  【社外メール】
   *   【種類】用件                      件名：【ご依頼】用件
   *                                     宛名
   *                                     いつも大変お世話になっております。／名乗り
   *   理由のため、結論。                理由のため、結論。（敬語に補正）
   *   （補足の文）                      （補足の文）
   *   ■詳細・・・・                    ■詳細・・・・
   *   期限：…                          回答希望期限：…
   *   結びの定型文                      結びの定型文
   */
  function buildDocument(type, values, mode) {
    var mail = mode === 'mail';
    var polite = function (s) { return mail ? politeMail(s) : s; };
    var tpl = TEMPLATES[type];
    var youken = clean(values.youken);
    var any = false;
    tpl.fields.forEach(function (f) {
      if (f.kind === 'list') { if ((values[f.id] || []).some(function (x) { return clean(x) !== ''; })) any = true; }
      else if (clean(values[f.id]) !== '') any = true;
    });
    if (!any) return '';

    var title = buildTitle(type, youken || '（用件を入力してください）', mode);
    var blocks = [mail ? '件名：' + title : title];
    if (mail) {
      // 宛名・名乗りは任意。空でも、挨拶から始まる自然なメールにする
      var atena = clean(values.atena).replace(/\s*\n\s*/g, ' ');
      if (atena) blocks.push(atena);
      var sender = buildSender(values.sender);
      blocks.push(MAIL_GREETING + (sender ? '\n' + sender : ''));
    }

    var lead = tpl.fields.filter(function (f) { return f.role === 'lead'; })[0];
    var leadText = clean(values[lead.id]);
    var main = [];    // 主文：理由＋結論を1文に。続けて補足の文
    var tail = [];    // お願い・期限など、短い項目
    var lists = [];   // 箇条書き
    var leadSentence = leadText ? endPeriod(polite(leadText)) : '';
    var hasReason = tpl.fields.some(function (f) { return f.id === 'haikei'; });
    var first = hasReason ? joinReason(values.haikei, leadSentence) : leadSentence;
    if (first) main.push(first);

    tpl.fields.forEach(function (f) {
      if (f.role || f.id === 'haikei') return;
      if (f.kind === 'list') {
        var items = (values[f.id] || []).map(clean).filter(Boolean);
        if (items.length) lists.push('■' + f.out + '\n' + items.map(function (it) { return '・' + it.replace(/\n+/g, ' '); }).join('\n'));
        return;
      }
      var v = clean(values[f.id]);
      if (!v) return;
      if (f.kind === 'area') main.push(endPeriod(polite(v)));          // 自分の考え・効果など：見出しなしの文
      else if (f.id === 'onegai') tail.unshift(endPeriod(polite(v)));  // お願い：見出しなしの文
      else tail.push((mail && MAIL_LABEL[f.out] || f.out) + '：' + v);
    });

    if (main.length) blocks.push(main.join('\n'));
    lists.forEach(function (l) { blocks.push(l); });
    if (tail.length) blocks.push(tail.join('\n'));
    blocks.push(mail ? MAIL_CLOSER[type] : tpl.closer);
    return blocks.join('\n\n');
  }

  var api = {
    TYPES: TYPES, TITLE_MAX: TITLE_MAX, TEMPLATES: TEMPLATES,
    MODES: MODES, MODE_KEYS: MODE_KEYS, MAIL_TAG: MAIL_TAG, politeMail: politeMail,
    buildTitle: buildTitle, buildDocument: buildDocument, joinReason: joinReason,
    checkTitle: checkTitle, checkBody: checkBody, checkRequired: checkRequired,
    bodyText: bodyText, len: len
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Checks = api;
})(typeof window !== 'undefined' ? window : this);
