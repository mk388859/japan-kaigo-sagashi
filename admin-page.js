// admin.html の画面の動き（SECURITY_V1: 読み込みの決まりのため、HTML の中から外に出した）
import { F, start, EMU, ITEMS, APP_STATUS, REV_STATUS, esc, yearLabel, day, $, loginHtml, wireLogin, finishMailLogin } from './fb.js';

const fb = start();
const app = $('#app');
if (!fb) app.innerHTML = '<p>Firebase の設定（fb.js の FB_CONFIG）がまだ入っていません。</p>';
else {
  const { auth, db } = fb;
  await finishMailLogin(auth);
  let EX = {}, RV = [], u = null;
  F.onAuthStateChanged(auth, async user => {
    u = user;
    if (!u) { app.innerHTML = loginHtml(); wireLogin(auth); return; }
    const isAdmin = await F.getDoc(F.doc(db, 'admins', u.uid)).then(s => s.exists()).catch(() => false);
    if (!isAdmin) {
      app.innerHTML = `<div class="box"><p>${esc(u.email)} は運営者として登録されていません。</p>
      <p class="small">運営者にするには、Firebase の画面の Firestore で、コレクション <code>admins</code> に、ドキュメント ID <code>${esc(u.uid)}</code> の文書を作ってください（中身は空でかまいません）。</p>
      <button class="btn lite" id="out">ログアウト</button></div>`;
      $('#out').onclick = () => F.signOut(auth); return;
    }
    await load(); render();
  });

  async function load() {
    const [e, r] = await Promise.all([F.getDocs(F.collection(db, 'experts')), F.getDocs(F.collection(db, 'reviews'))]);
    EX = Object.fromEntries(e.docs.map(s => [s.id, s.data()]));
    RV = r.docs.map(s => ({ id: s.id, ...s.data() }));
  }
  const count = (list, st) => list.filter(x => x.status === st).length;
  let tab = 'ex', fEx = 'pending', fRv = 'pending';

  function render() {
    const exs = Object.entries(EX).map(([id, d]) => ({ id, ...d }));
    app.innerHTML = `<p class="small">${esc(u.email)}（運営者）　<button class="btn lite" id="out">ログアウト</button>　<button class="btn lite" id="reload">読み直す</button></p>
    <div class="row" role="tablist"><button class="btn ${tab === 'ex' ? '' : 'sub2'}" data-tab="ex">登録の申請（審査待ち ${count(exs, 'pending')}）</button>
    <button class="btn ${tab === 'rv' ? '' : 'sub2'}" data-tab="rv">評価（確認待ち ${count(RV, 'pending')}）</button>
    <button class="btn ${tab === 'out' ? '' : 'sub2'}" data-tab="out">書き出す</button></div>
    <div id="pane"></div>`;
    $('#out').onclick = () => F.signOut(auth);
    $('#reload').onclick = async () => { await load(); render(); };
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => { tab = b.dataset.tab; await load(); render(); });
    ({ ex: paneEx, rv: paneRv, out: paneOut })[tab](exs);
  }
  const filter = (cur, map, id) => `<label>表示する <select id="${id}">${[['all', 'すべて'], ...Object.entries(map)].map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;

  // 公表システムの事業所のページ（居宅介護支援として開く）
  const kouhyou = no => /^\d{10}$/.test(no) ? `https://www.kaigokensaku.mhlw.go.jp/${no.slice(0, 2)}/index.php?action_kouhyou_detail_001_kani=true&JigyosyoCd=${no}-00&ServiceCd=430` : '';

  function paneEx(exs) {
    const list = exs.filter(x => fEx === 'all' || x.status === fEx).sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
    $('#pane').innerHTML = `<div class="notice"><b>在籍の確かめ方</b>：申請に書かれた番号ではなく、公表システムや病院の公式サイトに載っている<b>事業所の代表の電話番号</b>にかけ、「○○さんが在籍しているか」だけをうかがいます。確かめた日と、話した相手（役職など）をメモに残してください。</div>
    ${filter(fEx, APP_STATUS, 'fEx')}
    <ul class="list">${list.map(x => {
      const k = kouhyou(x.officeNo), nrv = RV.filter(r => r.uid === x.id).length;
      return `<li data-id="${esc(x.id)}"><b>${esc(x.name)}</b>　<span class="st ${x.status}">${APP_STATUS[x.status]}</span>
      <dl class="kv"><dt>職種</dt><dd>${esc(x.job)}</dd><dt>資格の登録番号</dt><dd>${esc(x.license) || '－'}</dd>
      <dt>事業所</dt><dd>${esc(x.office)}（${esc(x.city)}）</dd>
      <dt>事業所番号</dt><dd>${esc(x.officeNo) || '－'}${k ? `　<a href="${esc(k)}" target="_blank" rel="noopener">公表システムで見る</a>` : `　<a href="https://www.kaigokensaku.mhlw.go.jp/" target="_blank" rel="noopener">公表システムで探す</a>`}</dd>
      <dt>メール</dt><dd>${esc(x.email)}</dd><dt>申請日</dt><dd>${day(x.createdAt)}${x.updatedAt?.seconds !== x.createdAt?.seconds ? `（直した日 ${day(x.updatedAt)}）` : ''}</dd>
      <dt>評価</dt><dd>${nrv}件</dd>${x.checkedAt ? `<dt>確認</dt><dd>${day(x.checkedAt)}</dd>` : ''}</dl>
      <div class="row"><input type="text" class="note" maxlength="400" placeholder="メモ（例：12/10 事業所の代表番号に電話、管理者の方に在籍を確認）" value="${esc(x.checkNote)}" aria-label="メモ">
      <button class="btn ok" data-st="approved">在籍を確かめた（登録する）</button><button class="btn ng" data-st="rejected">登録しない</button>
      <button class="btn lite" data-st="suspended">止める</button><button class="btn lite" data-st="pending">審査待ちに戻す</button></div></li>`;
    }).join('') || '<li class="small">ありません</li>'}</ul>`;
    $('#fEx').onchange = e => { fEx = e.target.value; render(); };
    $('#pane').querySelectorAll('[data-st]').forEach(b => b.onclick = async () => {
      const li = b.closest('li'), id = li.dataset.id, note = li.querySelector('.note').value.trim();
      if (b.dataset.st === 'approved' && !note) { alert('確かめた日と相手をメモに書いてください'); return; }
      try {
        await F.updateDoc(F.doc(db, 'experts', id), { status: b.dataset.st, checkNote: note, checkedAt: F.serverTimestamp(), checkedBy: u.uid });
        await load(); render();
      } catch (e) { alert('保存できませんでした（' + (e.code || e.message) + '）'); }
    });
  }

  const REASONS = ['人が特定できることがある', '確かめられない断定・伝え聞いた話', '施設の関係者', '同じ人の重ねての回答', 'その他'];
  function paneRv() {
    const list = RV.filter(x => fRv === 'all' || x.status === fRv).sort((a, b) => (a.updatedAt?.seconds || 0) - (b.updatedAt?.seconds || 0));
    $('#pane').innerHTML = `<p class="small">評価が集計に使われるのは「可」を付けたものだけです。同じ施設に3件以上そろうと載ります。自由記述（確かめるとよいこと）はサイトに載せません。</p>
    ${filter(fRv, REV_STATUS, 'fRv')}
    <ul class="list">${list.map(x => {
      const e = EX[x.uid] || {};
      return `<li data-id="${esc(x.id)}"><b>${esc(x.facName)}</b> <span class="small">${esc(x.facId)}</span>　<span class="st ${x.status}">${REV_STATUS[x.status]}</span>
      <dl class="kv"><dt>書いた人</dt><dd>${esc(e.name || '（登録なし）')}・${esc(e.job || '')}・${esc(e.office || '')}　<span class="st ${e.status}">${APP_STATUS[e.status] || ''}</span></dd>
      <dt>関わり</dt><dd>${yearLabel(x.year)}・${esc(x.involve)}</dd>
      <dt>点</dt><dd>${ITEMS.map((it, k) => `${esc(it)} <b>${x.scores[k] || '－'}</b>`).join('　')}</dd>
      <dt>質問</dt><dd>見学：${esc(x.visit) || '－'}　返事：${esc(x.reply) || '－'}　入居まで：${esc(x.wait) || '－'}</dd>
      <dt>向いている方</dt><dd>${(x.fit || []).map(esc).join('、') || '－'}</dd>
      <dt>記述</dt><dd>${esc(x.tip) || '－'}</dd><dt>書いた日</dt><dd>${day(x.updatedAt)}</dd>${x.reason ? `<dt>理由</dt><dd>${esc(x.reason)}</dd>` : ''}</dl>
      <div class="row"><button class="btn ok" data-st="ok">可（集計に使う）</button>
      <select class="why" aria-label="使わない理由">${REASONS.map(r => `<option${x.reason === r ? ' selected' : ''}>${r}</option>`).join('')}</select><button class="btn ng" data-st="ng">不可</button>
      <button class="btn lite" data-st="pending">確認待ちに戻す</button><button class="btn lite" data-del>消す</button></div></li>`;
    }).join('') || '<li class="small">ありません</li>'}</ul>`;
    $('#fRv').onchange = e => { fRv = e.target.value; render(); };
    $('#pane').querySelectorAll('[data-st]').forEach(b => b.onclick = async () => {
      const li = b.closest('li'), st = b.dataset.st;
      try {
        await F.updateDoc(F.doc(db, 'reviews', li.dataset.id), { status: st, reason: st === 'ng' ? li.querySelector('.why').value : '', checkedAt: F.serverTimestamp(), checkedBy: u.uid });
        await load(); render();
      } catch (e) { alert('保存できませんでした（' + (e.code || e.message) + '）'); }
    });
    $('#pane').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('この評価を消しますか？（書いた人の申し出や、保存の期間を過ぎたとき）')) return;
      await F.deleteDoc(F.doc(db, 'reviews', b.closest('li').dataset.id)); await load(); render();
    });
  }

  // build_reviews.py がそのまま読める形（フォームの回答シートと同じ見出し）で書き出す
  function paneOut() {
    const ok = RV.filter(x => x.status === 'ok' && (EX[x.uid] || {}).status === 'approved');
    $('#pane').innerHTML = `<div class="box"><p>「可」を付けた評価のうち、書いた人の登録が有効なもの <b>${ok.length}件</b> を CSV にします。この CSV から reviews.json を作ってサイトに載せます（build_reviews.py）。</p>
    <p class="small">CSV には事業所名や名前は入れません。</p><button class="btn" id="dl">CSV を書き出す</button></div>`;
    $('#dl').onclick = () => {
      const head = ['タイムスタンプ', '施設の番号', '施設名', '関わった時期', '関わり方', ...ITEMS, '見学を受け付けていたか', '問い合わせから返事まで', '申し込みから入居まで', '向いていると思う方', '掲載'];
      // SECURITY_V1 = + - @ で始まる値は、表計算ソフトで式にならないよう先頭に ' を付ける
      const q = v => { if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      const rows = ok.map(x => [day(x.updatedAt), x.facId, x.facName, x.year + '年', x.involve, ...x.scores.map(s => s ? String(s) : 'わからない'), x.visit, x.reply, x.wait, (x.fit || []).join(', '), '可']);
      const csv = '﻿' + [head, ...rows].map(r => r.map(v => q(String(v ?? ''))).join(',')).join('\n') + '\n';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = `reviews_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    };
  }
}
