// firestore.rules のテスト。npx firebase emulators:exec --only firestore "node rules.test.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-kaigo', firestore: { rules: readFileSync(process.env.RULES || new URL('./firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const ok = [], ng = [];
async function t(name, p) { try { await p; ok.push(name); } catch (e) { ng.push(name + ' : ' + e.message.split('\n')[0]); } }
const tok = email => ({ email, email_verified: true });
const db = (uid, email) => env.authenticatedContext(uid, tok(email || uid + '@ex.jp')).firestore();
const anon = env.unauthenticatedContext().firestore();
const now = serverTimestamp();
const app = uid => ({ name: '山田 花子', job: 'ケアマネジャー', license: '24012345', office: 'つばめ居宅介護支援事業所', officeNo: '2470100001', city: '津市', email: uid + '@ex.jp', status: 'pending', createdAt: now, updatedAt: now });
const FAC = '2470503604-00-510';
const rev = uid => ({ uid, facId: FAC, facName: 'しおりの里', year: 2025, involve: '入居中の方に関わった', scores: [5, 4, 0, 3, 5, 4, 3], visit: 'はい', reply: '2〜3日', wait: '1〜3か月', fit: ['認知症の方'], tip: '', confirm: true, status: 'pending', createdAt: now, updatedAt: now });

await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => {
  await setDoc(doc(c.firestore(), 'admins/boss'), { note: '運営者' });
});
const A = db('alice'), B = db('bob'), M = db('boss');

// 申請
await t('ログインしていない人は申請できない', assertFails(setDoc(doc(anon, 'experts/alice'), app('alice'))));
await t('本人は申請できる', assertSucceeds(setDoc(doc(A, 'experts/alice'), app('alice'))));
await t('他人の名前で申請できない', assertFails(setDoc(doc(B, 'experts/alice'), app('alice'))));
await t('最初から承認済みにはできない', assertFails(setDoc(doc(B, 'experts/bob'), { ...app('bob'), status: 'approved' })));
await t('メールがログインと違うと申請できない', assertFails(setDoc(doc(B, 'experts/bob'), { ...app('bob'), email: 'x@ex.jp' })));
await t('事業所番号が10桁でないと申請できない', assertFails(setDoc(doc(B, 'experts/bob'), { ...app('bob'), officeNo: '123' })));
await t('メール未確認では申請できない', assertFails(setDoc(doc(env.authenticatedContext('carol', { email: 'carol@ex.jp', email_verified: false }).firestore(), 'experts/carol'), app('carol'))));
await t('余計な欄は入れられない', assertFails(setDoc(doc(B, 'experts/bob'), { ...app('bob'), checkNote: '確認済み' })));
await t('ケアマネ以外は事業所番号なしで申請できる', assertSucceeds(setDoc(doc(db('dan'), 'experts/dan'), { ...app('dan'), job: '病院の相談員（MSW など）', officeNo: '' })));
await t('ケアマネは事業所番号なしでは申請できない', assertFails(setDoc(doc(db('eve'), 'experts/eve'), { ...app('eve'), officeNo: '' })));
await t('bob も申請', assertSucceeds(setDoc(doc(B, 'experts/bob'), app('bob'))));
await t('他人の申請は読めない', assertFails(getDoc(doc(B, 'experts/alice'))));
await t('自分の申請は読める', assertSucceeds(getDoc(doc(A, 'experts/alice'))));
await t('本人は自分を承認できない', assertFails(updateDoc(doc(A, 'experts/alice'), { status: 'approved', updatedAt: now })));
await t('審査待ちのあいだは書き直せる', assertSucceeds(updateDoc(doc(A, 'experts/alice'), { city: '津市（白塚）', updatedAt: now })));
await t('一般の人は申請の一覧を読めない', assertFails(getDocs(collection(A, 'experts'))));
await t('運営者は申請の一覧を読める', assertSucceeds(getDocs(query(collection(M, 'experts'), where('status', '==', 'pending')))));

