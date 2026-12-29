/*:
 * @target MZ
 * @plugindesc 戦闘HUDの飾り画像の位置合わせ（人妻版_企画/UI/窓UI部品/build_hud.py が生成。手で直さない）
 * @help
 * HPゲージ・AUTO・終了ボタンの画像を差し替えたので大きさが変わった。
 * コモンイベントの「ピクチャの表示」はそのままにして、ここで表示位置だけを置き換える（原点＝左上のときだけ）。
 */
(() => {
    const POS = {"phud_bar_bg 1": [10, 12], "phud_bar_fg 1": [110, 29], "hp_bar_bg 1": [1089, 4], "hp_bar_fg 1": [1189, 21], "button_auto_off 1": [12, 80], "button_auto_on 1": [12, 80], "button_cancel": [12, 924]};
    const _show = Game_Screen.prototype.showPicture;
    Game_Screen.prototype.showPicture = function(id, name, origin, x, y, ...rest) {
        const p = POS[name];
        if (p && origin === 0) { x = p[0]; y = p[1]; }
        return _show.call(this, id, name, origin, x, y, ...rest);
    };
})();
