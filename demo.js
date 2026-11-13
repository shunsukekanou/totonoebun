/*
 * デモ（体験）モード：API キーなし・通信なしで、見本のメモだけを整える。
 * ※ AI は使っていない。あらかじめ用意した結果を出すだけ（画面にもそう書く）。
 * 見本のメモと一致しない文章は整えない（偽の結果を出して「何でも整う」と誤解させないため）。
 * 結果の形は ai.js の返事と同じ（type・youken・haikei・ketsuron・items・kigen）。extras は種類固有の枠（例：共有の「お願い」）。
 * 見本の人名は仮名（Aさん・Bさん）。実名にするときはここだけ直す。
 */
(function (root) {
  'use strict';

  var DELAY_MS = 1000; // 「リライト中…」を見せる時間

  var SAMPLES = [
    {
      id: 'irai',
      label: '見本1：清掃分担の変更（依頼）',
      draft: '明日急用で休むのでフィルター清掃はAさんがブラッシング、Bさんが洗浄で始業前までにやって',
      result: {
        type: '依頼',
        youken: 'フィルター清掃の分担変更のお願い',
        haikei: '明日、急用で休むため',
        ketsuron: '下記のとおりフィルター清掃の分担を変更してください。',
        items: ['Aさん：ブラッシング', 'Bさん：洗浄'],
        kigen: '明日の始業前まで'
      }
    },
    {
      id: 'soudan',
      label: '見本2：指導担当の決め方（相談）',
      draft: '来月から新人が2人入るんだけど、指導担当を1人にするか2人で分けるか迷ってる。1人だと負担が重そうだし、2人だと教え方がバラつくかも。今週中に意見ほしい',
      result: {
        type: '相談',
        youken: '新人の指導担当の決め方の相談',
        haikei: '来月から新人が2名入るため',
        ketsuron: '指導担当を1名にするか、2名で分けるか、ご意見をお願いします。',
        items: ['案A：1名で担当（負担が重くなる）', '案B：2名で分担（教え方にばらつきが出るおそれ）'],
        kigen: '今週中'
      }
    },
    {
      id: 'kyoyu',
      label: '見本3：月次点検の結果（共有）',
      draft: '月次点検終わった。異常なし。実施日は11/10で、対象は研削盤3台とコンプレッサー。特に対応はいらない',
      result: {
        type: '共有',
        youken: '月次点検の結果',
        haikei: '11月10日の月次点検が完了したため',
        ketsuron: '結果を共有します。異常は見つかりませんでした。',
        items: ['実施日：11月10日', '対象：研削盤3台、コンプレッサー'],
        kigen: '',
        extras: { onegai: '対応は不要です' }
      }
    }
  ];

  /*
   * 社外メール用の見本（取引先とのやり取り。会社名は伏せ字「株式会社○○」）。
   * 宛名は extras.atena に入れる（社外メール用の「宛名」の枠）。見本1の中身は指示書 #6 のとおり。
   */
  var MAIL_SAMPLES = [
    {
      id: 'mail_irai',
      label: '見本1：砥石の見積もり依頼（ご依頼）',
      draft: 'いつもの砥石屋さんに、研削用の砥石2枚の見積もりを至急ほしい。仕様は前回と同じ。今週金曜までに回答お願い',
      result: {
        type: '依頼',
        youken: '研削砥石のお見積もりのお願い',
        haikei: '研削用の砥石が至急必要となったため',
        ketsuron: 'お見積もりを下記のとおりお願いしたく、ご連絡いたしました。',
        items: ['品名：研削用の砥石', '数量：2枚', '仕様：前回のお見積もりと同じ'],
        kigen: '今週金曜日まで',
        extras: { atena: '株式会社○○砥石商会　営業担当様', sender: '株式会社○○の叶' }
      }
    },
    {
      id: 'mail_soudan',
      label: '見本2：納期の相談（ご相談）',
      draft: '先月発注した治具の納期が、材料が入らなくて2週間遅れそうと言われた。生産計画に影響が出るので、前倒しできないか、無理なら分納できないか相談したい。来週火曜までに返事ほしい',
      result: {
        type: '相談',
        youken: '治具の納期のご相談',
        haikei: '先月発注した治具の納期が、材料の入荷遅れで2週間遅れる見込みと伺ったため',
        ketsuron: '前倒しまたは分納が可能か、ご相談したくご連絡いたしました。',
        items: ['案A：納期の前倒し', '案B：分納（先行して一部を納入）'],
        kigen: '来週火曜日まで',
        extras: { atena: '株式会社○○製作所　ご担当者様', sender: '株式会社○○の叶' }
      }
    },
    {
      id: 'mail_kyoyu',
      label: '見本3：注文書の送付（ご共有）',
      draft: '注文書できたので送る。研削用の砥石2枚、希望納期は12月10日。内容を確認して、受領の連絡ほしい',
      result: {
        type: '共有',
        youken: '注文書の送付',
        haikei: 'お見積もりの内容を踏まえ、発注することとしたため',
        ketsuron: '下記の内容で注文書をお送りいたします。',
        items: ['品名：研削用の砥石', '数量：2枚', '希望納期：12月10日'],
        kigen: '',
        extras: { atena: '株式会社○○砥石商会　営業担当様', sender: '株式会社○○の叶', onegai: 'お手数ですが、受領のご連絡をいただけますと幸いです' }
      }
    }
  ];

  // 送り先に合わせた見本の一覧（chat＝社内チャット用／mail＝社外メール用）
  function list(mode) { return mode === 'mail' ? MAIL_SAMPLES : SAMPLES; }

  // 空白・改行の違いだけは同じ文章として扱う
  function norm(s) { return String(s || '').replace(/\s+/g, ''); }

  // 下書きが見本（社内・社外のどちらでも）と一致すればその見本を返す。一致しなければ null。
  function find(draft) {
    var d = norm(draft);
    if (!d) return null;
    var all = SAMPLES.concat(MAIL_SAMPLES);
    for (var i = 0; i < all.length; i++) {
      if (norm(all[i].draft) === d) return all[i];
    }
    return null;
  }

  var api = { SAMPLES: SAMPLES, MAIL_SAMPLES: MAIL_SAMPLES, DELAY_MS: DELAY_MS, list: list, find: find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DemoMode = api;
})(typeof window !== 'undefined' ? window : this);
