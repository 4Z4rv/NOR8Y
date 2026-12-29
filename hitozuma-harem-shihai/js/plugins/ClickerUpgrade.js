/*:
 * @target MZ
 * @plugindesc クリッカーの強化（ショップ・会心・オート間隔・撃破報酬）の計算をまとめる
 * @author クリッカー（人妻）
 * @help
 * 値段の表と、能力の計算をここに集める。コモンイベントからは Upg.xxx() をスクリプトで呼ぶだけ。
 *   Upg.recalc()      … Lv と強化段階から、クリック・オートの威力、最大HP、経験値、オート間隔を計算し直す（CE31）
 *   Upg.refreshShop() … ショップの値段（V111〜116）と所持金（V109）を表示用に入れる
 *   Upg.buy(k)        … k 番目の強化を買う。結果を V119 に（1=買えた 0=お金が足りない 2=上限）
 *   Upg.hit(v)        … 変数 v（4=クリック 5=オート）の威力で敵HPを減らす。会心判定つき。実ダメージを V21、表示文を V110 に
 *   Upg.reward()      … 撃破報酬の円を渡し、ログ文を V37 に
 *
  * 数字：1段の効果 EFF＝15%、撃破報酬 GOLD＝最大HP×0.3、値段の上がり方 1.4倍（急所1.35・連打2.0）、最大HP＝(40+10×Lv)×体力
 * 変数：V101〜106＝強化段階 / V107＝オート間隔（フレーム） / V108＝1回の経験値 / V109＝所持金の表示用
 *       V110＝ダメージ表示の文 / V111〜116＝ショップの値段の表示 / V119＝購入の結果
 */
