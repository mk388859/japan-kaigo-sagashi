// アクセス解析（Google アナリティクス 4）。GA4_V1 2026-12-18
// 測定ID（G- で始まる）を GA_ID に書くまで、何も読み込まず、何も送らない（広告の AD_CLIENT と同じ考え方）。
// 送るのは、開いたページ（? と # のあとは除く）と、gtag.js が自動で集める端末・ブラウザの情報だけ。
// 入力した条件（場所・要介護度・予算・医療・重視・候補から外した施設）を送る呼び出しは、どこにも書かない。
// プライバシーポリシーの説明は class="ga-on"（使うときだけ出す）と class="ga-off"（使わないときだけ出す）で切り替える。
(() => {
  const GA_ID = 'G-PMJ3FDZC5P';
  const on = /^G-[A-Z0-9]{4,}$/.test(GA_ID);
  const notes = () => {
    document.querySelectorAll('.ga-on').forEach(e => { e.hidden = !on; });
    document.querySelectorAll('.ga-off').forEach(e => { e.hidden = on; });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notes); else notes();
  if (!on) return;
  const clean = u => { try { const x = new URL(u); return x.origin + x.pathname; } catch (e) { return ''; } };
  const ref = (() => { try { const r = document.referrer; return r && new URL(r).origin === location.origin ? clean(r) : r; } catch (e) { return ''; } })();
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID, {
    page_location: clean(location.href),   // ?pref= や #chui は送らない
    page_referrer: ref,                    // このサイトの中から来たときも ? と # のあとは送らない
    allow_google_signals: false,           // Google シグナル（ログイン中の Google アカウントとの結び付け）を使わない
    allow_ad_personalization_signals: false // 広告のために使わない
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
})();
