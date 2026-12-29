/*:
 * @target MZ
 * @plugindesc 戦闘中、スペース（決定キー：Space/Enter/Z）でも敵をクリックしたことにする
 * @author クリッカー（人妻）
 * @help
 * 戦闘中（スイッチ2 ON）で、ピクチャ1にクリック処理（CE22）が登録されている間だけ、
 * 決定キーを押すたびに CE22 を呼ぶ（押しっぱなしは1回）。メッセージ表示中は呼ばない。
 * 撃破後は CE24 が登録を外すので反応しない。2026-11-19 ユーザー依頼
 */
(() => {
    const _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _update.apply(this, arguments);
        if (!$gameSwitches.value(2) || $gameMessage.isBusy() || !Input.isTriggered("ok")) return;
        const ev = $gameScreen.findPictureEvent && $gameScreen.findPictureEvent(1, 1);
        if (!ev || Number(ev.commonEventId) !== 22 || $gameSwitches.value(ev.invalidSwitchId)) return;
        if (!$gameScreen.picture(1)) return;
        $gameMap.setupDynamicCommon(22);
    };
})();
