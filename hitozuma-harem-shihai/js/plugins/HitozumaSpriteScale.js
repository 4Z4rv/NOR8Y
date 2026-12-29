/*:
 * @target MZ
 * @plugindesc ヒロイン（$名前 の1人用歩行グラ）をマップで少し大きく描く
 * @help
 * ヒロインの歩行グラは背丈はキモ男と同じでも細身なので小さく見える。
 * 画像は変えず、マップに描くときだけ足元を軸に拡大する。
 * 対象：ファイル名が「$」で始まる歩行グラ（!$ring のような「!」付きの物・キモ男 People2 は対象外）。
 *
 * @param scale
 * @text 倍率
 * @type number
 * @decimals 2
 * @default 1.20
 */
(() => {
    'use strict';
    const S = Number(PluginManager.parameters('HitozumaSpriteScale').scale || 1.2);
    const _upd = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function() {
        _upd.call(this);
        const c = this._character;
        const big = c && !this._tileId && /^\$/.test(c.characterName());
        const k = big ? S : 1;
        if (this.scale.x !== k) { this.scale.x = k; this.scale.y = k; }
    };
})();
