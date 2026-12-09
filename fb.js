// 専門職の登録と評価（expert.html, admin.html）で共通に使うもの
import * as F from './fbsdk.js';
export { F };

// Firebase のプロジェクトの設定（公開してよい値）。運営者が Firebase でプロジェクトを作ったら入れる
export const FB_CONFIG = {
  apiKey: 'AIzaSyC-ej0Gmzxz_CdZp2RQXMgnnWis0OylJwA',
  authDomain: 'kaigo-sagashi-d5dec.firebaseapp.com',
  projectId: 'kaigo-sagashi-d5dec',
  appId: '1:425888288591:web:361efea0434aa49adbff3a',
};

const QS = new URLSearchParams(location.search);
export const EMU = ['localhost', '127.0.0.1'].includes(location.hostname) && QS.has('emu');

export function start() {
  if (!EMU && !FB_CONFIG.apiKey) return null;
  const app = F.initializeApp(EMU ? { apiKey: 'demo', projectId: 'demo-kaigo', authDomain: 'localhost' } : FB_CONFIG);
  const auth = F.getAuth(app), db = F.getFirestore(app);
  if (EMU) {
    F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    window.__fb = { F, auth, db };  // 試しの環境だけ。画面テストから使う
  }
  return { auth, db };
}

export const JOBS = ['ケアマネジャー', '病院の相談員（MSW など）', '地域包括支援センターの職員', 'その他の相談支援の専門職'];
export const ITEMS = ['職員の対応', '連絡・相談のしやすさ', '住まいの環境', '食事', '医療との連携', 'その人らしい暮らし', '費用の説明'];
export const INVOLVE = ['入居の相談や見学だけ', '入居中の方に関わった', '退去まで関わった'];
export const VISIT = ['はい', 'いいえ', '申し込んでいない'];
export const REPLY = ['その日のうち', '2〜3日', '1週間以内', 'それより長い', '問い合わせていない'];
export const WAIT = ['1か月以内', '1〜3か月', '3〜6か月', '6か月〜1年', '1年より長い', '入居していない'];
export const FIT = ['認知症の方', '医療の必要が多い方', '体を動かすのが好きな方', '静かに過ごしたい方', '家族がよく面会に来る方', '費用を抑えたい方'];
export const CONFIRM = ['自分が仕事で実際に関わった施設について答えている', 'この施設や運営する法人の職員・関係者ではなく、勤め先と同じ法人の施設や、紹介料などの取引がある施設でもない',
  '職員、入居者、家族の名前など、人が特定できることを書いていない', '回答は運営者が目を通し、集計した形でだけ載ることを理解し、利用規約に同意する'];
export const APP_STATUS = { pending: '審査待ち', approved: '登録済み', rejected: '登録できませんでした', suspended: '止めています' };
export const REV_STATUS = { pending: '運営者の確認待ち', ok: '集計に使います', ng: '集計に使いません' };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const thisYear = () => new Date().getFullYear();
export const yearLabel = y => y <= thisYear() - 3 ? `${thisYear() - 2}年より前` : `${y}年`;
export const day = t => t && t.toDate ? t.toDate().toLocaleDateString('ja-JP') : '';
export const $ = s => document.querySelector(s);

// ログインの部品。Google か、メールに届くリンクで
export function loginHtml() {
  return `<div class="box"><h2 class="sub">ログイン</h2>
  <p><button type="button" class="btn" id="gLogin">Google アカウントでログイン</button></p>
  <form id="mailForm"><label>メールアドレスでログイン（届いたリンクを開くとログインできます）<br>
  <input type="email" id="mailAddr" required autocomplete="email" placeholder="name@example.jp"></label>
  <button class="btn sub2">リンクを送る</button></form><p id="loginMsg" class="msg" role="status"></p></div>`;
}
export function wireLogin(auth) {
  $('#gLogin').onclick = () => F.signInWithPopup(auth, new F.GoogleAuthProvider()).catch(e => { $('#loginMsg').textContent = 'ログインできませんでした（' + e.code + '）'; });
  $('#mailForm').onsubmit = async e => {
    e.preventDefault();
    const m = $('#mailAddr').value.trim();
    try {
      await F.sendSignInLinkToEmail(auth, m, { url: location.href, handleCodeInApp: true });
      localStorage.setItem('kaigoMail', m);
      $('#loginMsg').textContent = `${m} にログイン用のリンクを送りました。メールを開いて、リンクを押してください。届かないときは迷惑メールのフォルダもご覧ください。`;
    } catch (err) { $('#loginMsg').textContent = '送れませんでした（' + err.code + '）'; }
  };
}
// メールのリンクから戻ってきたとき
export async function finishMailLogin(auth) {
  if (!F.isSignInWithEmailLink(auth, location.href)) return;
  let m = localStorage.getItem('kaigoMail');
  if (!m) m = prompt('確認のため、ログインに使ったメールアドレスを入れてください');
  if (!m) return;
  try { await F.signInWithEmailLink(auth, m, location.href); localStorage.removeItem('kaigoMail'); }
  catch (e) { alert('ログインできませんでした。もう一度リンクを送ってください（' + e.code + '）'); }
  const keep = new URLSearchParams();
  for (const k of ['id', 'name', 'emu']) if (QS.has(k)) keep.set(k, QS.get(k));
  history.replaceState(null, '', location.pathname + (keep.size ? '?' + keep : ''));
}