// 承認前の評価
await t('承認前は評価を書けない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), rev('alice'))));
await t('運営者は承認できる', assertSucceeds(updateDoc(doc(M, 'experts/alice'), { status: 'approved', checkNote: '12/10 事業所に電話、在籍を確認', checkedAt: now, checkedBy: 'boss' })));
await t('運営者でも申請の中身は変えられない', assertFails(updateDoc(doc(M, 'experts/bob'), { name: '別人', checkedAt: now, checkedBy: 'boss' })));
await t('承認後は本人が申請を書き換えられない', assertFails(updateDoc(doc(A, 'experts/alice'), { office: '別の事業所', updatedAt: now })));
await t('運営者でなければ admins は作れない', assertFails(setDoc(doc(A, 'admins/alice'), {})));

// 評価
await t('承認された人は評価を書ける', assertSucceeds(setDoc(doc(A, `reviews/alice_${FAC}`), rev('alice'))));
await t('文書の名前と施設が合わないと書けない', assertFails(setDoc(doc(A, 'reviews/alice_0000000000-00-000'), rev('alice'))));
await t('承認されていない人は書けない', assertFails(setDoc(doc(B, `reviews/bob_${FAC}`), rev('bob'))));
await t('他人のふりをして書けない', assertFails(setDoc(doc(B, `reviews/alice_${FAC}`), rev('alice'))));
await t('点が6だと書けない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), { ...rev('alice'), scores: [6, 4, 0, 3, 5, 4, 3] })));
await t('来年の年は書けない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), { ...rev('alice'), year: 2099 })));
await t('最初から掲載可にはできない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), { ...rev('alice'), status: 'ok' })));
await t('新しく書くとき運営者の欄は入れられない', assertFails(setDoc(doc(A, 'reviews/alice_2470503605-00-510'), { ...rev('alice'), facId: '2470503605-00-510', checkedBy: 'boss', checkedAt: now })));  // SECURITY_V1
await t('選択肢にない答えは書けない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), { ...rev('alice'), fit: ['お金持ち'] })));
await t('確認にチェックがないと書けない', assertFails(setDoc(doc(A, `reviews/alice_${FAC}`), { ...rev('alice'), confirm: false })));
await t('自分の評価は読める', assertSucceeds(getDoc(doc(A, `reviews/alice_${FAC}`))));
await t('まだない自分の評価を確かめられる', assertSucceeds(getDoc(doc(A, 'reviews/alice_1111111111-00-111'))));
await t('自分の評価の一覧を読める', assertSucceeds(getDocs(query(collection(A, 'reviews'), where('uid', '==', 'alice')))));
await t('他人の評価は読めない', assertFails(getDoc(doc(B, `reviews/alice_${FAC}`))));
await t('全員の評価の一覧は読めない', assertFails(getDocs(collection(B, 'reviews'))));
await t('ログインしていない人は評価を読めない', assertFails(getDoc(doc(anon, `reviews/alice_${FAC}`))));
await t('本人は自分で掲載可にできない', assertFails(updateDoc(doc(A, `reviews/alice_${FAC}`), { status: 'ok' })));
await t('運営者は掲載可にできる', assertSucceeds(updateDoc(doc(M, `reviews/alice_${FAC}`), { status: 'ok', reason: '', checkedAt: now, checkedBy: 'boss' })));
await t('運営者でも点は変えられない', assertFails(updateDoc(doc(M, `reviews/alice_${FAC}`), { scores: [1, 1, 1, 1, 1, 1, 1], checkedAt: now, checkedBy: 'boss' })));
await t('本人が書き直すと審査待ちに戻る', assertSucceeds(updateDoc(doc(A, `reviews/alice_${FAC}`), { scores: [4, 4, 0, 3, 5, 4, 3], status: 'pending', updatedAt: now })));
await t('本人が書き直して掲載可のままにはできない', assertFails(updateDoc(doc(A, `reviews/alice_${FAC}`), { scores: [3, 4, 0, 3, 5, 4, 3], status: 'ok', updatedAt: now })));
await t('運営者は全員の評価を読める', assertSucceeds(getDocs(collection(M, 'reviews'))));
await t('止められた人は評価を書けない', (async () => {
  await assertSucceeds(updateDoc(doc(M, 'experts/alice'), { status: 'suspended', checkedAt: now, checkedBy: 'boss' }));
  await assertFails(setDoc(doc(A, 'reviews/alice_2222222222-00-222'), { ...rev('alice'), facId: '2222222222-00-222' }));
})());
await t('他人の評価は消せない', assertFails(deleteDoc(doc(B, `reviews/alice_${FAC}`))));
await t('本人は自分の評価を消せる', assertSucceeds(deleteDoc(doc(A, `reviews/alice_${FAC}`))));
await t('本人は自分の登録を消せる', assertSucceeds(deleteDoc(doc(A, 'experts/alice'))));

console.log(`通った ${ok.length} / ${ok.length + ng.length}`);
ng.forEach(x => console.log('NG ' + x));
await env.cleanup();
process.exit(ng.length ? 1 : 0);