(() => {
    const V = n => $gameVariables.value(n);
    const S = (n, v) => $gameVariables.setValue(n, v);
    // 2026-10-30 調整（ユーザー「サクサク進むように」）：計算で 1人あたりのクリック数がステージ1〜4で 20/10/14/19 回・負けほぼ無し
    const EFF = 0.15;  // 指先・自動タップ・精力の 1段の効果（旧 0.25）
    const CLICK_GOLD = 0.01;  // クリック1回のお金＝敵の最大HP×CLICK_GOLD（最低1円）
    const GOLD = 0.3;  // 撃破報酬＝敵の最大HP×GOLD（強敵は2倍。旧 0.5）

    const Upg = {
        // 値段＝base × rate^段階（max は上限。0 なら上限なし）
        T: [
            { name: "Kỹ thuật đầu ngón tay", base: 50, rate: 1.4, max: 0 },     // クリックの威力 +15%
            { name: "Tự động tap", base: 80, rate: 1.4, max: 0 },   // オートの威力 +15%
            { name: "Thể lực", base: 40, rate: 1.4, max: 0 },         // 最大HP +15%
            { name: "Tinh lực", base: 60, rate: 1.4, max: 0 },         // 経験値 +15%
            { name: "Đâm trúng điểm yếu", base: 100, rate: 1.35, max: 15 }, // 会心率 +3%（基本5%・最大50%）
            { name: "Ứng dụng liên đả", base: 300, rate: 2.0, max: 5 },  // オート間隔 −8フレーム（60→20）
        ],
        // ストア画面に出す説明と、段階 l のときの効果の文字（「今→次」の表示に使う）
        DESC: [
            "Sát thương mỗi lần tap tăng lên.",
            "Sát thương mỗi đòn tự động tấn công tăng lên.",
            "HP tối đa tăng lên, chịu được đòn phản kích.",
            "Kinh nghiệm nhận được mỗi lần tap tăng lên.",
            "Dễ ra chí mạng (sát thương x2) hơn.",
            "Khoảng cách giữa các đòn tự động tấn công ngắn lại.",
        ],
        effect(k, l) {
            const L = Math.max(1, V(1));
            const base = Math.floor(L * Math.pow(1.05, L - 1));
            switch (k) {
                case 0: case 1: return String(Math.floor(base * (1 + EFF * l)) + l);  // 低レベルでも1段で最低+1
                case 2: return String(Math.floor((40 + 10 * L) * (1 + 0.15 * l)));
                case 3: return String(Math.max(1, Math.floor(L * (1 + EFF * l))) + l);
                case 4: return Math.min(50, 5 + 3 * l) + "%";
                case 5: return (Math.max(20, 60 - 8 * l) / 60).toFixed(2) + "giây";
            }
            return "";
        },
        lv(k) { return V(101 + k) || 0; },
        price(k) { const t = this.T[k]; return Math.floor(t.base * Math.pow(t.rate, this.lv(k))); },
        isMax(k) { const t = this.T[k]; return t.max > 0 && this.lv(k) >= t.max; },
        critRate() { return Math.min(50, 5 + 3 * this.lv(4)); },

        init() {
            for (let k = 0; k < this.T.length; k++) S(101 + k, 0);
            this.recalc();
        },
        recalc() {
            const L = Math.max(1, V(1));
            const base = Math.floor(L * Math.pow(1.05, L - 1));
            S(4, Math.floor(base * (1 + EFF * this.lv(0))) + this.lv(0));  // 低レベルでも1段で最低+1
            S(5, Math.floor(base * (1 + EFF * this.lv(1))) + this.lv(1));
            const oldMax = V(22);
            const max = Math.floor((40 + 10 * L) * (1 + 0.15 * this.lv(2)));  // サクサク調整：基本の最大HPを 20+7Lv → 40+10Lv
            S(22, max);
            S(23, oldMax > 0 ? Math.min(max, V(23) + Math.max(0, max - oldMax)) : max);
            S(108, Math.max(1, Math.floor(L * (1 + EFF * this.lv(3)))) + this.lv(3));
            S(107, Math.max(20, 60 - 8 * this.lv(5)));
            S(109, $gameParty.gold());
        },
        refreshShop() {
            for (let k = 0; k < this.T.length; k++) S(111 + k, this.isMax(k) ? "MAX" : this.price(k) + "Yên");
            S(109, $gameParty.gold());
        },
        buy(k) {
            if (this.isMax(k)) { S(119, 2); return; }
            const p = this.price(k);
            if ($gameParty.gold() < p) { S(119, 0); return; }
            $gameParty.loseGold(p);
            S(101 + k, this.lv(k) + 1);
            this.recalc();
            this.refreshShop();
            S(119, 1);
        },
        hit(v) {
            const crit = Math.random() * 100 < this.critRate();
            const d = V(v) * (crit ? 2 : 1);
            const alive = V(8) > 0;  // 叩く前に敵HPが残っていたか（オートのお金はこの時だけ）
            S(21, d);
            S(8, V(8) - d);
            let txt = crit ? "Chí mạng! -" + d : "-" + d;
            if (v === 4 || (v === 5 && alive)) {  // 1回ごとにお金（敵の最大HP×CLICK_GOLD・強敵2倍）。手はHP0の後も入る・オートはHP残りの間だけ（放置稼ぎ防止）。2026-11-19 ユーザー選択
                const g = Math.max(1, Math.floor(V(9) * CLICK_GOLD * (V(10) >= 2 ? 2 : 1) * (window.HzDiff ? HzDiff.gold() / HzDiff.hp() : 1) + 1e-6));
                $gameParty.gainGold(g);
                S(109, $gameParty.gold());
                txt += "  +" + g + "Yên";
            }
            S(110, txt);
        },
        reward() {
            const strong = V(10) >= 2;  // 敵タイプ 2 以上＝強敵
            const g = Math.max(1, Math.floor(V(9) * GOLD * (strong ? 2 : 1) * (window.HzDiff ? HzDiff.gold() / HzDiff.hp() : 1) + 1e-6));
            $gameParty.gainGold(g);
            S(109, $gameParty.gold());
            S(37, g + "Yên nhận được");
        },
    };
    window.Upg = Upg;
})();
