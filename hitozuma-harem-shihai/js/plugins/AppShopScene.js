/*:
 * @target MZ
 * @plugindesc 強化ストア（リコのアプリ『執念クリッカー』の画面）。ClickerUpgrade.js の Upg を使う
 * @author クリッカー（人妻）
 * @help
 * スマホアプリ風の強化画面。6種類の強化を1画面に並べ、アイコン・説明・Lv・「今→次」の効果・値段つきのボタンを出す。
 * マウス／タッチでボタンを押すと購入。キーボードは上下で選び、決定で購入、キャンセルで閉じる。
 * 画像（無くても文字だけで動く）：img/pictures/app/icon_0〜5.png（強化のアイコン）、img/pictures/app/riko.png（リコの顔）
 * 開き方：SceneManager.push(Scene_AppShop)。AppMenu.js がメニューから開く。
 * ClickerUpgrade.js より下に置く。
 */
(() => {
    const W = 1000, H = 944;
    const COL = {
        bg: "#1b0f1f", card: "#2a1630", cardSel: "#3a1d42", pink: "#ff4fa0", pink2: "#c02a7e", line: "#5a2a55",
        text: "#ffffff", sub: "#d9b8d0", gold: "#ffd34d", grey: "#5b4a5e",
    };
    const fmt = n => Number(n).toLocaleString("ja-JP");

    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }
    function grad(ctx, x, y, h, a, b) {
        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, a);
        g.addColorStop(1, b);
        return g;
    }

    class Scene_AppShop extends Scene_MenuBase {
        create() {
            super.create();
            this._sel = 0;
            this._msg = "…Thế, cậu muốn cường hóa cái gì? Xài bao nhiêu thì mạnh lên bấy nhiêu đó.";
            this._icons = [0, 1, 2, 3, 4, 5].map(k => ImageManager.loadPicture("app/icon_" + k));
            this._riko = ImageManager.loadPicture("app/riko");
            // 飾りの画像（人妻版_企画/UI/窓UI部品/build_hud.py が作る。無ければ前の図形で描く）
            this._ui = {};
            for (const k of ["panel", "card", "card_sel", "buy", "buy_off", "close", "tile", "money"]) this._ui[k] = ImageManager.loadPicture("app/ui_" + k);
            this._panel = new Sprite(new Bitmap(W, H));
            this._panel.x = (Graphics.width - W) / 2;
            this._panel.y = (Graphics.height - H) / 2;
            this.addChild(this._panel);
            Upg.refreshShop();
        }
        start() {
            super.start();
            this.refresh();
        }
        isReady() {
            return super.isReady() && this._icons.every(b => b.isReady() || b.isError()) && (this._riko.isReady() || this._riko.isError())
                && Object.values(this._ui).every(b => b.isReady() || b.isError());
        }
        rowY(k) { return 216 + k * 120; }
        btnRect(k) { return { x: W - 48 - 260, y: this.rowY(k) + 12, w: 260, h: 88 }; }
        closeRect() { return { x: W - 84, y: 30, w: 60, h: 60 }; }

        ui(k) { const b = this._ui && this._ui[k]; return b && b.isReady() && b.width ? b : null; }
        // 画像を (cx, cy) を中心に等倍で置く
        putC(k, cx, cy) {
            const b = this.ui(k);
            if (!b) return false;
            this._panel.bitmap.blt(b, 0, 0, b.width, b.height, Math.round(cx - b.width / 2), Math.round(cy - b.height / 2));
            return true;
        }

        refresh() {
            const bmp = this._panel.bitmap;
            const ctx = bmp.context;
            bmp.clear();
            bmp.fontFace = $gameSystem.mainFontFace();
            // 本体
            ctx.save();
            ctx.shadowColor = COL.pink;
            ctx.shadowBlur = 24;
            rr(ctx, 4, 4, W - 8, H - 8, 36);
            ctx.fillStyle = COL.bg;
            ctx.fill();
            ctx.restore();
            rr(ctx, 4, 4, W - 8, H - 8, 36);
            ctx.strokeStyle = COL.pink;
            ctx.lineWidth = 3;
            ctx.stroke();
            // ヘッダー
            ctx.save();
            rr(ctx, 4, 4, W - 8, 112, 36);
            ctx.clip();
            ctx.fillStyle = grad(ctx, 0, 4, 112, "#ff3d8b", "#8a1a66");
            ctx.fillRect(0, 0, W, 120);
            ctx.restore();
            if (this._riko.isReady() && this._riko.width) {
                const s = 104 / this._riko.height;
                bmp.blt(this._riko, 0, 0, this._riko.width, this._riko.height, 22, 8, this._riko.width * s, 104);
            }
            bmp.fontBold = true;
            bmp.fontSize = 20;
            bmp.textColor = "#ffd6ea";
            bmp.drawText("♥ Máy click chấp niệm", 140, 18, 400, 28);
            bmp.fontSize = 40;
            bmp.textColor = COL.text;
            bmp.drawText("Cửa hàng cường hóa", 140, 46, 400, 52);
            // 所持金
            if (!this.putC("money", W - 260, 60)) {
                rr(ctx, W - 410, 30, 300, 60, 30);
                ctx.fillStyle = "rgba(0,0,0,0.45)";
                ctx.fill();
            }
            bmp.fontSize = 30;
            bmp.textColor = COL.gold;
            bmp.drawText(fmt($gameParty.gold()) + "Yên", W - 400, 30, 280, 60, "right");
            // 閉じる
            const c = this.closeRect();
            if (this.ui("close")) {
                this.putC("close", c.x + c.w / 2, c.y + c.h / 2);
            } else {
            ctx.beginPath();
            ctx.arc(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, 0, Math.PI * 2);
            ctx.fillStyle = "#e0306a";
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 3;
            ctx.stroke();
            }
            bmp.fontSize = 32;
            bmp.textColor = "#fff";
            bmp.drawText("✕", c.x, c.y + 2, c.w, c.h, "center");
            // 外枠の飾り（見出しの下から）
            this.putC("panel", W / 2, 108 + 836 / 2);
            // リコのひとこと
            bmp.fontBold = false;
            bmp.fontSize = 22;
            bmp.textColor = COL.sub;
            bmp.drawText("Riko:" + this._msg, 80, 140, W - 160, 48);
            // 行
            for (let k = 0; k < Upg.T.length; k++) this.drawRow(k);
            bmp._baseTexture.update();
        }

        drawRow(k) {
            const bmp = this._panel.bitmap;
            const ctx = bmp.context;
            const y = this.rowY(k), x = 36, w = W - 72, h = 112;
            const lv = Upg.lv(k), max = Upg.isMax(k), price = Upg.price(k), can = !max && $gameParty.gold() >= price;
            rr(ctx, x, y, w, h, 20);
            ctx.fillStyle = k === this._sel ? COL.cardSel : COL.card;
            ctx.fill();
            if (!this.putC(k === this._sel ? "card_sel" : "card", x + w / 2, y + h / 2)) {
                ctx.strokeStyle = k === this._sel ? COL.pink : COL.line;
                ctx.lineWidth = k === this._sel ? 3 : 1.5;
                ctx.stroke();
            }
            // アイコン
            if (!this.putC("tile", x + 58, y + 56)) {
                rr(ctx, x + 12, y + 10, 92, 92, 18);
                ctx.fillStyle = grad(ctx, 0, y + 10, 92, "#ff7cc0", "#7a1d6a");
                ctx.fill();
            }
            const ic = this._icons[k];
            if (ic.isReady() && ic.width) {  // 縦横比を保って 84x84 の枠の中央に
                const s = 84 / Math.max(ic.width, ic.height), iw = ic.width * s, ih = ic.height * s;
                bmp.blt(ic, 0, 0, ic.width, ic.height, x + 16 + (84 - iw) / 2, y + 14 + (84 - ih) / 2, iw, ih);
            }
            // 名前と説明
            bmp.fontBold = true;
            bmp.fontSize = 28;
            bmp.textColor = COL.text;
            bmp.drawText(Upg.T[k].name, x + 120, y + 12, 330, 40);
            bmp.fontBold = false;
            bmp.fontSize = 19;
            bmp.textColor = COL.sub;
            bmp.drawText(Upg.DESC[k], x + 120, y + 56, 330, 40);
            // Lv と 今→次
            const mx = x + 450;
            bmp.fontBold = true;
            bmp.fontSize = 22;
            bmp.textColor = COL.text;
            bmp.drawText("Lv. " + lv + (Upg.T[k].max ? " / " + Upg.T[k].max : ""), mx, y + 10, 200, 32);
            rr(ctx, mx, y + 50, 200, 44, 14);
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.fill();
            bmp.fontSize = 22;
            bmp.textColor = COL.sub;
            bmp.drawText(Upg.effect(k, lv), mx + 8, y + 50, 80, 44, "center");
            bmp.textColor = COL.pink;
            bmp.drawText("▶", mx + 86, y + 50, 28, 44, "center");
            bmp.textColor = max ? COL.sub : "#ff9ccd";
            bmp.drawText(max ? "MAX" : Upg.effect(k, lv + 1), mx + 112, y + 50, 84, 44, "center");
            // ボタン
            const b = this.btnRect(k);
            if (!this.putC(can ? "buy" : "buy_off", b.x + b.w / 2, b.y + b.h / 2)) {
                rr(ctx, b.x, b.y, b.w, b.h, 18);
                ctx.fillStyle = can ? grad(ctx, 0, b.y, b.h, COL.pink, COL.pink2) : COL.grey;
                ctx.fill();
            }
            bmp.fontSize = 30;
            bmp.textColor = can ? "#fff" : "#bba8bd";
            bmp.drawText(max ? "MAX" : fmt(price) + "Yên", b.x, b.y + 6, b.w, 42, "center");
            bmp.fontSize = 17;
            bmp.drawText(max ? "Đã cường hóa tối đa" : can ? "Cường hóa" : "Không đủ tiền", b.x, b.y + 46, b.w, 30, "center");
        }

        buy(k) {
            Upg.buy(k);
            const r = $gameVariables.value(119);
            if (r === 1) {
                AudioManager.playSe({ name: "Shop1", volume: 90, pitch: 100, pan: 0 });
                this._msg = Upg.T[k].name + ", cường hóa xong. …Đó, ngón tay nhẹ hẳn ra rồi chứ♡";
            } else if (r === 2) {
                SoundManager.playBuzzer();
                this._msg = "Không mạnh hơn được nữa đâu. Tới giới hạn rồi.";
            } else {
                SoundManager.playBuzzer();
                this._msg = "Không đủ tiền đâu. Đi mà dụ thêm mấy bà vợ người ta rồi kiếm tiền về đi.";
            }
            this._sel = k;
            this.refresh();
        }

        hit(r, x, y) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }

        // カーソルが乗った行を選択にする（マウスが動いたときだけ判定）
        updateHover() {
            const mx = TouchInput.x, my = TouchInput.y;
            if (mx === this._lastX && my === this._lastY) return;
            this._lastX = mx;
            this._lastY = my;
            const x = mx - this._panel.x, y = my - this._panel.y;
            for (let k = 0; k < Upg.T.length; k++) {
                if (this.hit({ x: 36, y: this.rowY(k), w: W - 72, h: 112 }, x, y)) {
                    if (k !== this._sel) {
                        this._sel = k;
                        SoundManager.playCursor();
                        this.refresh();
                    }
                    return;
                }
            }
        }

        update() {
            super.update();
            this.updateHover();
            if (TouchInput.isTriggered()) {
                const x = TouchInput.x - this._panel.x, y = TouchInput.y - this._panel.y;
                if (this.hit(this.closeRect(), x, y)) return this.close();
                for (let k = 0; k < Upg.T.length; k++) {
                    if (this.hit(this.btnRect(k), x, y)) return this.buy(k);
                    if (this.hit({ x: 36, y: this.rowY(k), w: W - 72, h: 112 }, x, y)) {
                        this._sel = k;
                        SoundManager.playCursor();
                        return this.refresh();
                    }
                }
            }
            if (Input.isRepeated("down")) { this._sel = (this._sel + 1) % Upg.T.length; SoundManager.playCursor(); this.refresh(); }
            if (Input.isRepeated("up")) { this._sel = (this._sel + Upg.T.length - 1) % Upg.T.length; SoundManager.playCursor(); this.refresh(); }
            if (Input.isTriggered("ok")) this.buy(this._sel);
            if (Input.isTriggered("cancel") || TouchInput.isCancelled()) this.close();
        }
        close() {
            SoundManager.playCancel();
            this.popScene();
        }
    }
    window.Scene_AppShop = Scene_AppShop;
})();
