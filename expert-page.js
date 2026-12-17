// expert.html の画面の動き（SECURITY_V1: 読み込みの決まりのため、HTML の中から外に出した）
import { F, start, EMU, JOBS, ITEMS, INVOLVE, VISIT, REPLY, WAIT, FIT, CONFIRM, APP_STATUS, REV_STATUS, esc, thisYear, yearLabel, day, $, loginHtml, wireLogin, finishMailLogin } from './fb.js';

const QS = new URLSearchParams(location.search);
const FAC = QS.get('id') && /^[0-9A-Za-z-]{1,40}$/.test(QS.get('id')) ? { id: QS.get('id'), name: (QS.get('name') || '').slice(0, 120) } : null;
const fb = start();
const app = $('#app');
if (!fb) {
  app.innerHTML = '<div class="box"><p>登録と評価の受け付けは、準備中です。もうしばらくお待ちください。</p></div>';
} else {
  const { auth, db } = fb;
  await finishMailLogin(auth);
  F.onAuthStateChanged(auth, u => show(u).catch(e => { app.innerHTML = `<div class="box"><p class="msg">読み込めませんでした（${esc(e.code || e.message)}）。時間をおいて開き直してください。</p></div>`; }));

  async function show(u) {
    if (!u) {
      app.innerHTML = (FAC ? `<div class="notice">「${esc(FAC.name || FAC.id)}」の評価を書くには、ログインしてください。</div>` : '')
        + loginHtml() + '<p class="small">はじめての方も、ログインしてから登録の申請ができます。</p>';
      wireLogin(auth); return;
    }
    const ref = F.doc(db, 'experts', u.uid);
    const ex = (await F.getDoc(ref)).data();
    const head = `<p class="small">${esc(u.email)} でログインしています　<button class="btn lite" id="out">ログアウト</button></p>`;
    if (!ex || ex.status === 'rejected' && QS.has('edit') || ex.status === 'pending' && QS.has('edit')) return applyForm(u, ex, head);
    if (ex.status !== 'approved') {
      const msg = {
        pending: '登録の申請を受け付けました。運営者が事業所にお電話して確かめたあと、このページで評価が書けるようになります。数日かかることがあります。',
        rejected: '登録できませんでした。在籍を確かめられなかったか、決まりに合わなかったためです。内容を直して、もう一度申請できます。',
        suspended: '登録を止めています。くわしくはお問い合わせください。',
      }[ex.status];
      app.innerHTML = head + `<div class="box"><p><span class="st ${ex.status}">${APP_STATUS[ex.status]}</span></p><p>${msg}</p>
        ${ex.status !== 'suspended' ? '<p><a class="btn sub2" href="?edit">申請の内容を直す</a></p>' : ''}
        ${FAC ? `<p class="small">評価したい施設（${esc(FAC.name || FAC.id)}）は、登録が済んだあとに、施設の一覧の「この施設の評価を書く」からもう一度開いてください。</p>` : ''}</div>` + leaveHtml();
      wire(u); return;
    }
    if (FAC) return reviewForm(u, ex, head);
    return myReviews(u, ex, head);
  }

  function wire(u) {
    $('#out') && ($('#out').onclick = () => F.signOut(auth));
    $('#leave') && ($('#leave').onclick = () => leave(u));
  }
  const leaveHtml = () => '<p class="small" style="margin-top:28px">登録と評価をすべて消すときは <button class="btn lite" id="leave">登録を消す</button></p>';

  // ---- 登録の申請 ----
  function applyForm(u, ex, head) {
    const v = ex || {};
    app.innerHTML = head + `<form class="box" id="ap"><h2 class="sub">登録の申請</h2>
    <p class="small">運営者が在籍を確かめるためだけに使います。サイトには載せません。</p>
    <label>お名前 <input type="text" name="name" required maxlength="40" value="${esc(v.name)}" autocomplete="name"></label>
    <label>職種 <select name="job" required>${JOBS.map(j => `<option${v.job === j ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select></label>
    <label>資格の登録番号 <span class="small">（任意。介護支援専門員の登録番号など）</span><input type="text" name="license" maxlength="30" value="${esc(v.license)}"></label>
    <label>所属する事業所・病院の名前 <input type="text" name="office" required maxlength="80" value="${esc(v.office)}" placeholder="例：○○居宅介護支援事業所"></label>
    <label>事業所番号 <span class="small">（介護保険の10桁。ケアマネジャーの方は必須、ほかの方はあれば）</span><input type="text" name="officeNo" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" value="${esc(v.officeNo)}"></label>
    <label>事業所の市区町村 <input type="text" name="city" required maxlength="40" value="${esc(v.city)}" placeholder="例：三重県津市"></label>
    <p class="small">連絡先のメール：${esc(u.email)}（ログインに使ったもの）。在籍の確認は、事業所の代表の電話番号にお電話します。</p>
    <fieldset><legend>確認（どちらにもチェック）</legend><label><input type="checkbox" required> 上の内容は正しく、<a href="terms.html" target="_blank">利用規約</a>と<a href="privacy.html#reviews" target="_blank">プライバシーポリシー</a>に同意します</label><label><input type="checkbox" required> 在籍の確認のため、運営者が事業所の代表の電話番号に連絡し、私の名前と職種を伝えることに同意します</label></fieldset>
    <p><button class="btn">申請する</button> <span id="apMsg" class="msg" role="status"></span></p></form>`;
    wire(u);
    $('#ap').onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      for (const k in d) d[k] = d[k].trim();
      if (d.job === 'ケアマネジャー' && !/^\d{10}$/.test(d.officeNo)) { $('#apMsg').textContent = 'ケアマネジャーの方は事業所番号（10桁）を入れてください'; return; }
      const now = F.serverTimestamp();
      const doc = { name: d.name, job: d.job, license: d.license, office: d.office, officeNo: d.officeNo, city: d.city, email: u.email, status: 'pending', updatedAt: now };
      try {
        if (ex) await F.updateDoc(F.doc(db, 'experts', u.uid), doc);
        else await F.setDoc(F.doc(db, 'experts', u.uid), { ...doc, createdAt: now });
        history.replaceState(null, '', location.pathname + (FAC ? `?id=${encodeURIComponent(FAC.id)}&name=${encodeURIComponent(FAC.name)}` : '') + (EMU ? (FAC ? '&' : '?') + 'emu' : ''));
        QS.delete('edit');
        show(u);
      } catch (err) { $('#apMsg').textContent = '送れませんでした（' + (err.code || err.message) + '）'; }
    };
  }

  // ---- 評価を書く ----
  async function reviewForm(u, ex, head) {
    const rid = `${u.uid}_${FAC.id}`, ref = F.doc(db, 'reviews', rid);
    const old = (await F.getDoc(ref)).data();
    const r = old || {}, Y = thisYear();
    const radios = (name, list, cur) => list.map(x => `<label><input type="radio" name="${name}" value="${esc(x)}"${cur === x ? ' checked' : ''}> ${esc(x)}</label>`).join('');
    const years = [[Y, Y + '年'], [Y - 1, (Y - 1) + '年'], [Y - 2, (Y - 2) + '年'], [Y - 3, `${Y - 2}年より前（集計には使いません）`]];
    app.innerHTML = head + `<form class="box" id="rv"><h2 class="sub">${esc(FAC.name || FAC.id)} の評価</h2>
    <p class="small">施設の番号 ${esc(FAC.id)}${old ? `　前に書いた評価（${day(old.updatedAt)}）を直せます。直すと、運営者の確認待ちに戻ります。` : ''}</p>
    <fieldset><legend>いちばん最近、この施設に関わった年</legend>${years.map(([y, t]) => `<label><input type="radio" name="year" value="${y}" required${(r.year === y || (y === Y - 3 && r.year < Y - 2)) ? ' checked' : ''}> ${t}</label>`).join('')}</fieldset>
    <fieldset><legend>関わり方</legend>${radios('involve', INVOLVE, r.involve).replace('type="radio"', 'type="radio" required')}</fieldset>
    <h3>施設の評価</h3><p class="small">5がとてもよい、1がよくないです。関わっていない項目は「わからない」を選んでください。</p>
    <div class="grid"><table><thead><tr><th></th><th>5<br><span class="small">とてもよい</span></th><th>4</th><th>3</th><th>2</th><th>1<br><span class="small">よくない</span></th><th>わから<br>ない</th></tr></thead><tbody>
    ${ITEMS.map((it, k) => `<tr><td>${esc(it)}</td>${[5, 4, 3, 2, 1, 0].map(s => `<td><label><input type="radio" name="s${k}" value="${s}" required aria-label="${esc(it)} ${s || 'わからない'}"${r.scores && r.scores[k] === s ? ' checked' : ''}></label></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <fieldset><legend>見学を受け付けていたか</legend>${radios('visit', VISIT, r.visit)}</fieldset>
    <fieldset><legend>問い合わせから返事まで</legend>${radios('reply', REPLY, r.reply)}</fieldset>
    <fieldset><legend>申し込みから入居まで</legend>${radios('wait', WAIT, r.wait)}</fieldset>
    <fieldset><legend>向いていると思う方（いくつでも）</legend>${FIT.map(x => `<label><input type="checkbox" name="fit" value="${esc(x)}"${(r.fit || []).includes(x) ? ' checked' : ''}> ${esc(x)}</label>`).join('')}</fieldset>
    <label>入居を考えている方が、前に確かめるとよいこと <span class="small">（任意。400字まで。そのまま載せることはありません。利用者・家族・職員が分かることは書かず、守秘義務と勤め先の決まりを守ってください）</span><textarea name="tip" maxlength="400">${esc(r.tip)}</textarea></label>
    <fieldset><legend>確認（すべてにチェック）</legend>${CONFIRM.map(c => `<label><input type="checkbox" required${old ? ' checked' : ''}> ${esc(c)}</label>`).join('')}</fieldset>
    <p><button class="btn">${old ? '直して送る' : '送る'}</button> <span id="rvMsg" class="msg" role="status"></span></p>
    ${old ? '<p><button type="button" class="btn lite" id="del">この評価を消す</button></p>' : ''}</form>
    <p><a href="${EMU ? '?emu' : 'expert.html'}">自分が書いた評価の一覧</a></p>`;
    wire(u);
    $('#rv').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), now = F.serverTimestamp();
      const d = { uid: u.uid, facId: FAC.id, facName: FAC.name || FAC.id, year: +f.get('year'), involve: f.get('involve'),
        scores: ITEMS.map((_, k) => +f.get('s' + k)), visit: f.get('visit') || '', reply: f.get('reply') || '', wait: f.get('wait') || '',
        fit: f.getAll('fit'), tip: (f.get('tip') || '').trim(), confirm: true, status: 'pending', updatedAt: now };
      try {
        if (old) await F.updateDoc(ref, d); else await F.setDoc(ref, { ...d, createdAt: now });
        app.innerHTML = head + `<div class="box"><p class="msg">受け付けました。ありがとうございます。</p><p>運営者が目を通したあと、同じ施設の評価が3件以上集まったときに集計して載せます。</p><p><a href="./">施設の一覧にもどる</a>　<a href="${EMU ? '?emu' : 'expert.html'}">自分が書いた評価の一覧</a></p></div>`;
        wire(u);
      } catch (err) { $('#rvMsg').textContent = '送れませんでした（' + (err.code || err.message) + '）'; }
    };
    $('#del') && ($('#del').onclick = async () => { if (!confirm('この評価を消しますか？')) return; await F.deleteDoc(ref); show(u); });
  }

  // ---- 自分の評価の一覧 ----
  async function myReviews(u, ex, head) {
    const snap = await F.getDocs(F.query(F.collection(db, 'reviews'), F.where('uid', '==', u.uid)));
    const rows = snap.docs.map(s => s.data()).sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
    const link = r => `expert.html?id=${encodeURIComponent(r.facId)}&name=${encodeURIComponent(r.facName)}${EMU ? '&emu' : ''}`;
    app.innerHTML = head + `<div class="box"><p><span class="st approved">登録済み</span>　${esc(ex.name)}（${esc(ex.job)}、${esc(ex.office)}）</p>
    <p>評価を書くときは、<a href="./">施設をさがす</a>で施設を出して、カードの「この施設の評価を書く（専門職の方）」を押してください。</p></div>
    <h2>自分が書いた評価 <span class="small">${rows.length}件</span></h2>
    ${rows.length ? `<ul class="list">${rows.map(r => `<li><b>${esc(r.facName)}</b>　<span class="st ${r.status}">${REV_STATUS[r.status] || ''}</span><br>
      <span class="small">関わった年：${yearLabel(r.year)}・${esc(r.involve)}・書いた日 ${day(r.updatedAt)}${r.status === 'ng' && r.reason ? '・理由：' + esc(r.reason) : ''}</span><br>
      <a href="${link(r)}">見直す・直す</a></li>`).join('')}</ul>` : '<p class="small">まだありません。</p>'}` + leaveHtml();
    wire(u);
  }

  // ---- 登録を消す ----
  async function leave(u) {
    if (!confirm('登録と、書いた評価をすべて消します。よろしいですか？')) return;
    try {
      const snap = await F.getDocs(F.query(F.collection(db, 'reviews'), F.where('uid', '==', u.uid)));
      const b = F.writeBatch(db);
      snap.docs.forEach(s => b.delete(s.ref));
      b.delete(F.doc(db, 'experts', u.uid));
      await b.commit();
      await F.deleteUser(u).catch(() => F.signOut(auth));
      app.innerHTML = '<div class="box"><p class="msg">登録と評価を消しました。</p></div>';
    } catch (e) { alert('消せませんでした（' + (e.code || e.message) + '）'); }
  }
}
