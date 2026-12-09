# 専門職の登録と評価（Firebase）

- `firestore.rules` … 誰が何を読み書きできるか。専門職は運営者が在籍を確かめて「登録済み」にした人だけが評価を書ける。評価は本人と運営者しか読めない。運営者は `admins/{uid}` があるアカウント（Firebase の画面で手で作る）
- 画面：`expert.html`（専門職の申請・評価）、`admin.html`（運営者の確認）、共通の `fb.js`。Firebase の SDK は `fbsdk.js` にまとめて置いている（外部の CDN を使わない）
- 公開サイトには評価そのものは出さない。運営者が `admin.html` の「書き出す」で CSV を作り、`build_reviews.py` で `reviews.json`（3件以上の施設の集計だけ）を作って載せる

## テスト
```
npm i -D firebase-tools @firebase/rules-unit-testing firebase playwright esbuild
cd firebase
npx firebase emulators:exec --only firestore "node rules.test.mjs" --project demo-kaigo     # 決まりのテスト
npx firebase emulators:start --only auth,firestore                    # 画面の試し（別の窓で）
python3 -m http.server 8765 --bind 127.0.0.1  （サイトの直下で）
node ui.test.js                                                       # 画面の通しテスト
```
試しの環境では `expert.html?emu` のように `?emu` を付けて localhost で開く。

## SDK を作り直すとき
`npx esbuild firebase/sdk-entry.js --bundle --format=esm --minify --legal-comments=eof --outfile=fbsdk.js`

## 本番の準備（運営者）
1. Firebase でプロジェクトを作る（無料の Spark プラン）。Firestore を「本番モード」、場所は asia-northeast1（東京）
2. Authentication で「Google」と「メールリンク」を有効にし、承認済みドメインに `mk388859.github.io` を足す
3. ウェブアプリを登録して、出てきた apiKey・authDomain・projectId・appId を `fb.js` の FB_CONFIG に入れる
4. `firestore.rules` を公開する（Firebase の画面に貼るか `firebase deploy --only firestore:rules`）
5. 自分で `admin.html` にログインし、出てきた番号で Firestore に `admins/<番号>` を作る
