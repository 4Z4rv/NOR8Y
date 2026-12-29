/*:
 * @target MZ
 * @plugindesc 戦闘HUDに経験値バーを出す（プレイヤーのHPゲージのすぐ下）
 * @help
 * 変数2（現在EXP）÷ 変数3（次Lv必要EXP）でバーを伸ばし、右に「あと N」を出す。
 * 戦闘HUD（ピクチャ8 = phud_bar_fg 1）が出ている間だけ表示する。イベントの変更は不要。
 */
(() => {
    'use strict';
    const V_EXP = 2, V_NEED = 3, HUD_PIC = 8, HUD_NAME = 'phud_bar_fg 1';
    const X = 58, Y = 66, W = 400, H = 22, BX = 52, BW = 220, BH = 9;   // 「あと N」が所持金（x=430）に被らない長さ（2026-11-19）

    class Sprite_HzExp extends Sprite {
        constructor() {
            super(new Bitmap(W, H));
            this.x = X; this.y = Y; this._key = '';
        }
        update() {
            super.update();
            const p = $gameScreen.picture(HUD_PIC);
            const on = !!(p && p.name() === HUD_NAME);
            this.visible = on;
            if (!on) return;
            this.opacity = p.opacity();
            const exp = $gameVariables.value(V_EXP), need = Math.max(1, $gameVariables.value(V_NEED));
            const key = exp + '/' + need;
            if (key !== this._key) { this._key = key; this.redraw(exp, need); }
        }
        redraw(exp, need) {
            const b = this.bitmap, ctx = b.context, r = Math.max(0, Math.min(1, exp / need));
            b.clear();
            b.fontSize = 15; b.fontBold = true; b.outlineWidth = 3; b.outlineColor = 'rgba(40,0,30,0.9)';
            b.textColor = '#ffd9f2';
            b.drawText('EXP', 0, 0, BX - 6, H, 'right');
            const y = (H - BH) / 2;
            ctx.save();
            ctx.fillStyle = 'rgba(30,6,28,0.85)'; ctx.fillRect(BX, y, BW, BH);
            const g = ctx.createLinearGradient(BX, 0, BX + BW, 0);
            g.addColorStop(0, '#ffcf5a'); g.addColorStop(1, '#ff6fb8');
            ctx.fillStyle = g; ctx.fillRect(BX + 1, y + 1, Math.round((BW - 2) * r), BH - 2);
            ctx.strokeStyle = 'rgba(255,170,220,0.9)'; ctx.lineWidth = 1; ctx.strokeRect(BX + 0.5, y + 0.5, BW - 1, BH - 1);
            ctx.restore();
            b._baseTexture.update();
            b.fontSize = 14; b.textColor = '#ffffff';
            b.drawText('Còn ' + Math.max(0, need - exp), BX + BW + 6, 0, 84, H, 'left');   // 幅 84 を超える時は縮めて収める
        }
    }

    const _cul = Spriteset_Map.prototype.createUpperLayer;
    Spriteset_Map.prototype.createUpperLayer = function() {
        _cul.call(this);
        this._hzExp = new Sprite_HzExp();
        this.addChild(this._hzExp);
    };
})();
