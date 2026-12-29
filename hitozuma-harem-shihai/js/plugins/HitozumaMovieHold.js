/*:
 * @target MZ
 * @plugindesc 動画の切り替え中に一瞬マップが見えるのを防ぐ（前の絵を、次の動画が映るまで残す）
 * @base MoviePicture
 * @orderAfter MoviePicture
 * @help
 * MoviePicture でピクチャを次の動画に替えると、読み込みが終わるまで何も映らず、下のマップが一瞬見える。
 * 替える直前の絵（前の動画の最後のコマ・または前の静止画）を写し取り、
 * 次の動画が実際に映り始めるまで同じ位置に置いておく（最大 3 秒）。
 */
(() => {
    'use strict';
    const MAX_FRAMES = 180;

    function snapshot(sp) {
        const bmp = sp.bitmap;
        if (!bmp || !sp.visible || sp.opacity <= 0) return null;
        const v = bmp._video;
        if (v) {
            if (v.readyState < 2 || !v.videoWidth) return null;
            const b = new Bitmap(v.videoWidth, v.videoHeight);
            b.context.drawImage(v, 0, 0);
            b._baseTexture.update();
            return b;
        }
        return bmp.isReady && bmp.isReady() && bmp.width > 0 ? bmp : null;
    }

    const _loadVideo = Sprite_Picture.prototype.loadVideo;
    Sprite_Picture.prototype.loadVideo = function() {
        const snap = snapshot(this);
        if (snap && this.parent) {
            this.removeHold();
            const h = new Sprite(snap);
            h.x = this.x; h.y = this.y;
            h.anchor.x = this.anchor.x; h.anchor.y = this.anchor.y;
            h.scale.x = this.scale.x * (this.bitmap && this.bitmap.width ? this.bitmap.width / snap.width : 1);
            h.scale.y = this.scale.y * (this.bitmap && this.bitmap.height ? this.bitmap.height / snap.height : 1);
            h.opacity = this.opacity; h.blendMode = this.blendMode;
            this.parent.addChildAt(h, this.parent.children.indexOf(this));
            this._hzHold = h; this._hzHoldFrames = 0;
        }
        _loadVideo.apply(this, arguments);
    };

    Sprite_Picture.prototype.removeHold = function() {
        if (this._hzHold) {
            if (this._hzHold.parent) this._hzHold.parent.removeChild(this._hzHold);
            this._hzHold = null;
        }
    };

    const _update = Sprite_Picture.prototype.update;
    Sprite_Picture.prototype.update = function() {
        _update.apply(this, arguments);
        if (!this._hzHold) return;
        this._hzHoldFrames++;
        const v = this.bitmap && this.bitmap._video;
        const shown = v && v.readyState >= 2 && v.currentTime > 0 && this.visible && this.opacity > 0;
        const gone = !this.picture() || !this.visible;   // ピクチャが消された時は残さない
        if (shown || gone || this._hzHoldFrames > MAX_FRAMES) this.removeHold();
    };
})();
