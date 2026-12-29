/*:
 * @target MZ
 * @plugindesc ウィンドウをネオンピンクの飾り枠にする（会話・名前・選択肢・メニュー）
 * @help
 * 人妻版_企画/UI/窓UI部品/install_window_ui.py が作るファイル。手で直さない。
 * 画像：img/system/hz_frame（会話）／hz_panel（その他の窓）／hz_name（名前）／hz_btn・hz_btn_sel（項目の下地・カーソル）／hz_arrow（次へ）
 * system/Window.png を使う窓だけに効く（専用の皮を使う窓・不透明度0の窓はそのまま）。
 */
(() => {
    'use strict';
    const META = {"frame": {"corner": 68, "edge": [110, 210], "crest": [306, 0, 144, 50], "inset": 30}, "panel": {"corner": 80, "edge": [130, 190], "inset": 26}, "name": {"capx": 68}, "btn": {"capx": 50}, "btn_sel": {"capx": 50}, "arrow": {}, "heart": {}};
    const NAMES = ['frame', 'panel', 'name', 'btn', 'btn_sel', 'arrow', 'heart'];
    const B = {};
    const load = () => { for (const n of NAMES) B[n] = ImageManager.loadSystem('hz_' + n); };

    const _boot = Scene_Boot.prototype.loadSystemImages;
    Scene_Boot.prototype.loadSystemImages = function() { _boot.call(this); load(); };

    const ready = n => B[n] && B[n].isReady() && B[n].width > 0;
    const isSys = w => w._windowskin && /system\/Window\.png/.test(w._windowskin._url || '');

    // 四隅はそのまま縮小、辺は「まっすぐな所」を伸ばす。crest があれば上の真ん中に置く
    function drawFrame(dst, src, m, w, h, d) {
        const c = m.corner, s = d / c, e0 = m.edge[0], e1 = m.edge[1], sw = src.width, sh = src.height;
        dst.blt(src, 0, 0, c, c, 0, 0, d, d);
        dst.blt(src, sw - c, 0, c, c, w - d, 0, d, d);
        dst.blt(src, 0, sh - c, c, c, 0, h - d, d, d);
        dst.blt(src, sw - c, sh - c, c, c, w - d, h - d, d, d);
        if (w > d * 2) {
            dst.blt(src, e0, 0, e1 - e0, c, d, 0, w - d * 2, d);
            dst.blt(src, e0, sh - c, e1 - e0, c, d, h - d, w - d * 2, d);
        }
        if (h > d * 2) {
            const v0 = Math.round(sh / 2 - (e1 - e0) / 4), v1 = Math.round(sh / 2 + (e1 - e0) / 4);
            dst.blt(src, 0, v0, c, v1 - v0, 0, d, d, h - d * 2);
            dst.blt(src, sw - c, v0, c, v1 - v0, w - d, d, d, h - d * 2);
        }
        if (m.crest && w > m.crest[2] * s + d * 2) {
            const [cx, cy, cw, ch] = m.crest;
            dst.blt(src, cx, cy, cw, ch, Math.round((w - cw * s) / 2), 0, Math.round(cw * s), Math.round(ch * s));
        }
    }

    // 横3分割（両端はそのまま・真ん中を伸ばす）。高さは dh に合わせて縮める
    function draw3(dst, src, capx, x, y, w, h) {
        const s = h / src.height, cap = Math.min(Math.round(capx * s), Math.floor(w / 2));
        const sc = Math.round(cap / s);
        dst.blt(src, 0, 0, sc, src.height, x, y, cap, h);
        dst.blt(src, src.width - sc, 0, sc, src.height, x + w - cap, y, cap, h);
        if (w > cap * 2) dst.blt(src, sc, 0, src.width - sc * 2, src.height, x + cap, y, w - cap * 2, h);
    }

    function styleOf(win) {
        if (win instanceof Window_NameBox || win instanceof Window_Message) return null;   // 会話・名前はシンプル（下の「会話の窓」）
        return 'panel';
    }

    const _refreshFrame = Window.prototype._refreshFrame;
    Window.prototype._refreshFrame = function() {
        const st = isSys(this) && styleOf(this);
        if (!st || !ready(st) || this._width <= 0 || this._height <= 0) {
            this._hzOn = false;
            if (this._hzFrame) this._hzFrame.visible = false;
            for (const c of this._frameSprite.children) c.visible = true;
            return _refreshFrame.call(this);
        }
        _refreshFrame.call(this);
        for (const c of this._frameSprite.children) c.visible = false;
        // 枠の子にすると元の処理が「真ん中の部品」として伸ばすので、枠の隣（_container）に置く
        if (!this._hzFrame) {
            this._hzFrame = new Sprite();
            const c = this._container, i = c.children.indexOf(this._frameSprite);
            c.addChildAt(this._hzFrame, i + 1);
        }
        this._hzOn = true;
        // 枠の線は画像の内側にあるので、線が窓の縁に来るように外へ広げて描く
        const m0 = META[st] || {};
        const d0 = st === 'name' ? 0 : Math.round(Math.min(st === 'frame' ? 62 : 52, this._height * 0.42, this._width * 0.3));
        const o = st === 'name' ? 0 : Math.max(0, Math.round((m0.inset || 0) * d0 / m0.corner) - 3);
        const w = this._width + o * 2, h = this._height + o * 2;
        const key = st + w + 'x' + h;
        if (this._hzKey !== key) {
            this._hzKey = key;
            const bmp = new Bitmap(w, h);
            if (st === 'name') {
                draw3(bmp, B.name, META.name.capx, 0, 0, w, h);
            } else {
                drawFrame(bmp, B[st], META[st], w, h, d0);
            }
            this._hzBmp = bmp;
        }
        this._hzFrame.bitmap = this._hzBmp;
        this._hzFrame.move(-o, -o);
        this._hzFrame.setFrame(0, 0, w, h);
        this._hzFrame.visible = this.frameVisible;
    };

    const _updateFrame = Window.prototype._updateFrame;
    Window.prototype._updateFrame = function() {
        _updateFrame.call(this);
        if (this._hzFrame) this._hzFrame.visible = !!this._hzOn && this.frameVisible;
    };

    // 会話・名前の窓：枠と地を消す（会話は下から濃くなる帯を敷く）
    const GRAD_UP = 120;   // 帯を窓の上へ伸ばす量（名前の所まで暗くする）
    const INDENT = 250;    // 本文の左の空き
    function gradBitmap(w, h) {
        const b = new Bitmap(w, h), ctx = b.context, g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(22,6,30,0)');
        g.addColorStop(0.3, 'rgba(26,8,36,0.70)');
        g.addColorStop(1, 'rgba(14,3,20,0.94)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        b._baseTexture.update();
        return b;
    }
    const plain = w => isSys(w) && (w instanceof Window_Message || w instanceof Window_NameBox);
    function hidePlain(w) {
        for (const c of w._frameSprite.children) c.visible = false;
        w._backSprite.visible = false;
        if (!(w instanceof Window_Message)) return;
        // 窓の層の中に置くと、上に重なる名前の窓の所だけ切り抜かれるので、窓の層のすぐ下（場面）に置く
        const sc = SceneManager._scene, wl = sc && sc._windowLayer;
        if (!wl) return;
        if (!w._hzGrad) w._hzGrad = new Sprite();
        if (w._hzGrad.parent !== sc) sc.addChildAt(w._hzGrad, sc.children.indexOf(wl));
        const key = w._width + 'x' + w._height;
        if (w._hzGradKey !== key) { w._hzGradKey = key; w._hzGrad.bitmap = gradBitmap(w._width, w._height + GRAD_UP); }
        w._hzGrad.move(wl.x + w.x, wl.y + w.y - GRAD_UP);
        w._hzGrad.alpha = (w.opacity / 255) * (w.openness / 255);
        w._hzGrad.visible = w.visible && w.openness > 0 && wl.visible;
    }
    for (const C of [Window_Message, Window_NameBox]) {
        const _upd = C.prototype.update;
        C.prototype.update = function() {
            _upd.call(this);
            if (plain(this)) hidePlain(this);
            else if (this._hzGrad) { this._hzGrad.visible = false; this._backSprite.visible = true; }
        };
    }
    const _nlx = Window_Message.prototype.newLineX;
    Window_Message.prototype.newLineX = function(textState) {
        const x = _nlx.call(this, textState);
        return plain(this) && !textState.rtl && !$gameMessage.faceName() ? x + INDENT : x;
    };
    // 長い行は窓の右端で自動で折り返す（2026-11-21「文字が見切れていないか」）
    const KINSOKU = '、。，．・：；？！?!」』）)】〉》…‥ーっゃゅょぁぃぅぇぉッャュョァィゥェォ♡～〜';
    const _pc = Window_Message.prototype.processCharacter;
    Window_Message.prototype.processCharacter = function(textState) {
        const c = textState.text[textState.index];
        if (c && c.charCodeAt(0) >= 0x20 && !textState.rtl && textState.x > textState.startX &&
            textState.x + this.textWidth(textState.buffer + c) > this.innerWidth - 4) {
            if (KINSOKU.includes(c)) {   // 、。」などを行頭にしない＝直前の1字ごと次の行へ
                const p = textState.text[textState.index - 1];
                if (textState.buffer.length > 1) {
                    textState.buffer = textState.buffer.slice(0, -1); textState.index--;
                } else if (!textState.buffer && p && p.charCodeAt(0) >= 0x20 && p !== ']' && !KINSOKU.includes(p)) {
                    const pw = this.textWidth(p);   // 1字ずつ表示＝直前の字はもう描いてある → 消して次の行に描き直す
                    if (textState.x - pw > textState.startX) {
                        this.contents.clearRect(textState.x - pw, textState.y, pw + 2, textState.height);
                        textState.x -= pw; textState.index--;
                    }
                }
            }
            this.flushTextState(textState);
            this.processNewLine(textState);
        }
        _pc.call(this, textState);
    };

    // カーソル＝選択中のボタン
    const _refreshCursor = Window.prototype._refreshCursor;
    Window.prototype._refreshCursor = function() {
        const r = this._cursorRect;
        const use = isSys(this) && ready('btn_sel') && r.height > 0 && r.height <= 72;
        if (!use) {
            if (this._hzCursor) this._hzCursor.visible = false;
            for (const c of this._cursorSprite.children) if (c !== this._hzCursor) c.visible = true;
            return _refreshCursor.call(this);
        }
        _refreshCursor.call(this);
        for (const c of this._cursorSprite.children) c.visible = false;
        if (!this._hzCursor) { this._hzCursor = new Sprite(); this._cursorSprite.addChild(this._hzCursor); }
        const pad = 6, w = r.width + pad * 2, h = r.height + pad * 2;
        const key = w + 'x' + h;
        if (this._hzCurKey !== key) {
            this._hzCurKey = key;
            const bmp = new Bitmap(w, h);
            draw3(bmp, B.btn_sel, META.btn_sel.capx, 0, 0, w, h);
            this._hzCurBmp = bmp;
        }
        this._hzCursor.bitmap = this._hzCurBmp;
        this._hzCursor.setFrame(0, 0, w, h);
        this._hzCursor.move(-pad, -pad);
        this._hzCursor.visible = r.width > 0;
    };

    // 項目の下地＝通常のボタン（背の高い項目は元の四角）
    const _drawBack = Window_Selectable.prototype.drawBackgroundRect;
    Window_Selectable.prototype.drawBackgroundRect = function(rect) {
        if (isSys(this) && ready('btn') && rect.height <= 72) {
            draw3(this.contentsBack, B.btn, META.btn.capx, rect.x, rect.y, rect.width, rect.height);
        } else {
            _drawBack.call(this, rect);
        }
    };

    // 選択肢：ボタンの飾りに文字がかからない幅にし、画面の端から少し離す
    const _cw = Window_ChoiceList.prototype.windowWidth;
    Window_ChoiceList.prototype.windowWidth = function() {
        return Math.min(Math.max(_cw.call(this) + 90, 280), Graphics.boxWidth - 80);
    };
    const _cx = Window_ChoiceList.prototype.windowX;
    Window_ChoiceList.prototype.windowX = function() {
        const x = _cx.call(this);
        return Math.max(40, Math.min(x, Graphics.boxWidth - this.windowWidth() - 40));
    };
    Window_ChoiceList.prototype.itemTextAlign = function() { return 'center'; };
    Window_ChoiceList.prototype.itemPadding = function() { return 40; };   // 左端の飾りに文字がかからないように（MPP_ChoiceEX は左寄せ）
    // 名前：文字の下に細いピンクの線と小さなハート。本文の頭にそろえ、帯の上の方に置く
    const _nw = Window_NameBox.prototype.windowWidth;
    Window_NameBox.prototype.windowWidth = function() { const w = _nw.call(this); return w ? Math.max(w + 60, 200) : 0; };
    const _nh = Window_NameBox.prototype.windowHeight;
    Window_NameBox.prototype.windowHeight = function() { return _nh.call(this) + 12; };
    const _nr = Window_NameBox.prototype.refresh;
    Window_NameBox.prototype.refresh = function() {
        if (!plain(this)) return _nr.call(this);
        const rect = this.baseTextRect(), cb = this.contents;
        cb.clear();
        const tw = this.textSizeEx(this._name).width;
        this.drawTextEx(this._name, rect.x + 20, rect.y, rect.width);
        if (!this._name) return;
        const y = this.lineHeight() + 4, w = Math.min(cb.width, tw + 80), ctx = cb.context;
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,120,200,0)'); g.addColorStop(0.2, 'rgba(255,150,215,0.95)');
        g.addColorStop(0.8, 'rgba(255,150,215,0.95)'); g.addColorStop(1, 'rgba(255,120,200,0)');
        ctx.fillStyle = g; ctx.fillRect(0, y, w, 2);
        cb._baseTexture.update();
        if (ready('heart')) cb.blt(B.heart, 0, 0, B.heart.width, B.heart.height, w / 2 - 10, y - 8, 20, 18);
    };
    const _np = Window_NameBox.prototype.updatePlacement;
    Window_NameBox.prototype.updatePlacement = function() {
        _np.call(this);
        const mw = this._messageWindow;
        if (!plain(this) || !mw || $gameMessage.isRTL() || $gameMessage.faceName()) return;
        this.x = mw.x + INDENT - 20;
        // 会話の窓に重ねない（重なった所は会話の文字が切り抜かれる）
        if (this.y < mw.y) this.y = mw.y - this.height;
    };

    // メニュー系の画面：画面の端に接する窓を内側へ寄せる（飾り枠が切れないように）
    const EDGE = 22;
    const MENU_SCENES = () => [Scene_Menu, Scene_Status, Scene_Options, Scene_File, Scene_GameEnd, Scene_Item, Scene_Skill, Scene_Equip]
        .filter(Boolean);
    const _wbInit = Window_Base.prototype.initialize;
    Window_Base.prototype.initialize = function(rect) {
        const sc = SceneManager._scene;
        if (rect && sc && MENU_SCENES().some(S => sc.constructor === S)) {
            rect = rect.clone ? rect.clone() : new Rectangle(rect.x, rect.y, rect.width, rect.height);
            const W = Graphics.boxWidth, H = Graphics.boxHeight;
            if (rect.x <= 0) { rect.x += EDGE; rect.width -= EDGE; }
            if (rect.x + rect.width >= W) rect.width -= EDGE;
        }
        _wbInit.call(this, rect);
    };
    Scene_Menu.prototype.mainCommandWidth = function() { return 320; };
    const _mah = Scene_MenuBase.prototype.mainAreaHeight;
    Scene_MenuBase.prototype.mainAreaHeight = function() {
        const h = _mah.call(this);
        return MENU_SCENES().some(S => this.constructor === S) ? h - EDGE : h;   // 下の端も空ける
    };

    // タイトルのコマンドは幅を広げる（ボタンの飾りに文字がかからないように）
    const _tcr = Scene_Title.prototype.commandWindowRect;
    Scene_Title.prototype.commandWindowRect = function() {
        const r = _tcr.call(this);
        const ww = 380;
        r.x = (Graphics.boxWidth - ww) / 2; r.width = ww;
        return r;
    };

    // 「次へ」＝ハートの矢印（上下にゆれる）
    const _updatePause = Window.prototype._updatePauseSign;
    Window.prototype._updatePauseSign = function() {
        if (!(isSys(this) && ready('arrow'))) return _updatePause.call(this);
        const sp = this._pauseSignSprite;
        if (sp.bitmap !== B.arrow) { sp.bitmap = B.arrow; sp.setFrame(0, 0, B.arrow.width, B.arrow.height); sp.scale.x = sp.scale.y = 36 / B.arrow.height; }
        sp.y = this._height - 6 + Math.round(Math.sin(this._animationCount / 10) * 4);
        if (!this.pause) sp.alpha = 0; else if (sp.alpha < 1) sp.alpha = Math.min(sp.alpha + 0.1, 1);
        sp.visible = this.isOpen();
    };
})();
