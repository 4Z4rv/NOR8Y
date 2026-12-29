/*:
 * @target MZ
 * @plugindesc 会話中、話している方の立ち絵を少し大きくする（LL_StandingPicture 用）
 * @base LL_StandingPicture
 * @orderAfter LL_StandingPicture
 * @help
 * LL_StandingPicture のフォーカス（話していない方が暗くなる）に合わせて、
 * 話している方の立ち絵を画面の下を軸に少しだけ大きくする。
 * 立ち絵が 1 人だけのとき（比べる相手がいないとき）は大きくしない。
 * 立ち絵の位置・大きさの設定は変えず、描くときだけ拡大する。
 *
 * @param zoom
 * @text 話している方の倍率
 * @type number
 * @decimals 2
 * @default 1.06
 */
(() => {
    'use strict';
    const P = PluginManager.parameters('HitozumaStandFocus');
    const ZOOM = Number(P.zoom || 1.06);
    const EASE = 0.2;

    // 描くときだけ、画面の下・立ち絵の横の真ん中を軸に拡大する（元の値はすぐ戻す）
    function zoomedUpdateTransform() {
        const z = this._hzZoom || 1;
        if (Math.abs(z - 1) < 0.001) return Sprite.prototype.updateTransform.call(this);
        const x = this.x, y = this.y, sx = this.scale.x, sy = this.scale.y;
        const px = x + this._frame.width * sx / 2, py = Graphics.height;
        this.x = px + (x - px) * z; this.y = py + (y - py) * z;
        this.scale.x = sx * z; this.scale.y = sy * z;
        Sprite.prototype.updateTransform.call(this);
        this.x = x; this.y = y; this.scale.x = sx; this.scale.y = sy;
    }

    const _update = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() {
        _update.call(this);
        const sp = this._spSprites, pics = $gameSystem && $gameSystem._LL_StandingPicture_pictures;
        if (!sp || !pics) return;
        const shown = i => pics[i] && pics[i].show && sp[i] && sp[i].opacity > 0;
        let others = false;
        for (let i = 0; i < sp.length; i++) if (shown(i) && !pics[i].focus) others = true;
        for (let i = 0; i < sp.length; i++) {
            const s = sp[i];
            if (!s) continue;
            if (s.updateTransform !== zoomedUpdateTransform) s.updateTransform = zoomedUpdateTransform;
            const target = shown(i) && pics[i].focus && others ? ZOOM : 1;
            s._hzZoom = (s._hzZoom || 1) + (target - (s._hzZoom || 1)) * EASE;
        }
    };
})();
