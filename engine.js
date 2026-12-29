// おすすめの計算（scripts/recommend.py の eligible〜recommend をそのまま移したもの）
// 施設ごとの下ごしらえ（医療対応・質の点・自己負担の単価）は build_site.py が facilities.json に書き出す。
var RE = (function () {
  var LEVELS = ['自立', '要支援1', '要支援2', '要介護1', '要介護2', '要介護3', '要介護4', '要介護5'];
  var CONDS = ['地域', '費用', '介護度', '医療対応', '介護の質'];
  var NEEDS = ['日中の看護', 'たん吸引・経管栄養', '夜間の看護', '医師の常勤', '看取り'];
  var DEF = { CARE_FULL: 0.70, COST_FULL: 0.80, COST_AT_BUDGET: 80, COST_ZERO: 1.20, AREA_EDGE: 50, AREA_OUT: 1.5, Q_WEIGHT: 0.6, NEUTRAL: 50, Q_MISSING: 50 };
  var EV = { '○': 1, '△': 0.5, '×': 0 };
  var KH_EST = '番地の位置が分からないため、同じ法人の隣の施設など近くの位置を使った。距離はおおよそ';
  var GROUP_NAME = { '特養': '特養（地域密着型を含む）', '老健': '老健', '介護医療院': '介護医療院', 'GH': 'グループホーム', '特定施設': '介護付きホーム', '住宅型': '住宅型有料老人ホーム', 'サ高住': 'サ高住', 'ケアハウス': 'ケアハウス（軽費老人ホーム）' };

  function km(lat1, lon1, lat2, lon2) {
    var r = Math.PI / 180, p1 = lat1 * r, p2 = lat2 * r;
    var a = Math.pow(Math.sin((p2 - p1) / 2), 2) + Math.cos(p1) * Math.cos(p2) * Math.pow(Math.sin((lon2 - lon1) * r / 2), 2);
    return 6371.0 * 2 * Math.asin(Math.sqrt(a));
  }
  function pctRank(v, vals) {
    var below = 0, same = 0;
    for (var k = 0; k < vals.length; k++) { if (vals[k] < v) below++; else if (vals[k] === v) same++; }
    return 100 * (below + 0.5 * same) / vals.length;
  }
  function yen(n) { return Math.round(n).toLocaleString('ja-JP'); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  // Python の round と同じ（ちょうど .5 は偶数へ）
  function rnd(x) { var r = Math.round(x); if (Math.abs(x - Math.trunc(x)) === 0.5 && r % 2) r -= 1; return r; }

  function eligible(f, u) {
    var g = f.g, i = LEVELS.indexOf(u['要介護度']), notes = [];
    if (/^(旧登録|重複登録)/.test(f.k)) return [false, '登録の重複', []];
    if (/^休止/.test(f.k)) return [false, '休止中（県や市の一覧による）', []];
    if (/^廃止.*に廃止の届出がある）$/.test(f.k)) return [false, '廃止の届出がある（県や市の一覧による）', []];
    if (/^廃止/.test(f.k)) return [false, '県や市の一覧にない（廃止とみられる）', []];
    if (/^養護老人ホーム/.test(f.k)) return [false, '養護老人ホーム（入所は市町村が決める）', []];
    if (f.lat == null) return [false, '場所が不明', []];
    if (f.k) notes.push(f.k);
    if (f.kn) f.kn.forEach(function (x) { notes.push(x); });      // 確認事項のうち、探す方の判断に関わる注意（recommend.py の card_notes）
    if (g === '特養' && i < 5) return [false, '特養は原則 要介護3以上', []];
    if ((g === '老健' || g === '介護医療院') && i < 3) return [false, '要介護1以上が対象', []];
    if (g === '介護医療院' && !(u['医療'] || []).some(function (n) { return NEEDS.indexOf(n) >= 0; })) return [false, '介護医療院は長く医療が必要な方が対象', []];
    if (g === 'GH') {
      if (i < 2) return [false, 'グループホームは要支援2以上が対象', []];
      if (!u['認知症の診断']) return [false, 'グループホームは認知症の診断がある方が対象', []];
    }
    if (f.ch) {
      if (g === '特定施設' && i < 3) return [false, '地域密着型の介護付きホームは要介護1以上が対象', []];
      if (u['住民票の市町'] !== f.c) return [false, '地域密着型は、その市町村に住民票がある方が対象', []];
    }
    if (g === 'ケアハウス' && i >= 5) return [false, 'ケアハウス（介護付きでないもの）は身の回りのことが自分でできる方が対象', []];
    if ((g === '特定施設' || g === '住宅型' || g === 'ケアハウス') && f.t.indexOf('地域密着型') < 0) {
      var want = i === 0 ? '自立' : (i < 3 ? '要支援' : '要介護');
      if (f.tg) {
        if (f.tg.split('・').indexOf(want) < 0) return [false, '施設の入居対象（' + f.tg + '）に' + want + 'が入っていない', []];
      } else notes.push('入居対象の記載がない（施設に確認）');
    }
    if (g === 'サ高住') notes.push('入居の条件は施設に確認');
    if (g === 'ケアハウス') notes.push('ケアハウスは原則60歳以上。介護が必要になったら外の介護サービスを使う');
    if (g === '老健') notes.push('老健はリハビリをして自宅に戻ることをめざす施設');
    if (u['個室希望'] && (g === '特養' || g === '老健' || g === '介護医療院' || g === '住宅型')) {
      var kt = f.rt;
      if (!kt) notes.push('居室の種類が公表されていない（個室があるかは施設に確認）');
      else if ((g !== '住宅型' && kt.indexOf('個室') < 0) || (g === '住宅型' && kt === '相部屋')) return [false, '個室がない', []];
    }
    return [true, '', notes];
  }

  // 2か所（例：自宅と職場）を選んだときの「地域」の距離：A→施設→B と A→B の差（寄り道）の半分。
  // 2か所が同じなら1か所のときの距離と同じになる。点の付け方（範囲で100→50点、範囲の1.5倍で0点）は1か所のときと同じ
  function areaDist(b, b2, lat, lon) {
    var dA = km(b['緯度'], b['経度'], lat, lon);
    if (!b2) return [dA];
    var dB = km(b2['緯度'], b2['経度'], lat, lon), dAB = km(b['緯度'], b['経度'], b2['緯度'], b2['経度']);
    return [Math.max(0, (dA + dB - dAB) / 2), dA, dB, dA + dB - dAB];
  }
  function scoreArea(f, u, P) {
    var b = u['基準地点'], b2 = u['第2地点'] || null, ad = areaDist(b, b2, f.lat, f.lon), d = ad[0], R = u['範囲km'], s;
    if (d <= R) s = 100 - (100 - P.AREA_EDGE) * d / R;
    else if (d <= R * P.AREA_OUT) s = P.AREA_EDGE * (1 - (d - R) / (R * (P.AREA_OUT - 1)));
    else return [null, d, ''];
    if (b2) return [s, d, b['名称'] + 'から直線で' + ad[1].toFixed(1) + 'km、' + b2['名称'] + 'から' + ad[2].toFixed(1) + 'km。2か所の行き来からの寄り道は' + ad[3].toFixed(1) + 'km' +
      (d <= R ? '' : '（寄り道の半分が希望の' + R + 'kmより遠い）'), ad];
    return [s, d, b['名称'] + 'から直線で' + d.toFixed(1) + 'km' + (d <= R ? '' : '（希望の' + R + 'kmの外）')];
  }

  function costOptions(f, u, M) {
    var g = f.g, lv = u['要介護度'], i = LEVELS.indexOf(lv), stage = u['負担段階'] || '第4段階';
    var ratio = u['負担割合'] || 1, cap = M.copay_cap[stage], notes = [], opts = [];
    var cps = f.cp[lv];
    var copay = function (base) { return Math.round(Math.min(base * ratio, cap)); };
    if (g === '特養' || g === '老健' || g === '介護医療院') {
      if (f.fd == null || !cps) return [[], ['食費・居住費が公表されていない']];
      // 個室を希望する方には多床室の額を出さない。ユニット型個室的多床室も、ほかに個室の額がある施設では出さない（この種類しかない施設はその額を出す）
      var hasPrivate = f.fee['ユニット型個室'] != null || f.fee['従来型個室'] != null;
      // 個室を希望する方には、部屋の種類ごとに書かれた特別な室料（f.sr。1日の額）を足す。「高い部屋」にも同じ種類の額を足す。
      // 補足給付の対象ではないので、減額のある段階でもそのまま足す（2026-12-05 本人の決定「種類ごとの室料だけ入れる」）。
      // 全室が個室で、どの部屋にも室料がかかる施設（f.sra）は、個室を希望しないときの費用にも足す（2026-12-05 本人の決定「月額の目安にも足す」）。
      // この施設の f.rooms（減額のない第4段階の額）には室料が入っているので、第4段階では足さない。減額のある段階では、計算し直した額に足す
      var always = !!f.sra, sr = ((u['個室希望'] || always) && f.sr) || null, hit = [];
      f.rooms.forEach(function (rm, k) {
        var room = rm[0];
        if (u['個室希望'] && (room.indexOf('多床室') === 0 || (room.indexOf('ユニット型個室的多床室') === 0 && hasPrivate))) return;
        var house = rm[1];
        if (stage !== '第4段階') {
          var kind = g === '特養' ? '特養' : '老健・介護医療院', fee = f.fee[room];
          if (fee == null) return;      // 「（高い部屋）」: 減額のある段階では負担限度額で頭打ちになり、ふつうの部屋と同じ額になるので出さない
          var key = room !== '多床室' ? room + '|' + kind : room + '|' + kind + '|' + ((kind !== '特養' && fee >= 600) ? '徴収する' : '徴収しない');
          var fd = Math.min(f.fd, M.kijun['食費'][stage]), fe = Math.min(fee, M.kijun[key][stage]);
          house = Math.floor((fd + fe) * 30);
        }
        if (sr) {
          var base = room.replace('（高い部屋）', '');
          if (sr[base] != null) { if (!(always && stage === '第4段階')) house += sr[base] * 30; if (hit.indexOf(base) < 0) hit.push(base); }
        }
        opts.push([room, house, copay(cps[k])]);
      });
      if (stage !== '第4段階' && opts.length) notes.push('食費と居住費は' + stage + 'の負担限度額で計算');
      if (hit.length) {
        var plus = hit.map(function (b) { return b + ' 1日' + yen(sr[b]) + '円'; }).join('・');
        notes.push((always ? '全室が個室で、どの部屋にも特別な室料（' + plus + '）がかかるので、費用に足した' : '個室を希望する方の費用なので、特別な室料（' + plus + '）を足した') + (f.srn ? '。' + f.srn : ''));
      }
      return [opts, notes];
    }
    if (!f.rooms || !cps) return [[], ['月額が公表されていない']];
    if (f.nofood) notes.push('食費が公表されていないので、' + (f.fo ? 'このサイトで扱う県全体' : '県内') + 'の住宅型有料老人ホームの中央値（月' + yen(f.fa || M.food_assumed) + '円）を足した');
    if (g === '特定施設' && i === 0) notes.push('自立の方は介護保険の自己負担なし（施設独自のサービス費がかかることがある）');
    if ((g === '住宅型' || g === 'サ高住' || g === 'ケアハウス') && i > 0) notes.push('介護保険の自己負担は、上限の' + pct(M.use_rate[lv]) + 'を使った場合の目安（使う量で変わる）');
    if (g === 'ケアハウス') notes.push('ケアハウスの事務費は前年の収入で決まる（年収150万円以下なら月1万円。収入が多いと高くなる）');
    f.rooms.forEach(function (rm, k) { opts.push([rm[0], rm[1], copay(cps[k])]); });
    return [opts, notes];
  }

  function scoreCost(f, u, M, P) {
    var r = costOptions(f, u, M), opts = r[0], notes = r[1];
    if (!opts.length) return [null, null, notes];
    var best = opts[0], worst = opts[0];
    opts.forEach(function (o) { if (o[1] + o[2] < best[1] + best[2]) best = o; if (o[1] + o[2] > worst[1] + worst[2]) worst = o; });
    var info = { '合計': best[1] + best[2], '合計_最高': worst[1] + worst[2], '住まいと食事': best[1], '自己負担': best[2], '部屋': best[0] };
    var B = u['月の予算'];
    if (!B) return [null, info, notes];
    var x = info['合計'] / B, s;
    if (x <= P.COST_FULL) s = 100;
    else if (x <= 1) s = 100 - (100 - P.COST_AT_BUDGET) * (x - P.COST_FULL) / (1 - P.COST_FULL);
    else if (x < P.COST_ZERO) s = P.COST_AT_BUDGET * (P.COST_ZERO - x) / (P.COST_ZERO - 1);
    else s = 0;
    return [s, info, notes];
  }

  function scoreCare(f, u, P) {
    if (!f.dist) return [null, '入居者の要介護度が公表されていない'];
    var i = LEVELS.indexOf(u['要介護度']), share = 0;
    [i - 1, i, i + 1].forEach(function (j) { if (j >= 0 && j < LEVELS.length) share += f.dist[j]; });
    var lo = LEVELS[Math.max(0, i - 1)], hi = LEVELS[Math.min(LEVELS.length - 1, i + 1)];
    return [Math.min(100, 100 * share / P.CARE_FULL), '入居者の' + pct(share) + 'が' + lo + '〜' + hi];
  }

  function scoreMedical(f, u, M) {
    var needs = (u['医療'] || []).filter(function (n) { return NEEDS.indexOf(n) >= 0; });
    if (!needs.length) return [100, '必要な医療の指定なし', true, []];
    var ev = needs.map(function (n) { var m = f.med[NEEDS.indexOf(n)]; return [n, m[0], M.reasons[m[1]]]; });
    var marks = ev.map(function (e) { return e[1]; });
    var s = marks.indexOf('×') >= 0 ? 0 : 100 * marks.reduce(function (a, m) { return a + EV[m]; }, 0) / marks.length;
    return [s, ev.map(function (e) { return e[0] + ':' + e[1] + e[2]; }).join(' / '), marks.indexOf('△') < 0, ev];
  }

  function scoreQuality(f) {
    if (f.q == null) return [null, (f.qn || '').indexOf('記入が途中') >= 0 ? '質スコアの記入が途中のため使わない' : '質の情報が公表されていない'];
    var parts = [];
    if (f.qp != null) parts.push('質スコア' + f.qs.toFixed(2) + 'は' + GROUP_NAME[f.g] + f.qnum + '件の中で上から' + Math.max(1, rnd(100 - f.qp)) + '%');
    if (f.sp != null) parts.push('職員の指標（' + f.sk + '項目）は上から' + Math.max(1, rnd(100 - f.sp)) + '%');
    if ((f.qn || '').indexOf('未記入の項目が多い') >= 0) parts.push('質スコアは未記入が多く高めに出やすい');
    return [f.q, parts.join('、')];
  }

  // 質の点は「質スコアの順位×Q_WEIGHT＋職員の指標の順位×(1−Q_WEIGHT)」。Q_WEIGHT を変えたときはここで計算し直す
  function quality(f, P) {
    if (f.qp != null && f.sp != null) return P.Q_WEIGHT * f.qp + (1 - P.Q_WEIGHT) * f.sp;
    return f.qp != null ? f.qp : null;
  }

  function recommend(facs, u, M, P) {
    P = Object.assign({}, DEF, P || {});
    var out = [], dropped = {}, w = {};
    CONDS.forEach(function (c) { w[c] = ((u['重視'] || {})[c]) || 1; });
    var drop = function (k) { dropped[k] = (dropped[k] || 0) + 1; };
    facs.forEach(function (f) {
      var e = eligible(f, u);
      if (!e[0]) return drop(e[1]);
      var a = scoreArea(f, u, P);
      if (a[0] == null) return drop('希望の範囲の外');
      var c = scoreCost(f, u, M, P), cr = scoreCare(f, u, P), md = scoreMedical(f, u, M), q = scoreQuality(f);
      var qv = q[0] == null ? null : quality(f, P);
      if (qv == null && u['質の情報がない施設を別にする']) return drop('質の情報がないため別の一覧');
      out.push({ f: f, d: a[1], ad: a[3] || null, info: c[1], notes: e[2].concat(c[2]), med: md[3],
        s: { '地域': a[0], '費用': c[0], '介護度': cr[0], '医療対応': md[0], '介護の質': qv },
        why: { '地域': a[2], '介護度': cr[1], '医療対応': md[1], '介護の質': q[1] }, med_sure: md[2] });
    });
    if (!u['月の予算']) {
      var totals = out.filter(function (o) { return o.info; }).map(function (o) { return o.info['合計']; });
      out.forEach(function (o) { if (o.info) o.s['費用'] = 100 - pctRank(o.info['合計'], totals); });
    }
    var wsum = CONDS.reduce(function (a, c) { return a + w[c]; }, 0);
    out.forEach(function (o) {
      var f = o.f, info = o.info, known = {}, B = u['月の予算'];
      CONDS.forEach(function (c) { known[c] = o.s[c] != null; });
      if (f.town) o.notes.push('住所が町名までしか公表されていないので、距離はおおよそ');
      if (f.est) o.notes.push(f.g === 'ケアハウス' && !f.src ? KH_EST : f.src ? '番地の位置が分からないため、町名の位置を使った。距離はおおよそ' : '公表データの位置が誤りか空欄のため、同じ町名など近くのほかの事業所の位置から推定した。距離はおおよそ');
      o.why['費用'] = info ? ('月' + yen(info['合計']) + '円' + (info['合計_最高'] > info['合計'] ? '〜' + yen(info['合計_最高']) + '円' : '') +
        (info['部屋'] === '代表的なプラン' ? '（一覧の月額' : '（住まいと食事') + yen(info['住まいと食事']) + '円＋介護保険の自己負担' + yen(info['自己負担']) + '円、' + info['部屋'] + '）' +
        (B ? '。予算の' + pct(info['合計'] / B) : '')) : '月額が公表されていない';
      var sc = {};
      CONDS.forEach(function (c) { sc[c] = known[c] ? o.s[c] : P.NEUTRAL; });
      if (!known['介護の質']) sc['介護の質'] = P.Q_MISSING;
      o.sc = sc; o.known = known;
      o.total = CONDS.reduce(function (a, c) { return a + w[c] * sc[c]; }, 0) / wsum;
      o.sure = CONDS.filter(function (c) {
        return known[c] && !(c === '医療対応' && !o.med_sure) && !(c === '費用' && o.notes.some(function (n) { return n.indexOf('食費が公表されていない') >= 0; }));
      }).length;
    });
    out.sort(function (a, b) { return (b.total - a.total) || (b.sure - a.sure) || (a.d - b.d); });
    return { out: out, dropped: dropped };
  }

  return { LEVELS: LEVELS, CONDS: CONDS, NEEDS: NEEDS, DEF: DEF, GROUP_NAME: GROUP_NAME, recommend: recommend, km: km, areaDist: areaDist, yen: yen };
})();
if (typeof module !== 'undefined') module.exports = RE;
