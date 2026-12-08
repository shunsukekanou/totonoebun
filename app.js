(function () {
  'use strict';
  var C = window.Checks;
  var $ = function (id) { return document.getElementById(id); };
  var current = C.TYPES[0];
  var mode = 'chat'; // 送り先：chat＝社内チャット用（最初）／mail＝社外メール用
  var values = { items: [''] }; // 入力した内容（種類を切り替えても、同じ名前の枠は残る）

  var typesEl = $('types'), formEl = $('form');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // 種類ボタン
  C.TYPES.forEach(function (t) {
    var b = el('button', '', '【' + t + '】');
    b.type = 'button';
    b.setAttribute('data-type', t);
    b.addEventListener('click', function () { setType(t); });
    typesEl.appendChild(b);
  });

  // 送り先ボタン（社内チャット用／社外メール用）
  var modesEl = $('modes');
  C.MODE_KEYS.forEach(function (m) {
    var b = el('button', '', C.MODES[m]);
    b.type = 'button';
    b.setAttribute('data-mode', m);
    b.addEventListener('click', function () { setMode(m); });
    modesEl.appendChild(b);
  });

  function setMode(m) {
    mode = m;
    Array.prototype.forEach.call(modesEl.children, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false');
    });
    $('modeNote').hidden = m !== 'mail';
    renderForm(); // 社外メール用のときだけ、宛名の枠を出す
    renderSamples(); // 見本ボタンも、送り先に合わせて切り替える
    update();
  }

  function setType(t) {
    current = t;
    Array.prototype.forEach.call(typesEl.children, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-type') === t ? 'true' : 'false');
    });
    renderForm();
    update();
  }

  // 入力枠を作る（種類を切り替えたときと、箇条書きの行を増減したときだけ作り直す）
  function renderForm() {
    formEl.textContent = '';
    if (mode === 'mail') {
      // 宛名・差出人（名乗り）はどちらも任意。空でも自然なメール文になる
      [
        { key: 'atena', label: '宛名（任意）', hint: '例：株式会社○○　○○様' },
        { key: 'sender', label: '差出人・名乗り（任意）', hint: '例：株式会社○○の叶（「です」は自動で付きます）' }
      ].forEach(function (d) {
        var w = el('div', 'field');
        var l = el('label', '', d.label);
        l.setAttribute('for', 'f_' + d.key);
        w.appendChild(l);
        var inp = el('input');
        inp.type = 'text'; inp.id = 'f_' + d.key; inp.autocomplete = 'off';
        inp.placeholder = d.hint;
        inp.value = values[d.key] || '';
        inp.addEventListener('input', function () { values[d.key] = inp.value; update(); });
        w.appendChild(inp);
        formEl.appendChild(w);
      });
    }
    C.TEMPLATES[current].fields.forEach(function (f, i) {
      var wrap = el('div', 'field');
      var id = 'f_' + f.id;
      var lab = el('label', '', (i + 1) + ' ' + f.label);
      lab.setAttribute('for', id);
      wrap.appendChild(lab);

      if (f.kind === 'list') {
        lab.removeAttribute('for');
        wrap.appendChild(buildList(f));
      } else {
        var input = f.kind === 'area' ? el('textarea') : el('input');
        if (f.kind === 'area') input.rows = 3; else input.type = 'text';
        input.id = id;
        input.placeholder = f.hint;
        input.autocomplete = 'off';
        input.value = values[f.id] || '';
        input.addEventListener('input', function () { values[f.id] = input.value; update(); });
        wrap.appendChild(input);
      }
      formEl.appendChild(wrap);
    });
  }

  // 箇条書き枠：［＋項目を追加］［削除］で行を増減
  function buildList(f) {
    var box = el('div', 'list');
    if (!values[f.id] || !values[f.id].length) values[f.id] = [''];
    values[f.id].forEach(function (text, idx) {
      var row = el('div', 'listrow');
      var input = el('input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.placeholder = f.hint;
      input.value = text;
      input.setAttribute('aria-label', f.label + ' ' + (idx + 1) + '行目');
      input.addEventListener('input', function () { values[f.id][idx] = input.value; update(); });
      var del = el('button', 'del', '削除');
      del.type = 'button';
      del.setAttribute('aria-label', (idx + 1) + '行目を削除');
      del.addEventListener('click', function () {
        values[f.id].splice(idx, 1);
        if (!values[f.id].length) values[f.id] = [''];
        renderForm(); update();
      });
      row.appendChild(input);
      row.appendChild(del);
      box.appendChild(row);
    });
    var add = el('button', 'add', '＋項目を追加');
    add.type = 'button';
    add.addEventListener('click', function () {
      values[f.id].push('');
      renderForm(); update();
      var inputs = formEl.querySelectorAll('.list .listrow input');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });
    box.appendChild(add);
    return box;
  }

  function render(ul, results) {
    ul.textContent = '';
    results.forEach(function (r) { ul.appendChild(el('li', r.level, r.text)); });
  }

  function update() {
    var title = C.buildTitle(current, values.youken || '', mode);
    var n = (values.youken || '').trim() ? C.len(title) : 0;
    $('countLabel').textContent = (mode === 'mail' ? '件名' : 'タイトル') + 'の文字数';
    var c = $('counter');
    c.textContent = n + ' / ' + C.TITLE_MAX;
    c.className = 'counter' + (n > C.TITLE_MAX ? ' over' : '');

    render($('titleChecks'), C.checkTitle(current, values.youken || '', mode).concat(C.checkRequired(current, values)));
    render($('bodyChecks'), C.checkBody(C.bodyText(current, values)));

    var text = C.buildDocument(current, values, mode);
    var pv = $('preview');
    pv.textContent = text || '左の枠を埋めると、ここに完成した文章が自動で表示されます。';
    pv.className = 'preview' + (text ? '' : ' empty');
  }

  // コピー（clipboard が使えない環境では、昔ながらの方法に切り替える）
  var timer;
  function say(msg, err, done) {
    var m = $('copyMsg');
    m.textContent = msg;
    m.className = 'copymsg' + (err ? ' err' : '');
    $('copy').classList.toggle('done', !!done);
    $('copy').textContent = done ? 'コピーしました ✔' : 'ワンクリックでコピー';
    clearTimeout(timer);
    if (done) timer = setTimeout(function () { say('', false, false); }, 2500);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  $('copy').addEventListener('click', function () {
    var text = C.buildDocument(current, values, mode);
    if (!text) { say('コピーする文章がまだありません。', true, false); return; }
    var fail = function () {
      if (fallbackCopy(text)) say('クリップボードにコピーしました。貼り付けて使えます。', false, true);
      else say('コピーできませんでした。完成文を選択して Ctrl+C を押してください。', true, false);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        say('クリップボードにコピーしました。貼り付けて使えます。', false, true);
      }, fail);
    } else { fail(); }
  });

  /* ---------- 設定（API キー）：このブラウザの localStorage にだけ保存する ---------- */
  var KEY_NAME = 'bunsho_kihon_api_key';
  var memKey = ''; // 保存できないブラウザでは、このページを開いている間だけ覚える
  function getKey() {
    try { return localStorage.getItem(KEY_NAME) || memKey; } catch (e) { return memKey; }
  }
  function storeKey(k) {
    try { localStorage.setItem(KEY_NAME, k); memKey = ''; return true; } catch (e) { memKey = k; return false; }
  }
  function clearKey() {
    memKey = '';
    try { localStorage.removeItem(KEY_NAME); } catch (e) { /* 何もしない */ }
  }

  var settingsEl = $('settings');
  function openSettings(open) {
    settingsEl.hidden = !open;
    $('settingsBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { showKeyStatus(); $('apiKey').focus(); }
  }
  function showKeyStatus(msg, warn) {
    var s = $('keyStatus');
    s.className = 'keystatus' + (warn ? ' warn' : '');
    s.textContent = msg || (getKey() ? 'API キーは保存されています（画面には表示しません）。' : 'API キーはまだ保存されていません。');
  }
  $('settingsBtn').addEventListener('click', function () { openSettings(settingsEl.hidden); });
  $('keySave').addEventListener('click', function () {
    var k = $('apiKey').value.replace(/\s+/g, '');
    if (!k) { showKeyStatus('キーが空です。貼り付けてから「保存」を押してください。', true); return; }
    if (!/^[\x21-\x7E]+$/.test(k)) { showKeyStatus('キーに全角の文字などが混ざっています。API キーだけを貼り付けてください。', true); return; }
    var ok = storeKey(k);
    $('apiKey').value = '';
    var warn = k.indexOf('sk-ant-') !== 0;
    showKeyStatus((ok ? '保存しました。' : 'このブラウザでは保存できないため、このページを開いている間だけ覚えます。') +
      (warn ? ' ※ キーは通常「sk-ant-」で始まります。合っているか確かめてください。' : ''), !ok || warn);
  });
  $('keyDelete').addEventListener('click', function () {
    clearKey(); $('apiKey').value = ''; showKeyStatus('保存したキーを削除しました。');
  });

  /* ---------- AIリライト ---------- */
  var busy = false, before = null;
  function setMsg(text, level) {
    var m = $('rewriteMsg');
    m.textContent = text || '';
    m.className = 'rewritemsg' + (level ? ' ' + level : '');
  }

  // opts.demo：デモの見本の結果（AI は使っていない）／opts.extras：種類固有の枠（例：共有の「お願い」）
  function applyAi(d, opts) {
    opts = opts || {};
    before = JSON.stringify({ current: current, values: values });
    var type = d.type || current;
    if (opts.extras) Object.keys(opts.extras).forEach(function (k) { values[k] = opts.extras[k]; });
    values.youken = d.youken;
    values.haikei = d.haikei;
    values.ketsuron = d.ketsuron;
    var items = d.items.slice();
    var hasKigen = C.TEMPLATES[type].fields.some(function (f) { return f.id === 'kigen'; });
    if (hasKigen) values.kigen = d.kigen;
    else if (d.kigen) items.push('期限：' + d.kigen); // 【共有】には期限の枠がないため、詳細に入れる
    values.items = items.length ? items : [''];
    setType(type);
    $('undoBtn').hidden = false;
    var empty = [];
    if (!d.haikei) empty.push('背景');
    if (!d.ketsuron) empty.push('結論');
    $('demoNote').hidden = !opts.demo; // デモのときだけ「デモ動作です」の案内を出す
    var tag = '【' + (mode === 'mail' ? C.MAIL_TAG[type] : type) + '】'; // メール用のときは【ご依頼】など
    setMsg((opts.demo ? 'デモの見本の結果を、' + tag + 'として枠に入れました。' : 'AI が' + tag + 'として枠を埋めました。') +
      '内容を確認し、必要なら直してください。' +
      (d.type ? '' : '（種類は読み取れなかったため、そのままにしています）') +
      (empty.length ? '「' + empty.join('」「') + '」は下書きに書かれていなかったため空です。' : ''), empty.length ? 'warn' : '');
    $('doneGuide').hidden = false;
    goToResult();
  }

  // 完成文（③）の場所へ案内する（デプロイナウ版で追加）。下書き欄は変わらないので、完成文が下にあることを知らせる
  // 順番（①種類 → ②枠 → ③完成文）が分かるよう、①の位置まで戻し、①→②→③の順に枠を光らせる。③は目立つ枠を残す
  function flash(id) {
    var c = $(id);
    c.classList.remove('flash');
    void c.offsetWidth;
    c.classList.add('flash');
  }
  function goToResult() {
    $('typeCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    flash('typeCard');
    setTimeout(function () { flash('inputCard'); }, 900);
    setTimeout(function () { flash('resultCard'); }, 1800);
    $('resultCard').classList.add('done');
  }
  // 案内ボタンを押したときは、③へ直接移動する
  $('doneGuide').addEventListener('click', function () {
    $('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    flash('resultCard');
  });

  // 見本ボタン：押すと下書き欄に見本のメモが入る。送り先（チャット／メール）に合わせて、ボタンと入るメモが切り替わる
  var samplesEl = $('samples');
  function renderSamples() {
    samplesEl.textContent = '';
    window.DemoMode.list(mode).forEach(function (s) {
      var b = el('button', '', s.label);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (busy) return;
        $('draft').value = s.draft;
        setMsg('見本のメモを入れました。［AIでリライトする］を押してください。', '');
        $('draft').focus();
      });
      samplesEl.appendChild(b);
    });
  }

  function startBusy() { busy = true; $('rewriteBtn').disabled = true; $('rewriteBtn').textContent = 'リライト中…'; }
  function endBusy() { busy = false; $('rewriteBtn').disabled = false; $('rewriteBtn').textContent = 'AIでリライトする'; }

  $('rewriteBtn').addEventListener('click', function () {
    if (busy) return;
    var draft = $('draft').value;
    setMsg('', '');
    $('doneGuide').hidden = true;
    $('resultCard').classList.remove('done');
    if (!draft.trim()) {
      setMsg('下書きが空です。「見本を試す」のボタンを押すか、メモを貼り付けてください。', 'err');
      return;
    }
    var key = getKey();

    // キー未設定：エラーにせず、デモ（体験）モードで動かす。AI は使わず、見本のメモだけを整える。
    if (!key) {
      var demo = window.DemoMode.find(draft);
      if (!demo) {
        setMsg('いまはデモ動作のため、「見本を試す」の3つのメモだけ整えられます。自由な文章をリライトするには、右上の「⚙ 設定」で API キーを保存してください。', 'warn');
        return;
      }
      startBusy();
      setTimeout(function () {
        endBusy();
        applyAi(demo.result, { demo: true, extras: demo.result.extras });
      }, window.DemoMode.DELAY_MS);
      return;
    }

    // キーあり：本物の AI（Claude API）
    startBusy();
    window.AiRewrite.rewrite(draft, key, C.TYPES).then(function (r) {
      endBusy();
      if (!r.ok) {
        setMsg(r.message + (r.needKey ? ' 右上の「⚙ 設定」でキーを保存してください。' : ''), 'err');
        if (r.needKey) openSettings(true);
        return;
      }
      applyAi(r.data);
    });
  });

  $('undoBtn').addEventListener('click', function () {
    if (!before) return;
    var b = JSON.parse(before);
    values = b.values;
    before = null;
    $('undoBtn').hidden = true;
    $('doneGuide').hidden = true;
    $('resultCard').classList.remove('done');
    setType(b.current);
    setMsg('リライト前の状態に戻しました。', '');
  });

  setMode(mode);
  setType(current);
})();
