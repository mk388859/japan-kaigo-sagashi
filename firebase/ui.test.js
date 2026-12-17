// 画面の通しテスト（試しの環境）。node ui.test.js
// 前もって: firebase emulators:start --only auth,firestore と、site/ を 127.0.0.1:8765 で配る
const { chromium, devices } = require('playwright');
const B = 'http://127.0.0.1:8765/', FAC = '2470503604-00-510', FN = 'しおりの里広域型特別養護老人ホーム';
const SH = process.env.SHOTS || '/home/user/expert/shots/';
const RUN = Date.now().toString(36);  // 毎回べつの人として試す
const FS = 'http://127.0.0.1:8080/v1/projects/demo-kaigo/databases/(default)/documents';
const login = (page, sub, email) => page.evaluate(([s, e]) => window.__fb.F.signInWithCredential(window.__fb.auth,
  window.__fb.F.GoogleAuthProvider.credential(JSON.stringify({ sub: s, email: e, email_verified: true }))).then(c => c.user.uid), [sub, email]);

(async () => {
  const br = await chromium.launch();
  const errs = [];
  const mk = async () => { const c = await br.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 1 }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); return p; };
  const step = n => console.log('✓ ' + n);

  // 専門職：施設のカードから来て、ログイン前
  const ex = await mk();
  await ex.goto(B + `expert.html?emu&id=${FAC}&name=${encodeURIComponent(FN)}`);
  await ex.waitForSelector('#gLogin'); await ex.screenshot({ path: SH + '1_login.png', fullPage: true }); step('ログイン前の画面');
  const euid = await login(ex, 'care1' + RUN, `care1${RUN}@ex.jp`);
  await ex.waitForSelector('#ap');
  await ex.fill('[name=name]', '山田 花子'); await ex.fill('[name=license]', '24012345');
  await ex.fill('[name=office]', 'つばめ居宅介護支援事業所'); await ex.fill('[name=officeNo]', '2470100001'); await ex.fill('[name=city]', '三重県津市');
  for (const c of await ex.$$('#ap input[type=checkbox]')) await c.check();  // 同意が2つ（PR #42）
  await ex.screenshot({ path: SH + '2_apply.png', fullPage: true });
  await ex.click('#ap button.btn'); await ex.waitForSelector('.st.pending'); await ex.screenshot({ path: SH + '3_pending.png', fullPage: true }); step('申請して審査待ち');
  if (await ex.$('#rv')) throw new Error('承認前に評価の欄が出た');

  // 運営者
  const ad = await mk();
  await ad.goto(B + 'admin.html?emu'); await ad.waitForSelector('#gLogin');
  const auid = await login(ad, 'boss' + RUN, `boss${RUN}@ex.jp`);
  await ad.waitForSelector('text=運営者として登録されていません'); step('運営者でない人は使えない');
  await fetch(`${FS}/admins?documentId=${auid}`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{"fields":{}}' });
  await ad.reload(); await ad.waitForSelector('[data-st=approved]');
  await ad.screenshot({ path: SH + '4_admin_apply.png', fullPage: true });
  const mine = `li[data-id="${euid}"]`;
  await ad.click(`${mine} [data-st=approved]`);  // メモなし → 止められる
  if (await ad.$(`${mine} .st.approved`)) throw new Error('メモなしで承認できた');
  await ad.fill(`${mine} .note`, '12/10 事業所の代表番号に電話、管理者の方に在籍を確認'); await ad.click(`${mine} [data-st=approved]`);
  await ad.selectOption('#fEx', 'all'); await ad.waitForSelector(`${mine} .st.approved`); step('運営者が電話のメモを付けて承認');

  // 専門職：評価を書く
  await ex.reload(); await ex.waitForSelector('#rv');
  await ex.check(`[name=year][value="${new Date().getFullYear() - 1}"]`); await ex.check('[name=involve] >> nth=1');
  for (let k = 0; k < 7; k++) await ex.check(`[name=s${k}] >> nth=${k === 2 ? 5 : k % 3}`);
  await ex.check('[name=visit] >> nth=0'); await ex.check('[name=reply] >> nth=1'); await ex.check('[name=wait] >> nth=1'); await ex.check('[name=fit] >> nth=0');
  await ex.fill('[name=tip]', '面会の時間を前に聞いておくとよいです');
  for (const c of await ex.$$('#rv fieldset:last-of-type input[type=checkbox]')) await c.check();
  await ex.screenshot({ path: SH + '5_review.png', fullPage: true });
  await ex.click('#rv button.btn:not(.lite)'); await ex.waitForSelector('text=受け付けました'); step('評価を書いた');
  await ex.goto(B + 'expert.html?emu'); await ex.waitForSelector('text=自分が書いた評価'); await ex.screenshot({ path: SH + '6_mylist.png', fullPage: true }); step('自分の評価の一覧');

  // 登録していない人
  const x2 = await mk(); await x2.goto(B + `expert.html?emu&id=${FAC}&name=x`); await x2.waitForSelector('#gLogin'); await login(x2, 'stranger' + RUN, `s${RUN}@ex.jp`);
  await x2.waitForSelector('#ap'); step('登録していない人には申請の欄だけ');
  const direct = await x2.evaluate(([f]) => { const { F, auth, db } = window.__fb; return F.setDoc(F.doc(db, 'reviews', auth.currentUser.uid + '_' + f), { uid: auth.currentUser.uid, facId: f, facName: 'x', year: 2025, involve: '退去まで関わった', scores: [5, 5, 5, 5, 5, 5, 5], confirm: true, status: 'pending', createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }).then(() => 'wrote', e => e.code); }, [FAC]);
  if (direct !== 'permission-denied') throw new Error('登録していない人が直接書けた: ' + direct); step('登録していない人が直接書き込んでも断られる');

  // 運営者：評価に「可」、CSV
  await ad.click('[data-tab=rv]'); await ad.waitForSelector('[data-st=ok]'); await ad.screenshot({ path: SH + '7_admin_review.png', fullPage: true });
  const rmine = `li[data-id="${euid}_${FAC}"]`;
  await ad.click(`${rmine} [data-st=ok]`); await ad.selectOption('#fRv', 'all'); await ad.waitForSelector(`${rmine} .st.ok`); step('運営者が「可」');
  await ad.click('[data-tab=out]');
  const [dl] = await Promise.all([ad.waitForEvent('download'), ad.click('#dl')]);
  await dl.saveAs(SH + 'export.csv'); step('CSV を書き出した');

  // 専門職：登録を消す
  await ex.reload(); await ex.waitForSelector('#leave'); await ex.click('#leave'); await ex.waitForSelector('text=登録と評価を消しました'); step('登録を消した');
  const got = await fetch(`${FS}/reviews/${euid}_${FAC}`, { headers: { Authorization: 'Bearer owner' } });
  const gotEx = await fetch(`${FS}/experts/${euid}`, { headers: { Authorization: 'Bearer owner' } });
  if (got.status !== 404 || gotEx.status !== 404) throw new Error('評価か登録が残っている'); step('評価と登録が消えた');

  // スマホの幅
  const sp = await (await br.newContext({ ...devices['iPhone 13'] })).newPage();
  await sp.goto(B + `expert.html?emu&id=${FAC}&name=${encodeURIComponent(FN)}`); await sp.waitForSelector('#gLogin');
  await login(sp, 'care9' + RUN, `care9${RUN}@ex.jp`); await sp.waitForSelector('#ap');
  await sp.screenshot({ path: SH + '8_sp_apply.png', fullPage: true });
  console.log(errs.length ? 'ページのエラー: ' + errs.join(' / ') : 'ページのエラーなし');
  await br.close();
})().catch(e => { console.error('NG', e); process.exit(1); });
