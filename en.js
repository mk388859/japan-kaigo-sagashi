// EN_V1 英語の表示。アドレスに ?lang=en があるときだけ働く。日本語の画面には「日本語｜English」の切り替えを足すだけ。
// しくみ：index.html の日本語の画面をそのまま動かし、画面に出た文字をここの表で英語に置き換える。計算（engine.js）とデータには触らない。
// 表にない文字（施設名・住所・市区町村名・施設ごとの長い注意書きなど）は、日本語のまま出す。
// index.html や engine.js の文章を直したら、ここの表も直す（直し忘れた所は日本語のまま出るだけで、画面は壊れない）。
(() => {
  const EN = new URLSearchParams(location.search).get('lang') === 'en' || document.documentElement.dataset.lang === 'en';
  // ---------- 切り替え（Katan のサイトと同じ見た目） ----------
  const sw = document.getElementById('langSw');
  if (sw) {
    const href = l => { const q = new URLSearchParams(location.search); q.delete('lang'); if (l) q.set('lang', l); const s = q.toString(); return location.pathname + (s ? '?' + s : ''); };
    sw.innerHTML = EN ? '<a href="' + href('') + '" lang="ja" hreflang="ja">日本語</a><span aria-current="true" lang="en">English</span>'
      : '<span aria-current="true" lang="ja">日本語</span><a href="' + href('en') + '" lang="en" hreflang="en">English</a>';
    if (EN) sw.setAttribute('aria-label', 'Language');
  }
  if (!EN) return;
  document.documentElement.lang = 'en';
  const canon = document.querySelector('link[rel=canonical]'); if (canon) canon.href += '?lang=en';

  // ---------- 1. 決まった文章（かたまりごと置き換える。id と、中の動く部分の id は残す） ----------
  const JA = ' <span class="small">(Japanese)</span>';
  const html = (sel, h) => { const e = document.querySelector(sel); if (e) e.innerHTML = h; };
  const text = (sel, t) => { const e = document.querySelector(sel); if (e) e.textContent = t; };
  // 入力欄を含むラベルは、先頭の文字だけを替える
  const head = (sel, t) => { const e = document.querySelector(sel); const l = e && e.closest('label'); if (!l) return;
    while (l.firstChild && l.firstChild !== e) l.firstChild.remove(); l.prepend(t); };
  text('#siteTitle', 'Care Facility Finder');
  document.querySelector('#dataUpd').title = 'The month in which facility information was last taken from the national system. The date of each facility’s own information is shown on its card.';
  html('#dataUpd', 'Data updated <span id="dataYM">December 2026</span>');
  html('#chuiLink', '<i aria-hidden="true">!</i>Please note / About the data');
  html('.lead1', '<b id="covered">From 59,054 facilities in all 47 prefectures of Japan, </b>this site picks out <b>only those the person can move into</b> and lists them from the highest score.');
  html('.trust', '<li>Facilities pay no listing fee</li><li>Ads and requests never change the ranking</li><li>Facilities that cannot accept the person are removed first</li>');
  [['Choose where to look', 'Near home, or near a station or workplace that makes visiting easy. You can pick a point on the map.'],
   ['Tell us about the person', 'Care level, budget and so on. Facilities that cannot accept them are removed first.'],
   ['Choose what matters most', 'The order changes with how much weight you give to distance, cost, medical care and quality of care.']]
    .forEach((t, i) => { const a = document.querySelector(`.steps a[data-step="${i + 1}"]`); a.querySelector('b').textContent = t[0]; a.lastElementChild.textContent = t[1]; });
  text('#goMap', 'Pick a place on the map');
  html('.first .links', `<a href="#kime">How the order is decided</a><a href="guide.html">Guide to choosing${JA}</a><a href="#unei">Who runs this site</a><a href="privacy.html">Privacy${JA}</a>`);
  // 条件の欄
  html('.sheethd b', 'Your conditions'); text('#sheetClose', 'Close and see results');
  html('#sec1', '<i>1</i>Where to look'); html('#sec2', '<i>2</i>The person moving in'); html('#sec3', '<i>3</i>What matters most');
  head('#spref', 'Prefecture'); head('#radius', 'Within');
  document.querySelectorAll('[data-geo]').forEach(b => b.textContent = 'Use the prefecture I am in now');
  head('#base', 'Center of the search (home, or a place easy to visit from)');
  text('label[for=stq]', 'Search by station name (in Japanese characters)');
  text('#pickMap + p', 'If a place is not in the list, click the map to make that point the center. The “Location” score depends on how close a facility is to this center.');
  text('#viaAdd', '+ Add a second place (workplace, a station you often use…)');
  head('#base2', 'Second place (workplace, a station you often use…)');
  text('label[for=stq2]', 'Choose the second place by station name (in Japanese characters)');
  text('#viaDel', 'Remove the second place');
  text('.viabody > p', 'Facilities that are easy to stop at on the way between the two places, such as home and work, get a higher “Location” score (measured by how far out of the way they are).');
  head('#level', 'Care level (yōkaigo)'); head('#budgetSel', 'Monthly budget (maximum)'); head('#budget', 'Maximum in units of ¥10,000 (man-en)');
  text('#budgetOther + p', 'Cost gets full marks if the estimated monthly cost (housing, meals and the insured person’s share of care costs) is up to 80% of your maximum. Facilities slightly over it stay in the list with fewer points.');
  const chk = (id, t) => { const l = document.getElementById(id).closest('label'); while (l.lastChild && l.lastChild.nodeType === 3) l.lastChild.remove(); l.append(t); };
  chk('dementia', 'Diagnosed with dementia'); chk('private', 'Wants a private room');
  document.querySelector('#private').closest('.checks').nextElementSibling.textContent = 'If you choose “Wants a private room”, facilities with shared rooms only are removed, and costs are calculated for a private room.';
  head('#pref', 'Prefecture of registered address'); head('#city', 'City of registered address');
  document.querySelector('#city').closest('.row').nextElementSibling.textContent = 'This is the address on the resident record (jūminhyō). Some facilities, such as group homes, accept only people registered in the same city, town or village.';
  text('.shlead', 'What matters most differs from person to person. Your choice changes the order of the list.');
  html('#weights ~ p:last-child', '<a href="#kime" data-to="kimeHow">How each score is worked out</a>');
  html('#moreBox > summary', 'More conditions<span class="small" id="moreNow"></span>');
  document.querySelectorAll('#moreBox legend').forEach((e, i) => e.textContent = ['Medical care needed', 'How costs are calculated', 'Types of facility'][i]);
  head('#ratio', 'Share of care costs paid'); head('#stage', 'Meal and room cost tier');
  document.querySelector('#stage').closest('.row').nextElementSibling.innerHTML = `If you are not sure, leave these at 10% and Tier 4 (see “How to read costs” in the <a href="guide.html">guide</a>${JA}).`;
  text('#types2 + p', 'Types you switch off are not shown in the list or on the map (scores do not change). The same buttons are above the results.');
  html('#exBox > summary', 'See examples (family, care manager, the person themself)');
  text('#exBox > p', 'Press one to fill in the conditions above with that example.');
  text('#gores', 'See results for these conditions'); text('#cbOpen', 'Change conditions');
  // 結果の欄
  html('#prefAsk h2', 'First, choose the prefecture to search in');
  document.querySelector('#askPref').setAttribute('aria-label', 'Prefecture to search in');
  html('#prefAsk > p:last-child', 'You can also click the map below. Your current location is used only when you press the button and never leaves your device. The prefecture you choose is remembered on this device for your next visit.');
  html('#legend', '<summary>How to read the map</summary><div><i class="pinl">1</i>Top 10 (click to see details)</div><div><i class="dotl"></i>Other facilities that can accept</div><div><i class="cross"></i>Center of the search</div><div><i class="ring"></i>Search area</div><div><i class="dash"></i>Outside the area, kept with fewer points</div>');
  html('#viewSel > summary', 'Choose what to show'); text('#viewSel > p', 'Items you untick are hidden. Scores and ranks do not change. Your choice is remembered on this device.');
  html('.tlab', '<b>Filter by type of facility</b> (press to show or hide)');
  html('#gwho > summary', 'What the types mean (who they are for)');
  html('#gwho > p', `For more, see “Differences between types” in the <a href="guide.html">guide</a>${JA}.`);
  head('#fq', 'Search by facility name'); head('#fsort', 'Sort by');
  html('#dropBox > summary', 'Facilities removed because they cannot accept the person');
  document.querySelectorAll('.adlab').forEach(e => e.textContent = 'Advertisement');
  const about = document.querySelector('#about'), ad2 = document.querySelector('#ad2');
  about.innerHTML = `<h2 id="aboutH">About this site</h2>
<p>From <span id="aboutCount">59,054</span> care facilities and senior housing across <span id="aboutArea">Japan</span> (special nursing homes, geriatric health facilities, group homes, private homes, serviced senior housing and others), this site lists those that match your conditions and can accept the person, from the highest score. Please use it as a first step in your search.</p>
<p>See “<a href="#kime">How the order is decided</a>” for the scores, the “<a href="guide.html">guide to choosing a facility</a>”${JA} for types and costs, and “<a href="#chui" class="chuiOpen">Please note / About the data</a>” at the top right for cautions and sources.</p>
<p>The Japanese name of this site is 介護施設さがし (Kaigo Shisetsu Sagashi). Facility names, addresses and some notes are shown in Japanese, as published. If the English and Japanese differ, the Japanese is correct.</p>
<h3 id="unei">Who runs this site</h3>
<div class="unei"><p class="who">Masashi Kadoya</p>
<p>I study the quality of care in care facilities at graduate school. This is a private site that I make on my own, using only information and open data published by the government. It is not connected with my university or laboratory, and I do not use information gained through this site for research.</p>
<p>For care facilities: under the name “Katan”, I also offer <a href="https://mk388859.github.io/katan/en/consulting.html">data analysis and consulting for care facilities</a>. Whether or not a facility is a client has no effect on scores or ranking.</p></div>
<h3 id="privacy">Ads and privacy</h3>
<p>The conditions you enter are processed only on your device and are not sent to me. <span class="ga-on" hidden>To learn how the site is used, it collects the pages opened and device information with Google Analytics, but never the conditions you enter. </span><span id="adPolicy" hidden>Ads (Google AdSense) appear only in boxes marked “Advertisement” and have nothing to do with scores or ranking. </span>What is sent to other services (ad cookies, map, fonts) is described in the <a href="privacy.html">privacy policy</a>${JA}.</p>
<h3>Contact</h3>
<p id="contact">To report a mistake, ask a question, or make a request as a facility: <a href="mailto:mkadoya1918@gmail.com">mkadoya1918@gmail.com</a></p>
<p class="small">Pages (all in Japanese): <a href="guide.html">Guide to choosing</a> · <a href="method.html">How scores work</a> · <a href="about.html">About and contact</a> · <a href="privacy.html">Privacy policy</a></p>`;
  if (ad2) about.append(ad2);
  text('#toMap', '↑ Back to the map');
  // 並び順の決め方
  html('#kimeH', 'How the order is decided'); document.querySelectorAll('[data-close]').forEach(b => b.textContent = 'Close');
  html('#kime .bd', `<nav class="toc" aria-label="On this page"><a href="#kimeOrder">Order</a><a href="#kimeHow">The five scores</a><a href="#kimeQ">Quality of care score</a><a href="#reviews">Reviews by professionals</a></nav>
<h3 id="kimeOrder">Order</h3><ul>
<li>First, facilities that the rules do not allow the person to enter are removed. For example, special nursing homes in principle need care level 3 or higher; group homes need a dementia diagnosis and a registered address in the same city; and some private homes state that they do not accept certain people.</li>
<li>If your search area crosses a border, facilities in the next prefecture are included. You can also sort the list by monthly cost or distance (scores do not change).</li>
<li>Each remaining facility gets 0 to 100 points for location (distance), cost (against your budget), care level (share of residents with a similar level), medical care (whether the care needed is available) and quality of care. The overall score is the average, with items you choose counted 2 or 3 times. This only changes the weights. It never removes a facility.</li>
<li>If you choose “Wants a private room”, special nursing homes, geriatric health facilities, medical and long-term care facilities and residential-type private homes that have shared rooms only are removed, and costs are for a private room. Where an extra room charge is published for each type of room, it is added. If every room is private and has an extra charge, it is added even when you do not ask for a private room. Extra charges for only some rooms, or with no room type given, are not added but are mentioned in the notes. Group homes, care-included homes and serviced senior housing are not removed, so please ask them about room types.</li>
<li>Items with no published information count as 50 points and are shown as “No data”. Quality of care is not published for residential-type private homes and serviced senior housing. For care houses that are not care-included, quality of care, residents’ care levels and medical care are all “No data”.</li>
<li>Care houses (low-cost homes for seniors) designated as care-included are listed under “Care-included home”. The others, including city-type, type A and type B, are listed as “Care house” (1,661 facilities; some are missing). They are for people who are in principle 60 or older and can look after themselves, so they are removed for care level 3 or higher. The monthly office fee depends on last year’s income: the score uses the amount for an income of ¥1.5 million or less, and the amount for the highest income is shown beside it. Outside Mie Prefecture the lists give no prices, so the monthly cost is “No data”.</li>
<li>Facilities pay no listing fee. Ads and requests from facilities never change the ranking.</li></ul>
<h3 id="kimeHow">The five scores</h3><ul>
<li><b>Location</b>: 100 points at the center and 50 at the edge of the search area. Facilities up to 1.5 times that distance stay in the list, with points falling to 0. If you add a second place, half of the detour made by stopping on the way between the two is counted as the distance, so facilities near either place, or near the route between them, score high.</li>
<li><b>Cost</b>: 100 points if the estimated monthly cost is 80% of your budget or less, 80 points at exactly your budget, 0 at 1.2 times your budget. With no budget, cheaper facilities among the candidates score higher.</li>
<li><b>Care level</b>: the share of residents whose care level is within one step of the person’s. 70% or more gives 100 points.</li>
<li><b>Medical care</b>: 100 points if all the care you chose is available, 0 if any is not. Items that must be checked with the facility count as half. If you choose none, every facility gets 100, so the order does not change.</li>
<li><b>Quality of care</b>: a ranking, among facilities of the same type, of the practices the facility says it carries out (protecting residents’ rights, preparing for accidents and infections, staff training and so on) and of its staffing (residents per staff member, share of certified care workers, share with 5 or more years’ experience, few staff leaving). About 50 is the middle; closer to 100 is nearer the top.</li>
<li>Items with no published information count as 50 points.</li></ul>
<h3 id="kimeQ">About the quality of care score</h3>
<p>The score is a ranking among facilities of the same type in all <span class="punit"></span>s on this site. It uses the share of checklist items the facility marked as “carried out” in the national Long-Term Care Service Information Publication System, and its staffing. It is based on what facilities report about themselves and does not directly measure how good the care is. Please visit and talk to the staff.</p>
<p class="small">Why these indicators were chosen, and how they are weighted, is explained in “<a href="method.html#quality-basis">How scores work</a>”${JA}.</p>
<h3 id="reviews">Reviews by professionals</h3>
<p>People who have dealt with a facility through their work, such as care managers, hospital social workers and staff of community support centers, can send reviews. Only those who <a href="expert.html">register as a professional</a>${JA}, and whose employment I have confirmed by calling their workplace, can write one. I read every answer, and show averages and counts only when a facility has 3 or more reviews. Individual answers and comments are not shown as written. Answers about contact more than 3 years ago are not counted.</p>
<p>Anything that identifies a person, claims that cannot be checked, hearsay, and answers from people connected with the facility are not published. Reviews are not used in scores or ranking.</p>
<p>Facilities can ask for corrections or removal, or for a short comment of their own to be shown, at the contact address on this site. While a request is being checked, the reviews of that facility are hidden.</p>
<p>The rules for reviews and how answers are handled are in section 4 of the <a href="privacy.html#reviews">privacy policy</a>${JA}. By answering, you agree to these rules.</p>
<p class="small">For who makes this site, see “<a href="#unei">Who runs this site</a>”.</p>`);
  // ご注意・データについて
  html('#chuiH', 'Please note / About the data');
  html('#chui .toc', '<a href="#chuiAll">General cautions</a><a href="#chuiPref">By prefecture</a><a href="#chuiSrc">Data sources</a>');
  html('#chuiAll', 'General cautions'); html('#chuiPref', 'Cautions by prefecture'); html('#chuiSrc', 'Data sources');
  html('#cautions', `<li>Monthly costs are estimates calculated from published data. The insured person’s share of care costs is estimated with the units and additions in force from June 2026. Medical costs, diapers, daily goods and so on are not included. Please ask the facility for actual costs.</li>
<li>Please ask the facility whether the person can move in and whether there is a vacancy. “Possible vacancies” is the capacity minus the number of residents when the facility filled in the national system, not the number now (not shown if more than 2 years old, or for serviced senior housing). Distances are in a straight line. Where the published position is wrong or blank, it is estimated from other offices nearby and marked as approximate.</li>
<li>Facility information is what each facility entered in the national system. It may contain mistakes or be out of date, so please check its date. Facilities not in that system (new ones, some private homes and others) may be missing here.</li>
<li id="outNote" hidden>Facilities in <span class="punit"></span>s not covered are not shown even if they are inside your search area. A notice appears when this happens.</li>
<li>The conditions you enter are processed only on your device and are not sent or saved anywhere.</li>`);
  { const ul = document.querySelector('#chuiSrc + ul'), full = document.createElement('details');
    full.innerHTML = '<summary>Full list of sources, with dates (Japanese)</summary>'; const old = document.createElement('ul'); old.lang = 'ja'; old.dataset.ja = '';
    old.append(...ul.childNodes); full.append(old);
    // 国の公表システムの1行（id の付いた動く部分がある）は英語の側に出すので、日本語の側の id は外す
    old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    ul.innerHTML = `<li>Ministry of Health, Labour and Welfare, <a href="https://www.kaigokensaku.mhlw.go.jp/" target="_blank" rel="noopener">Long-Term Care Service Information Publication System</a>: details and operations of offices in <span id="srcPrefs">all prefectures</span>, and lists of private homes and serviced senior housing (retrieved <span id="srcDates">from Nov 30, 2026 to Dec 7, 2026</span>). This site calculates and processes the published information in its own way.</li>
<li>List of facilities (except Mie Prefecture), list of municipalities, and positions used to correct errors: processed from <a href="https://www.mhlw.go.jp/stf/kaigo-kouhyou_opendata.html" target="_blank" rel="noopener">open data</a> of the same system (July 9, 2026 edition, CC BY 4.0).</li>
<li>Standard meal and room costs, limits on what people pay, and care fee units and additions: published by the Ministry of Health, Labour and Welfare (fiscal 2026).</li>
<li>Station names, lines and positions: processed from <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html" target="_blank" rel="noopener">National Land Numerical Information (railway data)</a>, 2025 edition, Ministry of Land, Infrastructure, Transport and Tourism (CC BY 4.0). The municipality of each station is estimated from nearby care offices.</li>
<li>Residential-type private homes and care houses that are not in the national system: only facts were taken from lists and explanatory documents published by prefectures and cities. Each card names its source. Positions were found with the address search of the Geospatial Information Authority of Japan, or taken from another facility at the same address.</li>
<li>Details of serviced senior housing: see the registration on the <a href="https://www.satsuki-jutaku.mlit.go.jp/" target="_blank" rel="noopener">national information system for serviced senior housing</a>, linked from each card.</li>`;
    ul.after(full); }
  const css = document.createElement('style');
  css.textContent = `.chui details[data-now] summary::after{content:" (where you are searching now)"}
.steps b{line-height:1.35}.steps a{align-content:center}.toplink{font-size:13px}.cv2 .key .ks{white-space:normal}.cv2 .key .kl{line-height:1.3;align-items:flex-start}
.chip.zoom{max-width:60%}dl{grid-template-columns:7.5em minmax(0,1fr)}
@media(max-width:600px){dl{grid-template-columns:minmax(0,1fr)}.cv2 .key{padding:8px}.cv2 .key .kv{font-size:16px}}`;
  document.head.append(css);

  // ---------- 2. 言葉の表 ----------
  const PREF = Object.fromEntries('北海道 Hokkaido,青森県 Aomori,岩手県 Iwate,宮城県 Miyagi,秋田県 Akita,山形県 Yamagata,福島県 Fukushima,茨城県 Ibaraki,栃木県 Tochigi,群馬県 Gunma,埼玉県 Saitama,千葉県 Chiba,東京都 Tokyo,神奈川県 Kanagawa,新潟県 Niigata,富山県 Toyama,石川県 Ishikawa,福井県 Fukui,山梨県 Yamanashi,長野県 Nagano,岐阜県 Gifu,静岡県 Shizuoka,愛知県 Aichi,三重県 Mie,滋賀県 Shiga,京都府 Kyoto,大阪府 Osaka,兵庫県 Hyogo,奈良県 Nara,和歌山県 Wakayama,鳥取県 Tottori,島根県 Shimane,岡山県 Okayama,広島県 Hiroshima,山口県 Yamaguchi,徳島県 Tokushima,香川県 Kagawa,愛媛県 Ehime,高知県 Kochi,福岡県 Fukuoka,佐賀県 Saga,長崎県 Nagasaki,熊本県 Kumamoto,大分県 Oita,宮崎県 Miyazaki,鹿児島県 Kagoshima,沖縄県 Okinawa'.split(',').map(x => x.split(' ')));
  // 県ごとの代表の駅（index.html の STATIONS）
  const STA = Object.fromEntries('津 Tsu,近鉄四日市 Kintetsu-Yokkaichi,伊勢市 Iseshi,岐阜 Gifu,名古屋 Nagoya,大津 Otsu,奈良 Nara,京都 Kyoto,和歌山 Wakayama,札幌 Sapporo,青森 Aomori,盛岡 Morioka,仙台 Sendai,秋田 Akita,山形 Yamagata,福島 Fukushima,水戸 Mito,宇都宮 Utsunomiya,前橋 Maebashi,大宮 Omiya,千葉 Chiba,東京 Tokyo,横浜 Yokohama,新潟 Niigata,富山 Toyama,金沢 Kanazawa,福井 Fukui,甲府 Kofu,長野 Nagano,静岡 Shizuoka,大阪 Osaka,三ノ宮 Sannomiya,鳥取 Tottori,松江 Matsue,岡山 Okayama,広島 Hiroshima,山口 Yamaguchi,徳島 Tokushima,高松 Takamatsu,松山 Matsuyama,高知 Kochi,博多 Hakata,佐賀 Saga,長崎 Nagasaki,熊本 Kumamoto,大分 Oita,宮崎 Miyazaki,鹿児島中央 Kagoshima-Chuo,県庁前 Kencho-mae'.split(',').map(x => x.split(' ')));
  const TYPE = {'特養': 'Special nursing home', '地域密着型特養': 'Community-based special nursing home', '老健': 'Geriatric health facility', '介護医療院': 'Medical and long-term care facility',
    'グループホーム': 'Group home', '介護付きホーム': 'Care-included home', '住宅型有料': 'Residential-type private home', 'サ高住': 'Serviced senior housing', 'ケアハウス': 'Care house',
    '住宅型有料老人ホーム': 'Residential-type private home', '介護付き有料老人ホーム': 'Care-included private home', '介護付きサ高住': 'Care-included serviced senior housing', '介護付きケアハウス': 'Care-included care house',
    '介護付き有料老人ホーム（地域密着型）': 'Community-based care-included private home', '介護付きケアハウス（地域密着型）': 'Community-based care-included care house', '介護付きサ高住（地域密着型）': 'Community-based care-included serviced senior housing',
    '軽費老人ホーム（A型）': 'Low-cost home for seniors, type A', '軽費老人ホーム（B型）': 'Low-cost home for seniors, type B', '都市型軽費老人ホーム': 'City-type low-cost home for seniors', '軽費老人ホーム': 'Low-cost home for seniors', '健康型有料老人ホーム': 'Private home for healthy seniors',
    '特養（地域密着型を含む）': 'special nursing homes', 'ケアハウス（軽費老人ホーム）': 'care houses'};
  const LV = {'自立': 'Independent'}; [1, 2].forEach(n => LV['要支援' + n] = 'Support level ' + n); [1, 2, 3, 4, 5].forEach(n => LV['要介護' + n] = 'Care level ' + n);
  const COND = {'地域': 'Location', '費用': 'Cost', '介護度': 'Care level', '医療': 'Medical care', '医療対応': 'Medical care', '介護の質': 'Quality of care', '質': 'Quality'};
  const NEED = {'日中の看護': 'Daytime nursing', 'たん吸引・経管栄養': 'Suctioning or tube feeding', '夜間の看護': 'Night nursing', '医師の常勤': 'Full-time doctor', '看取り': 'End-of-life care'};
  const ROOM = {'いちばん安いプラン': 'Cheapest plan', 'いちばん高いプラン': 'Most expensive plan', '多床室': 'Shared room', '従来型個室': 'Private room (conventional)', 'ユニット型個室': 'Private room (unit type)', '代表的なプラン': 'Typical plan',
    'ユニット型個室的多床室': 'Semi-private room (unit type)', 'ユニット型個室（高い部屋）': 'Private room (unit type, higher price)', '従来型個室（高い部屋）': 'Private room (conventional, higher price)', '多床室（高い部屋）': 'Shared room (higher price)',
    '収入がいちばん多い場合': 'For the highest income'};
  const STAGE = {'第1段階': 'Tier 1', '第2段階': 'Tier 2', '第3段階①': 'Tier 3-1', '第3段階②': 'Tier 3-2', '第4段階': 'Tier 4'};
  const TG = {'自立': 'independent people', '要支援': 'people with a support level', '要介護': 'people with a care level'};
  const CHECK = ' (please check with the facility)';

  const D = Object.assign(Object.create(null), LV, COND, NEED, ROOM, STAGE, {
    '選んでください': 'Please choose', '読み込み中…': 'Loading…', '条件に合う施設がありません': 'No facility matches your conditions', '施設データを読み込めませんでした': 'The facility data could not be loaded',
    '地図を読み込めませんでした。': 'The map could not be loaded.', '駅': 'Stations', '市町村': 'Cities, towns and villages', '上限なし': 'No limit', '金額を入力する': 'Enter an amount', '例：14.5': 'e.g. 14.5 (= ¥145,000)',
    '1割': '10%', '2割': '20%', '3割': '30%', '漢字の駅名': 'Station name in Japanese', '施設名の一部（例：さくら）': 'Part of the name in Japanese (e.g. さくら)',
    'おすすめ順（総合点）': 'Best match (overall score)', '月額の安い順': 'Lowest monthly cost', '探す場所から近い順': 'Nearest to the center',
    '特に重視するもの': 'Choose items to weigh more', '押した項目を2倍で計算します。もう一度押すと3倍、3回目で元に戻ります。何も押さなければ5つを同じ重さで見ます。': 'Press once to count an item 2 times, again for 3 times, and a third time to go back. If you press nothing, all five count the same.',
    '5つの項目にそれぞれ0〜100点を付け、その平均を総合点にして並べます。重視した項目は平均のときに多めに数えるだけで、施設を外す条件ではありません。': 'Each of the five items gets 0 to 100 points, and facilities are ordered by the average. Items you choose only count more in the average. They never remove a facility.',
    'いまは5つを同じ重さで見ています。': 'All five now count the same.', '地図で場所を選ぶ': 'Choose a place on the map', '地図で選ぶのをやめる': 'Stop choosing on the map', '地図で2か所目を選ぶ': 'Choose the second place on the map',
    '地図を押すと、そこを中心に探せます': 'Click the map to search around that point', '探したい場所を地図で押してください': 'Click the place you want on the map', '2か所目（職場など）を地図で押してください': 'Click the second place (such as work) on the map',
    '探す範囲に戻る': 'Back to the search area', 'ここを探す場所の中心にする': 'Search around this point', 'ここを2か所目（職場など）にする': 'Make this the second place', '説明を見る': 'See details', '一覧の「もっと見る」で説明が出ます': 'Load more of the list to see details',
    '地理院タイル': 'GSI Tiles (Geospatial Information Authority of Japan)', '現在地を調べています…': 'Finding your location…', '位置情報の利用が許可されていません。欄から選んでください。': 'Location access is not allowed. Please choose from the list.',
    '現在地を調べられませんでした。欄から選んでください。': 'Your location could not be found. Please choose from the list.', 'この端末やブラウザでは現在地を使えません。欄から選んでください。': 'This device or browser cannot give a location. Please choose from the list.',
    '駅の一覧を読み込み中…': 'Loading stations…', '駅の一覧を読み込めませんでした。欄から選んでください。': 'The list of stations could not be loaded. Please choose from the list.',
    '「地域」の点は': 'The “Location” score is based on ', 'からの近さです。': '.', 'と': ' and ', 'を行き来する途中に寄りやすいほど高くなります。': ' (higher the easier it is to stop on the way between them).', '中心を地図で変える': 'Change the center on the map', '変える': 'Change',
    '重視：なし（5つを同じ重さで見ています）': 'Weighed more: none (all five count the same) ', '点数は、公表情報から計算した「条件との合い具合」の目安です。ケアの良し悪しを直接はかったものではありません。': 'Scores are a guide, worked out from published information, to how well a facility fits your conditions. They do not directly measure how good the care is. ',
    '点数の付け方': 'How scores work (Japanese)', '月額の安い順に並べています（月額は入力した条件での目安）。月額が公表されていない施設は最後です。': 'Sorted by lowest estimated monthly cost for your conditions. Facilities with no published cost come last.', '左の番号はおすすめの順位です。': 'The numbers are the ranks by overall score.',
    '範囲を広げるか、施設の種類や条件を見直してください。外した理由は下にあります。': 'Try a wider area, or change the types or conditions. The reasons facilities were removed are listed below.', 'ご注意を読む': 'Read the cautions',
    '名前に合うが、いまの一覧にない施設': 'Facilities that match the name but are not in this list', 'この施設の場所を中心に探す': 'Search around this facility', '施設の種類のボタンで表示を外しています': 'Hidden by the type buttons',
    '元に戻す': 'Put back', 'すべて元に戻す': 'Put all back', '外した施設は一覧と地図に出しません。この端末にだけ覚えておきます。おすすめの点数は変わりません。': 'Facilities you hide are not shown in the list or on the map. This is remembered only on this device. Scores do not change.',
    '地図': 'Map', 'はじめの説明（使い方）': 'Introduction', '総合点の丸': 'Overall score', '月の費用': 'Monthly cost', '距離': 'Distance', '空き・定員の札': 'Vacancies and capacity', '情報の時点': 'Date of information', '専門職の評価': 'Reviews by professionals',
    // カード
    '月の費用の目安': 'Est. monthly cost', '公表されていません': 'Not published', '情報なし': 'No data', '寄り道': 'Detour', '点': ' /100', '総合点': 'Overall', '候補から外す': 'Hide', '空きの目安 なし': 'No vacancies when reported',
    'くわしく見る': 'More details', '点の内訳と根拠・住所・電話など': '  Scores and reasons, address, phone and more', '点の内訳（それぞれ0〜100点）': 'Score for each item (0 to 100)', '住所': 'Address', '電話': 'Phone', '空きの目安': 'Possible vacancies', '待機者': 'Waiting list',
    '出どころ': 'Source', '費用の注意': 'Notes on cost', '確かめる': 'Check for yourself', 'データ': 'Data', '国のページで確かめる': 'Check on the national page', '国の公表情報': 'Published national information', '国の公表システムのページ': 'Page in the national system',
    '国の公表システム：': 'National system (Japanese): ', '概要': 'Overview', '・': ' · ', '事業所の詳細（職員・入居者・料金）': 'Details (staff, residents, fees)', '運営状況（取り組み）': 'Operations (practices)', 'サ高住の登録情報（国土交通省）': 'Serviced senior housing registration (Japanese)', '施設のサイト': 'Facility website',
    '国の公表システムはメンテナンス中のため、いまは開けません': 'The national system is under maintenance and cannot be opened now', '記載なし': 'not stated',
    '施設の方へ：': 'For facilities: ', 'この施設の無料レポートを請求する': 'Request a free report on this facility (Japanese)', 'このサイトの運営者が「Katan」の名前で、公開データから作ります。ご利用の有無は、点数や並び順に関係しません。': 'Made from public data by the operator of this site, under the name “Katan”. Using it has no effect on scores or ranking.',
    '介護の質の点の根拠': 'Basis of the quality score (Japanese)', '取り組み（運営状況のチェック項目）：': 'Practices (checklist of operations): ', '介護職員のうち介護福祉士': 'Certified care workers among care staff',
    '月額が公表されていない': 'The monthly cost is not published', '入居者の要介護度が公表されていない': 'Residents’ care levels are not published', '必要な医療の指定なし': 'No medical care was chosen', '質の情報が公表されていない': 'Quality information is not published', '質スコアの記入が途中のため使わない': 'Not used because the checklist is incomplete', '食費・居住費が公表されていない': 'Meal and room costs are not published',
    'ケアマネジャーなど専門職の評価はまだありません。': 'No reviews by care managers or other professionals yet. ', 'この施設の評価を書く（専門職の方）': 'Write a review (for professionals, Japanese)',
    // 注意書き（engine.js）
    '入居対象の記載がない（施設に確認）': 'Who can move in is not stated' + CHECK, '入居の条件は施設に確認': 'Please ask the facility about its conditions for moving in', 'ケアハウスは原則60歳以上。介護が必要になったら外の介護サービスを使う': 'Care houses are in principle for people aged 60 or older. If care becomes necessary, outside care services are used',
    '老健はリハビリをして自宅に戻ることをめざす施設': 'Geriatric health facilities provide rehabilitation with the aim of returning home', '居室の種類が公表されていない（個室があるかは施設に確認）': 'Room types are not published (please ask whether there are private rooms)',
    '自立の方は介護保険の自己負担なし（施設独自のサービス費がかかることがある）': 'Independent people pay no share of care insurance costs (the facility may charge its own service fee)', 'ケアハウスの事務費は前年の収入で決まる（年収150万円以下なら月1万円。収入が多いと高くなる）': 'The office fee of a care house depends on last year’s income (¥10,000 a month for ¥1.5 million or less; higher for higher incomes)',
    '住所が町名までしか公表されていないので、距離はおおよそ': 'Only part of the address is published, so the distance is approximate', '番地の位置が分からないため、町名の位置を使った。距離はおおよそ': 'The exact position is not known, so the position of the neighborhood is used. The distance is approximate',
    '番地の位置が分からないため、同じ法人の隣の施設など近くの位置を使った。距離はおおよそ': 'The exact position is not known, so a nearby position is used. The distance is approximate', '公表データの位置が誤りか空欄のため、同じ町名など近くのほかの事業所の位置から推定した。距離はおおよそ': 'The published position is wrong or blank, so it was estimated from other offices nearby. The distance is approximate',
    '公表システムに事業所のページがない（新設・休止などの可能性。施設に確認）': 'There is no page for this facility in the national system. It may be new or suspended' + CHECK,
    'サービス付き高齢者向け住宅の登録情報では介護付き（特定施設の指定あり）だが、国の公表システムに指定施設としてのページが見つからない（介護付きかどうかと、介護の費用を施設に確認）': 'Registered as care-included serviced senior housing, but no such page was found in the national system (please ask whether care is included and what it costs)',
    '有料老人ホームのページでは介護付きだが、国の公表システムに指定施設としてのページが見つからない（介護付きかどうかと、介護の費用を施設に確認）': 'Its page as a private home says care is included, but no such page was found in the national system (please ask whether care is included and what it costs)',
    // 外した理由
    '登録の重複': 'Duplicate registration', '休止中（県や市の一覧による）': 'Suspended (according to prefecture or city lists)', '廃止の届出がある（県や市の一覧による）': 'Closure reported (according to prefecture or city lists)', '県や市の一覧にない（廃止とみられる）': 'Not in prefecture or city lists (probably closed)',
    '養護老人ホーム（入所は市町村が決める）': 'Nursing homes where the municipality decides who enters', '場所が不明': 'Location unknown', '希望の範囲の外': 'Outside the search area', '特養は原則 要介護3以上': 'Special nursing homes in principle need care level 3 or higher', '要介護1以上が対象': 'For care level 1 or higher',
    '介護医療院は長く医療が必要な方が対象': 'Medical and long-term care facilities are for people who need medical care for a long time', 'グループホームは要支援2以上が対象': 'Group homes are for support level 2 or higher', 'グループホームは認知症の診断がある方が対象': 'Group homes are for people diagnosed with dementia',
    '地域密着型の介護付きホームは要介護1以上が対象': 'Community-based care-included homes are for care level 1 or higher', '地域密着型は、その市町村に住民票がある方が対象': 'Community-based facilities are for people registered in the same municipality', 'ケアハウス（介護付きでないもの）は身の回りのことが自分でできる方が対象': 'Care houses (not care-included) are for people who can look after themselves', '個室がない': 'No private rooms', '条件に合わない': 'Does not match your conditions',
    // 医療の根拠（prefs.json の reasons）
    'たん吸引の登録事業者': 'registered provider of suctioning', '夜間は看護職員・医師と連絡がとれる体制': 'a nurse or doctor can be reached at night', '医師は非常勤（嘱託医）': 'part-time doctor', '看取り介護加算あり': 'receives the fee addition for end-of-life care', '夜勤に看護職員か、たん吸引のできる介護職員がいる（夜勤職員配置加算Ⅲ・Ⅳ）': 'a nurse, or a care worker able to do suctioning, is on night duty',
    '日中は看護職員が対応。夜間は施設に確認': 'nurses respond in the daytime; ask the facility about nights', '看取り介護加算なし（施設に確認）': 'no fee addition for end-of-life care' + CHECK, '夜間の看護体制の加算なし': 'no fee addition for night nursing', '医師が常勤': 'full-time doctor', '夜勤に看護職員か、たん吸引のできる介護職員がいる': 'a nurse, or a care worker able to do suctioning, is on night duty',
    '看護職員を配置': 'has nurses', '公表ページなし': 'no published page', '夜勤は看護職員または介護職員。看護職員がいるかは施設に確認': 'nurses or care workers on night duty; ask the facility whether a nurse is there', 'ターミナルケア加算あり': 'receives the fee addition for terminal care', 'ターミナルケア加算なし（施設に確認）': 'no fee addition for terminal care' + CHECK, '医師の常勤換算が1人未満': 'less than one full-time equivalent doctor',
    '医師と看護職員が24時間いる施設': 'doctors and nurses are there 24 hours a day', '看護職員が24時間いる': 'nurses are there 24 hours a day', '夜勤に看護職員がいる': 'a nurse is on night duty', '医療と看取りを行う施設': 'a facility that provides medical and end-of-life care', '看護職員を常勤換算1人以上配置': 'at least one full-time equivalent nurse', '登録・受け入れ実績の加算なし': 'no registration or fee addition for accepting such residents',
    '夜間は看護師と連絡がとれる体制': 'a nurse can be reached at night', '医師の配置なし（協力医療機関）': 'no doctor (partner medical institution)', '看護師と連絡がとれる体制（常駐ではない）': 'a nurse can be reached (not always there)', 'たん吸引・経管栄養などの受け入れ実績（医療連携体制加算Ⅱ）': 'has accepted residents needing suctioning, tube feeding and so on', '看護師の確保なし': 'no nurse arranged',
    '夜間も看護職員がいる': 'nurses are there at night too', '夜勤または宿直の看護職員がいる': 'a nurse is on night duty or staying overnight', '夜間は看護職員と連絡がとれる体制': 'a nurse can be reached at night', 'たん吸引などが必要な入居者を受け入れている（入居継続支援加算）': 'accepts residents who need suctioning and similar care', '夜間看護体制加算なし': 'no fee addition for night nursing',
    '看護職員または訪問看護で日中は対応。夜間は施設に確認': 'nurses or visiting nurses respond in the daytime; ask the facility about nights', '夜勤に看護職員がいない': 'no nurse on night duty', '看取りの体制は公表項目にない（施設に確認）': 'end-of-life care is not among the published items' + CHECK, '看護職員がいないか少ない。外の訪問看護を使う': 'few or no nurses; outside visiting nurses are used', '看護職員も併設の訪問看護もない': 'no nurses and no visiting nurse service on site',
    '看護職員の人数の記載なし': 'number of nurses not stated', '夜勤の体制の記載なし': 'night staffing not stated', '訪問看護が併設・隣接': 'a visiting nurse service is on site or next door', '医療の体制は公表されていない（施設に確認）': 'medical care is not published' + CHECK, '医師の配置なし': 'no doctor', '併設の訪問看護があるかは確認できない（施設に確認）': 'it is not known whether there is a visiting nurse service on site' + CHECK,
    // 費用の注意（施設データの cn）。よく出るものだけ。ほかは日本語のまま
    '食費と介護サービスの費用は含まない。金額は検索結果の一覧にある概算': 'Meals and care services are not included. The amount is the rough figure in the national list', '光熱水費・管理費の記載なし': 'Utilities and management fees are not stated', 'ほかに月額の利用料あり（その他の費用の記載を参照）': 'There are other monthly charges (see “other costs” on the published page)', '光熱水費などの日額・月額の別を金額から推定': 'Whether utilities are daily or monthly amounts was judged from the figures',
    '食費は公表項目にないので含まない': 'Meals are not among the published items and are not included', '要介護度によって金額が変わる': 'The amount changes with the care level', '月額費用の合計の記載がないため、内訳の合計で計算': 'No monthly total is stated, so the items were added up', '食費の金額を記載から読み取れず': 'The meal cost could not be read', '居住費の金額を記載から読み取れず': 'The room cost could not be read',
    '居住費は金額の記載がなく国の基準によるとの記載のため、国の基準費用額で計算': 'The room cost is stated only as “national standard”, so the standard amount is used', '料金プランに金額の記載がない': 'No amounts are stated in the fee plans', '光熱水費は実費で別にかかる': 'Utilities are charged separately at cost', '光熱水費などに夏や冬の加算あり（その他の費用の記載を参照）': 'Utilities cost more in summer or winter (see “other costs” on the published page)',
    'ケアハウスは所得に応じた事務費（サービスの提供に要する費用）が別にかかることがある': 'Care houses may charge a separate office fee that depends on income', '入居時に一時金や敷金がかかる場合がある（県の一覧に記載あり）': 'There may be a lump sum or deposit on moving in', '入居時に敷金や一時金がかかる場合がある（市の一覧に記載あり）': 'There may be a lump sum or deposit on moving in',
    '入居時の費用がかかる場合がある（市の一覧で「有」）': 'There may be costs on moving in', '料金プランに食費の記載がない（食費は別にかかるとみられる）': 'Meals are not mentioned in the fee plans (they probably cost extra)', '食費を日額の入力とみて30日分に換算': 'The meal cost was taken as a daily amount and multiplied by 30',
    'その他は実費で別にかかる': 'Other items are charged separately at cost', '居住費の居室タイプ（多床室）を金額から推定': 'The room type (shared) was judged from the amount'
  });
  Object.keys(TYPE).forEach(k => D[k] = TYPE[k]);
  const GW = {'原則、要介護3以上の方。費用は比較的安めで、長く暮らす公的な施設': 'In principle for care level 3 or higher. A public-type facility for long stays, at relatively low cost', '要介護1以上の方。リハビリをして家に戻ることを目指す施設': 'For care level 1 or higher. Provides rehabilitation with the aim of returning home',
    '要介護1以上で、医療の必要が大きい方が長く療養する施設': 'For care level 1 or higher. Long stays for people with greater medical needs', '認知症の診断がある方（要支援2以上）。少人数で暮らし、原則その市区町村に住民票がある方': 'For people diagnosed with dementia (support level 2 or higher) and in principle registered in that municipality. Residents live in small groups',
    '介護付き有料老人ホームなど。施設の職員が介護をする住まい（入居の条件は施設ごと）': 'Private homes and others where the facility’s own staff provide care (conditions differ by facility)', '住宅型有料老人ホーム。食事などの生活の支えがある住まいで、介護は外の事業所と契約': 'Private homes with support for daily life, such as meals. Care is arranged with outside providers',
    'サービス付き高齢者向け住宅。60歳以上の方などの見守り付きの賃貸住宅で、介護は外の事業所が基本': 'Rental housing with safety checks, mainly for people aged 60 or older. Care usually comes from outside providers', '原則60歳以上で、身の回りのことが自分でできる方。費用は収入に応じて決まる': 'In principle for people aged 60 or older who can look after themselves. Fees depend on income'};
  Object.assign(D, GW); Object.keys(GW).forEach(k => D['：' + k] = ': ' + GW[k] + '.');

  // ---------- 3. 動く文（数字や名前が入るもの） ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const date = s => s.replace(/(?:(\d{4})|(令和|平成)(元|\d+))年(?:(\d+)月(?:(\d+)日)?)?/g, (m, y, era, ey, mo, d) => { const Y = y || (era === '令和' ? 2018 : 1988) + (ey === '元' ? 1 : +ey); return (mo ? MON[mo - 1] + (d ? ' ' + d + ',' : '') + ' ' : '') + Y; });
  const when = s => date(s).replace(/現在$|時点$/, '').replace(/^/, /現在$|時点$/.test(s) ? 'as of ' : '').replace(/^(.*)更新$/, 'updated $1').replace(/^(.*)に確認$/, 'checked $1');
  const pref = s => PREF[s] ? PREF[s] : s;
  const srcName = s => PREF[s] ? PREF[s] + ' Prefecture' : s.replace(/^(.+[都道府県])の軽費老人ホーム$/, (m, p) => 'low-cost homes for seniors in ' + pref(p));
  const lv = s => LV[s] ? LV[s][0].toLowerCase() + LV[s].slice(1) : s;
  const need = s => (NEED[s] || s);
  const cond = s => COND[s] || s;
  const n0 = s => (+String(s).replace(/,/g, '')).toLocaleString('en-US');
  const pl = (n, one, many) => n0(n) + ' ' + (+String(n).replace(/,/g, '') === 1 ? one : many || one + 's');
  // 場所の名前（中心・2か所目）。文の途中でも使えるように小文字で始める形も作る
  const place = (s, mid) => {
    let m, r;
    if (s === '地図で選んだ地点') r = 'the point chosen on the map'; else if (s === '地図で選んだ2か所目') r = 'the second place chosen on the map'; else if (s === '現在地の付近' || s === '現在地') r = 'your current location';
    else if ((m = s.match(/^(.+)駅(の付近)?$/))) r = (STA[m[1]] || m[1]) + ' Station'; else if ((m = s.match(/^(.+)の中心部$/))) r = 'the center of ' + m[1]; else if ((m = s.match(/^(.+)の場所$/))) r = m[1]; else if ((m = s.match(/^(.+)の中央$/))) r = 'the middle of ' + pref(m[1]); else r = s;
    return mid ? r : r[0].toUpperCase() + r.slice(1);
  };
  const isPlace = s => /(駅の付近|の中心部|の中央|の場所)$|^地図で選んだ(地点|2か所目)$|^現在地の付近$/.test(s);
  const roomIn = s => D[s] || s.replace(/^年収(\d+)万円以下の場合$/, (m, n) => 'For an income of ¥' + n0(n * 10000) + ' or less');
  const J = '[ぁ-んァ-ヶ一-龥]';
  const top = s => s.replace(/上から(\d+)%/, 'top $1%');
  const RX = [
    [/^(.+?)の件?47都道府県$/, m => m[0]],
    [/^全国の47都道府県の([\d,]+)件から、$/, m => `From ${m[1]} facilities in all 47 prefectures of Japan, `],
    [/^介護施設さがし（(.+)）$/, () => 'Care Facility Finder (Japan) | 介護施設さがし'],
    [/^都道府県$/, () => 'prefecture'], [/^全国$/, () => 'Japan'],
    [/^(\d{4}年\d+月)$/, m => date(m[1])], [/^(\d{4}年\d+月\d+日)から(\d{4}年\d+月\d+日)にかけて$/, m => `from ${date(m[1])} to ${date(m[2])}`],
    [/^(\d+)の都道府県にご注意があります（.*$/, m => `There are cautions for ${m[1]} prefectures, in Japanese only. They are mainly about residential-type private homes and care houses that are not in the national system: in many prefectures these were added from prefecture or city lists, and some are still missing. Prefectures not listed here have no special cautions.`],
    [/^とくにありません。$/, () => 'None.'],
    [/^〜(\d+)万円$/, m => 'Up to ¥' + n0(m[1] * 10000)],
    [/^漢字の駅名（例：(.+)）$/, m => `Name in Japanese (e.g. ${m[1].replace(/、/g, ', ')})`],
    [/^(.+)の区$/, m => 'Wards of ' + m[1]],
    [/^（医療(なし|(\d+)つ)・自己負担(\d)割・(第.段階.?)(?:・出さない種類(\d+)つ)?）$/, m => ` (medical: ${m[2] || 'none'}, share paid ${m[3]}0%, ${STAGE[m[4]]}${m[5] ? ', ' + pl(m[5], 'type') + ' hidden' : ''})`],
    [/^いま重視：(.+)。ほかは1倍。$/, m => 'Weighed more: ' + m[1].split('、').map(x => x.replace(/^(.+)（(\d)倍）$/, (a, c, v) => `${cond(c)} (×${v})`)).join(', ') + '. The others count once.'],
    [/^重視：(.+)$/, m => 'Weighed more: ' + m[1].split('・').map(x => x.replace(/^(.+?)(（とても）)?$/, (a, c, v) => cond(c) + (v ? ' (×3)' : ' (×2)'))).join(', ') + ' '],
    [/^(ご家族|ケアマネ|ご本人)の例（(.+)）$/, m => { const t = m[2].split('・'), city = t.length > 1 && !LV[t[0]] ? t.shift() : ''; return {ご家族: 'Family', ケアマネ: 'Care manager', ご本人: 'The person'}[m[1]] + ' (' + (city ? city + ', ' : '') + t.map(x => x === '認知症' ? 'dementia' : x === '医療' ? 'medical care' : lv(x)).join(', ') + ')'; }],
    [/^入れる候補 (\d+)件$/, m => pl(m[1], 'facility', 'facilities') + ' can accept the person'],
    [/^(.+?)(?:〜(.+)の行き来)?から(\d+)km・(要.+?|自立)(?:・予算 月([\d,]+)円)?$/, m => `Within ${m[3]} km of ${m[2] ? 'the way between ' + place(m[1], 1) + ' and ' + place(m[2], 1) : place(m[1], 1)} · ${LV[m[4]] || m[4]}${m[5] ? ' · up to ¥' + m[5] + ' a month' : ''}`],
    [/^(都道府県|府県|県)の全体を見る$/, () => 'See the whole prefecture'],
    [/^次の20件を見る（残り(\d+)件）$/, m => `Show 20 more (${n0(m[1])} left)`],
    [/^(.+)には、このサイトの候補に入っていない施設などについてのご注意があります。$/, m => `There are cautions, such as facilities missing from this site, for ${m[1].split('・').map(pref).join(', ')}. `],
    [/^「(.+)」を名前に含む候補：(\d+)件(?:　([\s\S]*))?$/, m => `Facilities with “${m[1]}” in the name: ${m[2]}.` + (m[3] ? ' ' + m[3].split('　').map(tr).join(' ') : '')],
    [/^(.+)から近い順に並べています。$/, m => `Sorted by distance from ${place(m[1], 1)}.`], [/^(.+)と(.+)の行き来からの寄り道が少ない順に並べています。$/, m => `Sorted by the shortest detour on the way between ${place(m[1], 1)} and ${place(m[2], 1)}.`],
    [/^「(.+)」を名前に含む施設は見つかりませんでした。.*$/, m => `No facility with “${m[1]}” in its name was found. Names are in Japanese: try part of the name, or change the prefecture if the facility is in another one.`],
    [/^「(.+)」に合う駅は見つかりませんでした。.*$/, m => `No station matches “${m[1]}”. Please enter the name in Japanese characters.`],
    [/^ほかに(\d+)件あります。.*$/, m => `${m[1]} more match. Please enter more of the name.`],
    [/^（(.+)・([^・]+)）：(.+)$/, m => ` (${TYPE[m[1]] || m[1]}, ${m[2]}): ${tr(m[3])}`],
    [/^探す場所から約(\d+)kmで、探す範囲の外です$/, m => `about ${m[1]} km from the center, outside the search area`], [/^2か所の行き来からの寄り道が約(\d+)kmで、探す範囲の外です$/, m => `a detour of about ${m[1]} km, outside the search area`],
    [/^その場所の.+が分かりませんでした。.*$/, () => 'The prefecture of that place could not be found. Please choose from the list.'], [/^(.+)を選び、現在地の付近を探す場所の中心にしました。$/, m => `${pref(m[1])} was chosen, with your current location as the center.`],
    [/^候補から外した施設：(\d+)件(?:（この条件の候補には(\d+)件）)?$/, m => `Facilities you have hidden: ${m[1]}` + (m[2] ? ` (${m[2]} of them match these conditions)` : '')],
    [/^(.+)を候補から外す$/, m => 'Hide ' + m[1]], [/^(\d+)位$/, m => 'Rank ' + m[1]], [/^(\d+)位　(.+)$/, m => `No. ${m[1]}  ${m[2]}`], [/^(.+)　総合(\d+)点$/, m => `${TYPE[m[1]] || m[1]}, overall score ${m[2]}`],
    // カード
    [/^([\d,]+)円$/, m => '¥' + m[1]], [/^〜([\d,]+)円$/, m => '–¥' + m[1]], [/^(\d+)km$/, m => m[1] + ' km'],
    [/^空きの目安 あと(\d+)人$/, m => `${pl(m[1], 'possible vacancy', 'possible vacancies')} when reported`], [/^定員(\d+)人$/, m => 'Capacity ' + m[1]], [/^公表情報が(\d+)年以上前$/, m => `Information over ${m[1]} years old`],
    [/^情報の時点 (.+?)（(施設が記入|国が公表)）$/, m => `Information as of ${date(m[1])} (${m[2] === '国が公表' ? 'published nationally' : 'entered by the facility'}) `],
    [/^(.+)の一覧(?:（(.+)）)?$/, m => `List of ${srcName(m[1])}${m[2] ? ' (' + when(m[2]) + ')' : ''} `], [/^(.+)のページで確かめる$/, m => `Check on the page of ${srcName(m[1])}`], [/^(.+)の一覧のページ$/, m => `List page of ${srcName(m[1])}`],
    [/^重要事項説明書（(.+)のページ、(PDF|エクセル)）$/, m => `Explanation of important matters (${srcName(m[1])}, ${m[2] === 'PDF' ? 'PDF' : 'Excel'}, Japanese)`],
    [/^(.+)が公開している一覧(?:（(.+?)）)?(と重要事項説明書)?から、名前・住所・(料金|定員)などの事実だけを書き出したものです。.*$/, m => `Only facts such as name, address and ${m[4] === '料金' ? 'fees' : 'capacity'} were taken from the list published by ${srcName(m[1])}${m[2] ? ' (' + when(m[2]) + ')' : ''}${m[3] ? ' and the explanatory document' : ''}. ${srcName(m[1])} has not checked or approved this page.`],
    [/^(あと(\d+)人|なし)（定員(\d+)人、入居(\d+)人。(.+?)に(施設が記入した数|公表された数)(。定員は居室数などからの推計)?）.*$/, m => `${m[2] ? m[2] + ' possible' : 'None'} (capacity ${m[3]}, residents ${m[4]}; ${m[6] === '公表された数' ? 'published' : 'entered by the facility in'} ${date(m[5])}${m[7] ? '; capacity estimated from the number of rooms' : ''}). This may differ from the situation now. Please ask the facility whether the person can move in`],
    [/^(\d+)人(（空きの目安と同じ時点）)?$/, m => m[1] + (m[2] ? ' people (same date as the vacancies)' : ' people')],
    [/^施設が記入 (.+)$/, m => 'Entered by the facility: ' + date(m[1])], [/^国が公表 (.+)$/, m => 'Published nationally: ' + date(m[1])], [/^このサイトが読み取り (.+)$/, m => 'Read by this site: ' + date(m[1])],
    [/^（(\d+)年以上前の情報です。.*$/, m => `(This information is over ${m[1]} years old. Fees, staffing and so on may have changed. Please check with the facility)`],
    [/^5条件のうち (\d) つは公表データで確かめられた点です$/, m => `${m[1]} of the 5 scores are confirmed by published data`],
    [/^(.+)から$/, m => 'From ' + place(m[1], 1)],
    [/^(.+)から直線で([\d.]+)km、(.+)から([\d.]+)km。2か所の行き来からの寄り道は([\d.]+)km(.*)$/, m => `${m[2]} km in a straight line from ${place(m[1], 1)} and ${m[4]} km from ${place(m[3], 1)}. The detour on the way between them is ${m[5]} km${m[6] ? ' (half of it is more than the distance you chose)' : ''}`],
    [/^(.+)から直線で([\d.]+)km(?:（希望の(\d+)kmの外）)?$/, m => `${m[2]} km in a straight line from ${place(m[1], 1)}${m[3] ? ` (outside the ${m[3]} km you chose)` : ''}`],
    [/^(.+)から([\d.]+)km、(.+)から([\d.]+)km$/, m => `${m[2]} km from ${place(m[1], 1)}, ${m[4]} km from ${place(m[3], 1)}`],
    [/^月([\d,]+)円(?:〜([\d,]+)円)?（(一覧の月額|住まいと食事)([\d,]+)円＋介護保険の自己負担([\d,]+)円、(.+?)）(?:。予算の(\d+)%)?$/, m => `¥${m[1]}${m[2] ? '–¥' + m[2] : ''} a month (${m[3] === '一覧の月額' ? 'listed monthly fee' : 'housing and meals'} ¥${m[4]} + share of care insurance costs ¥${m[5]}; ${roomIn(m[6])})${m[7] ? `. ${m[7]}% of your budget` : ''}`],
    [/^年収\d+万円以下の場合$/, m => roomIn(m[0])],
    [/^入居者の(\d+)%が(.+)〜(.+)$/, m => `${m[1]}% of residents are from ${lv(m[2])} to ${lv(m[3])}`],
    [/^(日中の看護|たん吸引・経管栄養|夜間の看護|医師の常勤|看取り)：(.+)$/, m => `${need(m[1])}: ${tr(m[2])}`],
    [/^看護職員が常勤換算([\d.]+)人$/, m => `${m[1]} full-time equivalent nurses`], [/^看護職員が(\d+)人(?:（常勤換算([\d.]+)人）)?$/, m => pl(m[1], 'nurse') + (m[2] ? ` (${m[2]} full-time equivalent)` : '')],
    [/^(夜勤に看護職員がいて、)?前年度の退去者(\d+)人のうち、入居したまま亡くなった方が(\d+)人(。看取りの体制は公表項目にない（施設に確認）)?$/, m => `${m[1] ? 'a nurse is on night duty, and ' : ''}${m[3]} of the ${m[2]} people who left last year died while living there${m[4] ? '; end-of-life care is not among the published items' + CHECK : ''}`],
    // 質の根拠
    [/^(\d+)項目のうち$/, m => `of ${m[1]} items, `], [/^取り組み（運営状況のチェック項目）：(\d+)項目のうち$/, m => `Practices (checklist of operations): of ${m[1]} items, `], [/^(\d+)項目が「あり」$/, m => m[1] + ' are carried out'],
    [/^（(\d+)%）(?:。同じ種類の([\d,]+)件の中で上から(\d+)%)?$/, m => ` (${m[1]}%)` + (m[2] ? `. Top ${m[3]}% of ${m[2]} facilities of the same type` : '')],
    [/^職員の体制（事業所の詳細）(?:：(\d)項目の平均で上から(\d+)%)?$/, m => 'Staffing (details page)' + (m[1] ? `: top ${m[2]}% on the average of ${pl(m[1], 'item')}` : '')],
    [/^(介護職員のうち介護福祉士|介護職員のうち経験5年以上|前年度に辞めた介護職員|職員1人当たりの利用者)：(記載なし)?$/, m => ({介護職員のうち介護福祉士: 'Certified care workers among care staff', 介護職員のうち経験5年以上: 'Care staff with 5 or more years’ experience', 前年度に辞めた介護職員: 'Care staff who left last year', 職員1人当たりの利用者: 'Residents per staff member'}[m[1]] + ': ' + (m[2] ? 'not stated' : ''))],
    [/^([\d.]+)人$/, m => m[1]], [/^（上から(\d+)%）$/, m => ` (top ${m[1]}%)`], [/^（(\d+)人／(\d+)人）(?:（上から(\d+)%）)?(（記入の誤り.*）)?$/, m => ` (${m[1]} of ${m[2]})` + (m[3] ? ` (top ${m[3]}%)` : '') + (m[4] ? ' (not used in the score because it looks like an entry error)' : '')], [/^（記入の誤りとみられるため点に使っていません）$/, () => ' (not used in the score because it looks like an entry error)'],
    [/^(?:取り組み(\d+)・職員の体制(\d+)の割合で合わせて0〜100点にしています。)?「上から」は.*$/, m => (m[1] ? `Practices and staffing are combined ${m[1]} to ${m[2]} into 0 to 100 points. ` : '') + '“Top” is the position from the better end among facilities of the same type (for staff who left and residents per staff member, fewer is better). The figures are what the facility entered in the national system. '],
    // 注意書き
    [/^介護保険の自己負担は、上限の(\d+)%を使った場合の目安（使う量で変わる）$/, m => `The share of care insurance costs is an estimate for using ${m[1]}% of the limit (it changes with how much is used)`],
    [/^食費と居住費は(第.段階.?)の負担限度額で計算$/, m => `Meals and room are calculated with the payment limits for ${STAGE[m[1]]}`],
    [/^食費が公表されていないので、.+の中央値（月([\d,]+)円）を足した$/, m => `The meal cost is not published, so the median for residential-type private homes (¥${m[1]} a month) was added`],
    [/^(全室が個室で、どの部屋にも特別な室料（(.+?)）がかかるので、費用に足した|個室を希望する方の費用なので、特別な室料（(.+?)）を足した)(。.+)?$/, m => { const r = (m[2] || m[3]).split('・').map(x => x.replace(/^(.+) 1日([\d,]+)円$/, (a, k, v) => `${roomIn(k)}: ¥${v} a day`)).join('; ');
      return (m[2] ? `All rooms are private and have an extra room charge (${r}), so it was added` : `Because a private room is wanted, the extra room charge (${r}) was added`) + (m[4] ? '. ' + m[4].slice(1).split('。').map(tr).join('. ') : ''); }],
    [/^施設の入居対象（(.+)）に(.+)が入っていない$/, m => `The facility accepts only ${m[1].split('・').map(x => TG[x] || x).join(' and ')}, not ${TG[m[2]] || m[2]}`],
    [/^質スコア.*$/, m => m[0]],
    [/^(.+?)(?:の一覧)?に料金の記載がないため、料金は施設に確認(。事務費は前年の収入で決まる.*)?$/, m => `The list of ${srcName(m[1].replace(/の一覧$/, ''))} gives no fees. Please ask the facility${m[2] ? '. The office fee depends on last year’s income' : ''}`],
    [/^食費は、ページの額（1日([\d,]+)円）が以前の国の基準額と同じで、記入日.*いまの基準額（1日([\d,]+)円）で計算（施設に確認）$/, m => `The meal cost on the page (¥${n0(m[1])} a day) is an earlier national standard, so the current standard (¥${n0(m[2])} a day) is used` + CHECK],
    [/^(食費|居住費)は、ページの額（(?:(.+?) )?1日([\d,]+)円）が.+までの国の基準額と同じ。いまの基準額（(?:.+? )?1日([\d,]+)円）に上がっている可能性.*$/, m => `The ${m[1] === '食費' ? 'meal' : 'room'} cost on the page (¥${n0(m[3])} a day) is an earlier national standard and may have gone up to the current one (¥${n0(m[4])} a day)` + CHECK],
    [/^食費は金額の記載がなく国の基準によるとの記載のため、国の基準費用額（1日([\d,]+)円）で計算$/, m => `The meal cost is stated only as “national standard”, so the standard amount (¥${n0(m[1])} a day) is used`],
    [/^入居時に前払金（(.+?)円）を払うプランがある（.*）$/, m => `Some plans need an advance payment (¥${m[1].replace('〜', '–¥')}) on moving in. The lower monthly figure may be for such a plan` + CHECK],
    [/^(?:プラン(\d+): )?合計の記載（([\d,]+)円）と内訳の計（([\d,]+)円）が合わないため、高い方を使った$/, m => `${m[1] ? 'Plan ' + m[1] + ': the' : 'The'} stated total (¥${m[2]}) and the sum of the items (¥${m[3]}) differ, so the higher is used`],
    [/^特別な室料の記載あり（個室などを選ぶと居住費のほかにかかる。月額の目安には入っていない(?:。「個室を希望する」で探したときの費用には、(.+?)を足している)?）: ?(.+)$/, m => `An extra room charge is published (for private rooms and so on, on top of the room cost; not in the monthly estimate${m[1] ? '. When you search with “Wants a private room”, this is added: ' + m[1].split('・').map(x => x.replace(/^(.+) 1日([\d,]+)円$/, (a, k, v) => `${roomIn(k)}, ¥${v} a day`)).join('; ') : ''}). As written by the facility: ${m[2]}`],
    [/^居住費の居室タイプ（(.+)）を金額から推定$/, m => `The room type (${roomIn(m[1])}) was judged from the amount`],
    [/^(食費|居住費)は減額のない場合（第4段階）の金額の記載がないため、国の基準費用額(?:（1日([\d,]+)円）)?で計算$/, m => `The full ${m[1] === '食費' ? 'meal' : 'room'} cost (Tier 4) is not stated, so the national standard${m[2] ? ' (¥' + m[2] + ' a day)' : ''} is used`],
    [/^(.+?)の一覧にある月額の例（(.+?)時点）。何が.*$/, m => `Example monthly fee in the list of ${srcName(m[1])} (as of ${date(m[2])}). Please ask the facility what it includes, such as meals`],
    [/^食費を含まないプランは月額([\d,]+)円$/, m => `The plan without meals is ¥${m[1]} a month`],
    [/^入居時に敷金・保証金（(.+?)円）がかかる$/, m => `A deposit (¥${m[1].replace('〜', '–¥')}) is needed on moving in`],
    [/^(.+?)の一覧にある(?:代表的な料金プランの)?月額(?:利用料)?(?:（(.+?)時点）)?。何が入っているか（食費など）は施設に確認$/, m => `Monthly fee${m[0].includes('代表的') ? ' of a typical plan' : ''} in the list of ${srcName(m[1])}${m[2] ? ' (as of ' + date(m[2]) + ')' : ''}. Please ask the facility what it includes, such as meals`],
    [/^(.+?)の一覧にある月額利用料は(.+?)時点と古いため、このサイトには載せていません。料金は施設に確認$/, m => `The fee in the list of ${srcName(m[1])} is old (${date(m[2])}) and is not shown here. Please ask the facility`],
    [/^電話番号と定員が同じ登録がほかにもある（(.+)）。.*$/, m => `Another registration has the same phone number and capacity (${m[1]}). It may be another building or unit, or the same facility listed twice` + CHECK],
    [/^同じ(?:名前か同じ敷地|建物)に、(.+?)の登録が別にある（(.+)）。.*$/, m => `There is another registration at the same place (${m[2]}). Please ask which one the rooms and costs belong to`],
    [/^定員は県の一覧では(\d+)人、重要事項説明書では(\d+)人$/, m => `Capacity is ${m[1]} in the prefecture’s list and ${m[2]} in the explanatory document`],
    [/^(従来型|ユニット型)個室は部屋により1日([\d,]+)円まで$/, m => `Up to ¥${m[2]} a day depending on the room`], [/^税別の記載なので消費税を足した額$/, () => 'Consumption tax has been added'],
    [/^(.+)のうち 1$/, m => m[0]],
    [/^(.+)：([\d,]+)件$/, m => D[m[1]] || /^施設の入居対象/.test(m[1]) ? `${tr(m[1])}: ${m[2]}` : m[0]],
    [/^(.+) (\d+)$/, m => TYPE[m[1]] ? TYPE[m[1]] + ' ' + m[2] : m[0]]
  ];
  const HASJA = /[ぁ-んァ-ヶ一-龥]|[０-９、。（）：／〜]/;
  function tr(s) {
    if (!HASJA.test(s)) return s;
    if (D[s] != null) return D[s];
    if (PREF[s]) return PREF[s] + ' (' + s + ')';
    if (isPlace(s)) return place(s);
    for (const [re, f] of RX) { const m = s.match(re); if (m) { const r = f(m); if (r !== s) return r; } }
    if (s.includes(' / ')) return s.split(' / ').map(tr).join('. ');
    if (/。　/.test(s)) return s.split('　').map(tr).join(' ');
    return s;
  }
  window.KSEN = {tr, HASJA};   // 画面のテスト用

  // ---------- 4. 画面に出た文字を置き換える ----------
  const SKIP = 'script,style,.nm,[data-ja],#prefNoteList div,.stq .sthits button';
  const doText = n => {
    const p = n.parentElement, raw = n.nodeValue; if (!p || !HASJA.test(raw)) return;
    if (p.closest('#langSw,' + SKIP)) return;
    const s = raw.trim();
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', s);   // 値は日本語のまま（計算で使う）
    let r = tr(s);
    if (p.classList.contains('tlabel') && TYPE[s]) r = TYPE[s] + ' (' + s + ')';          // 施設に問い合わせるときのため、日本語の種類名も出す
    if (p.closest('#gwhoList') && p.tagName === 'B') r = TYPE[s] + ' (' + s + ')';
    if (r !== s) n.nodeValue = raw.replace(s, () => r);
  };
  const ATTR = ['title', 'aria-label', 'placeholder', 'label'];
  const doAttr = e => ATTR.forEach(a => { const v = e.getAttribute(a); if (v && HASJA.test(v)) { const r = tr(v); if (r !== v) e.setAttribute(a, r); } });
  const walk = root => {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doAttr(root); root.querySelectorAll('[title],[aria-label],[placeholder],[label]').forEach(doAttr);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), ns = []; while (w.nextNode()) ns.push(w.currentNode); ns.forEach(doText);
  };
  Object.assign(D, {'条件': 'Conditions', 'このサイトの約束': 'Our promises', '使い方': 'How to use', '施設の地図': 'Map of facilities', '家から施設までの道のりのイラスト': 'Illustration of the way from home to a facility', 'このページの中': 'On this page'});
  walk(document.documentElement);
  const mo = new MutationObserver(ms => {
    ms.forEach(m => { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') doText(m.target); else doAttr(m.target); });
    mo.takeRecords();
  });
  mo.observe(document.documentElement, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR});
})();
