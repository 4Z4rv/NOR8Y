/*:
 * @target MZ
 * @plugindesc ブラウザで遊ぶ時も、最初から画面をウィンドウに合わせる
 * @author クリッカー（人妻）
 * @help
 * ツクールMZは、ブラウザで開くと画面を原寸（1536x1024）で出すので、ウィンドウより大きいとはみ出す。
 * テストプレイ・exe と同じく、最初から拡大縮小モード（F3 と同じ）にする。F3 で切り替えはそのまま使える。
 */
(() => {
    Graphics._defaultStretchMode = function() {
        return true;
    };
})();
