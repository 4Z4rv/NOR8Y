/*:
 * @target MZ
 * @plugindesc スチル・動画ピクチャを画面サイズに自動で合わせる
 * @author クリッカー（人妻）
 * @help
 * ファイル名が stills/ で始まるピクチャと、MoviePicture の動画ピクチャを、
 * 元のサイズに関係なく画面いっぱい（縦横比を保ったまま、はみ出しは上下左右に等分）に拡大する。
 * 1216x832 の画像も、別の解像度の動画も、命令側の拡大率は 100% のままでよい。
 * 画面と同じサイズの絵には何もしない。
 * MoviePicture・MOG_PictureEffects より下に置く。
 */
(() => {
    const isStill = pic => pic && (pic.name().startsWith("stills/") || (pic.isVideo && pic.isVideo()));

    const _updateScale = Sprite_Picture.prototype.updateScale;
    Sprite_Picture.prototype.updateScale = function() {
        _updateScale.apply(this, arguments);
        this._fitScale = 1;
        const pic = this.picture();
        const bmp = this.bitmap;
        if (!isStill(pic) || !bmp || !bmp.width || !bmp.height) return;
        if ((bmp.isReady && !bmp.isReady()) || bmp.width <= 1) return;  // 読み込み前（動画は 1x1 の仮サイズ）は合わせない
        const w = bmp.width, h = bmp.height;
        if (w === Graphics.width && h === Graphics.height) return;
        const s = Math.max(Graphics.width / w, Graphics.height / h);
        this._fitScale = s;
        this.scale.x *= s;
        this.scale.y *= s;
        if (pic.origin() === 0) {  // 左上原点のとき、はみ出しを等分して中央に置く
            this.x += (Graphics.width - w * this.scale.x) / 2;
            this.y += (Graphics.height - h * this.scale.y) / 2;
        }
    };

    // MOG_PictureEffects のクイックズーム（クリック演出）は、原点を下中央に移す時に
    // 元の大きさ（拡大前）で位置をずらす。拡大した分だけ足して、演出中も位置と大きさを保つ
    const _updatePicQuickZoom = Sprite_Picture.prototype.updatePicQuickZoom;
    if (_updatePicQuickZoom) {
        Sprite_Picture.prototype.updatePicQuickZoom = function(picture) {
            _updatePicQuickZoom.apply(this, arguments);
            const s = this._fitScale || 1;
            if (s === 1 || !this._picData) return;
            this.x += (this.scale.x > 0 ? 1 : -1) * (this._picData.cw / 2) * (s - 1);
            this.y += this._picData.ch * (s - 1);
        };
    }
})();
