/*:
 * @target MZ
 * @plugindesc （テスト用）URL に &osawari=ボスID を付けると、ニューゲームからそのボスのお触りへ直接入る
 * @help
 * 例: http://127.0.0.1:18090/index.html?test&osawari=1000
 * URL に osawari が無い時は何もしない（製品版では外してよい）。
 * お触りが終わったら（クリックで終了）、もう一度お触りに入る。
 */
(() => {
    'use strict';
    const m = /[?&]osawari=(\d+)/.exec(location.search);
    if (!m) return;
    const bossId = Number(m[1]);
    // &stage=1 で乱れ、&stage=2 で堕ちから始める（段階の番号は 0 から）
    const sm = /[?&]stage=(\d+)/.exec(location.search);
    if (sm && window.OSW) {
        const _start = OSW.start;
        OSW.start = function() {
            _start.apply(this, arguments);
            const n = Number(sm[1]);
            if (this.st && n > 0 && n < this.boss().osawari.stages.length) {
                // お触り開始のイベントが着衣の絵と動画を出し終えてから、ゲームと同じ「次の段階へ」で入る
                setTimeout(() => {
                    this.st.stage = n - 1;
                    this.nextStage($gameMap._interpreter);
                }, 1500);
            }
        };
    }

    // タイトルを飛ばしてニューゲーム
    Scene_Boot.prototype.startNormalGame = function() {
        this.checkPlayerLocation();
        DataManager.setupNewGame();
        SceneManager.goto(Scene_Map);
    };

    let started = false;
    const _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _update.apply(this, arguments);
        if (!this.isActive() || $gameMap.isEventRunning()) return;
        if (!window.$bossData) {
            if (!started) { $gameTemp.reserveCommonEvent(19); started = true; }  // ボスデータ
            return;
        }
        $gameVariables.setValue(51, bossId);
        $gameTemp.reserveCommonEvent(40);   // お触り開始
    };
})();
