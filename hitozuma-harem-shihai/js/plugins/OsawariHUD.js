/*:
 * @target MZ
 * @plugindesc お触り画面のUI（和モダン：漆黒・金箔・朱）。部品の絵と置き場所を差し替える
 * @base OsawariPlus
 * @orderAfter OsawariPlus
 * @orderAfter DTextPicture
 * @help
 * コモンイベント（CE40・46・48・49・50）と OsawariPlus.js が出すピクチャを、
 * img/pictures/osw/ の絵と下の置き場所に差し替える。CE には手を入れていない＝このプラグインを外せば元の見た目に戻る。
 * 絵と置き場所は 人妻版_企画/UI/お触りUI部品/build_hud.py が作る（L の行もそこが書き換える）。
 *
 * 動かしたピクチャ: 82 行為の記録（CE57。右下 → 左の列）
 * 足したピクチャ: 55 名札 / 56 段階（段階のあるボスだけ） / 57 夫の着信 / 58 反応図鑑の札 / 59 その文字
 * セリフ（65）は前と同じ下中央・文字だけ。長い時だけ折り返す。カーソルは img/system/osw_cursor_N.png
 *                85〜89 道具6〜10（電マ・指・筆羽根・洗濯ばさみ・撮影＝今はどのボスも鍵）
 * UI の絵があるボス（BOSSES）だけ差し替える。ほかのボスは今までどおり。
 */
(() => {
    'use strict';
    const BOSSES = [1000, 2000, 3000, 4000];
    const V_BOSS = 51, V_POINTER = 60, V_TEXT = 57, S_VISUAL = 32;
    const EXTRA_TOOLS = [85, 86, 87, 88, 89];   // 道具6〜10
    const HIDDEN_TOOLS = [7];
    const SLOT_ORDER = [1, 2, 3, 4, 5, 6, 8, 9, 10, 7];

    // <layout>
    const L = {"nameplate": [10, 6], "stages": [150, 174], "gauge": [14, 250], "gaugeFg": [64, 280], "visual": [115, 356], "text": [768, 900], "textOrigin": 1, "textSize": 0, "wrap": 40, "palette": [1262, 150], "slots": [[1351, 240], [1452, 240], [1351, 337], [1452, 337], [1351, 435], [1452, 435], [1351, 532], [1452, 532], [1351, 629], [1452, 629]], "log": [20, 392], "logSize": 17, "phone": [1400, 78], "climax": [1395, 845], "counter": [1395, 984]};
    // </layout>

    const H = window.OSW_HUD = {
        active: false,
        bossId() { return $gameVariables.value(V_BOSS); },
        usable() { return BOSSES.includes(this.bossId()); },
        available() {
            const d = window.$bossData && window.$bossData[this.bossId()];
            return (d && d.availablePointers) || [1, 2, 3, 4, 5];
        },
        // 道具7（指）は使わないので出さない。8〜10 を一つずつ前に詰める（2026-11-12）
        slot(i) { const n = SLOT_ORDER.indexOf(i); return L.slots[n < 0 ? 9 : n]; },
        stageNo() { return (window.OSW && OSW.st) ? OSW.st.stage : 0; },

        // CE・プラグインが出すピクチャを差し替える。戻り値 null＝そのまま
        remap(id, name, origin, x, y, sx, sy, op) {
            if (id === 60 && name === 'stim_bar_bg') return ['osw/gauge_bg', 0, L.gauge[0], L.gauge[1], 100, 100, 255];
            if (id === 61 && name === 'stim_bar_fg') return ['osw/gauge_fg', 0, L.gaugeFg[0], L.gaugeFg[1], sx, 100, 255];
            if (id === 66 && /^button_visualize_/.test(name)) {
                // 元の絵は「押すと何になるか」。こちらは今の状態を出す
                const now = name === 'button_visualize_off' ? 'on' : 'off';
                return [`osw/visual_${now}`, 1, L.visual[0], L.visual[1], 100, 100, 255];
            }
            if (id === 65 && !name) return ['', L.textOrigin, L.text[0], L.text[1], 100, 100, 255];
            if (id === 82 && !name) return ['', 0, L.log[0], L.log[1], 100, 100, 255];   // 行為の記録（CE57）
            if (id === 68 && name === 'button_climax') return ['osw/climax', 1, L.climax[0], L.climax[1], 100, 100, 255];
            if (id === 71 && name === 'pointer_panel_bg') return ['osw/palette', 0, L.palette[0], L.palette[1], 100, 100, 255];
            const m = /^pointer_(\d+)$/.exec(name || '');
            if (m && id >= 72 && id <= 76) {
                const i = Number(m[1]), s = this.slot(i);
                return [this.toolName(i), 1, s[0], s[1], 100, 100, 255];
            }
            if (id === 77 && name === 'pointer_select_highlight') {
                const s = this.slot($gameVariables.value(V_POINTER) || 1);
                return ['osw/tool_sel', 1, s[0], s[1], 100, 100, 255];
            }
            return null;
        },
        toolName(i) {
            return this.available().includes(i) ? `osw/tool_${i}` : `osw/tool_${i}_off`;
        },

        // 差し替えたあとに一緒に出すもの
        after(id) {
            if (id === 60) this.showFrame();
            if (id === 71) {
                EXTRA_TOOLS.forEach((pid, n) => {
                    if (HIDDEN_TOOLS.includes(6 + n)) return;
                    const s = this.slot(6 + n);
                    show(pid, this.toolName(6 + n), 1, s[0], s[1], 100, 100, 255);
                });
            }
            if (id === 65) this.refreshCounter();
        },
        showFrame() {
            const b = this.bossId();
            show(55, `osw/nameplate_${b}`, 0, L.nameplate[0], L.nameplate[1], 100, 100, 255);
            // 段階の玉・反応図鑑は段階のあるボスだけ（08 のお触り段階データ）
            if (!(window.OSW && OSW.enabled())) return;
            show(56, `osw/stages_${b}_${this.stageNo()}`, 0, L.stages[0], L.stages[1], 100, 100, 255);
            show(58, 'osw/counter', 1, L.counter[0], L.counter[1], 100, 100, 255);
            this.refreshCounter();
        },
        refreshCounter() {
            const c = window.OSW && OSW.collection && OSW.collection();
            if (!c) return;
            const key = `${c[0]}/${c[1]}`;
            if (key === this._counter && $gameScreen.picture(59)) return;
            this._counter = key;
            $gameScreen.setDTextPicture(`\\C[6]Bách khoa phản ứng\\C[0] ${c[0]} / ${c[1]}`, 19);
            show(59, '', 1, L.counter[0], L.counter[1], 100, 100, 255);
        },
        // 毎フレーム：鍵の道具も見えるように（CE40 は使えない道具を薄くする）・夫の着信
        tick() {
            for (let i = 72; i <= 76; i++) {
                const p = $gameScreen.picture(i);
                if (p && p._opacity !== 255) p._opacity = 255;
            }
            this.updatePhone();
            this.updateCursor();
            this.clickExtraTools();
        },
        // 道具6〜10は CE の押し場所が無いので、ここで押されたかを見る（CE50 と CE56 と同じことをする）
        clickExtraTools() {
            if (!TouchInput.isTriggered()) return;
            const av = this.available();
            for (let i = 6; i <= 10; i++) {
                const s = this.slot(i);
                if (HIDDEN_TOOLS.includes(i)) continue;
                if (!av.includes(i) || Math.hypot(TouchInput.x - s[0], TouchInput.y - s[1]) > 45) continue;
                $gameVariables.setValue(V_POINTER, i);
                $gameScreen.movePicture(77, 1, s[0], s[1], 100, 100, 255, 0, 10);
                const d = window.$bossData[this.bossId()];
                for (let n = 1; n <= 4; n++) {
                    const part = d.parts[n], pic = $gameScreen.picture(50 + n);
                    if (!part || !pic) continue;
                    const ok = !part.allowedPointers || part.allowedPointers.includes(i);
                    pic._opacity = (ok && $gameSwitches.value(S_VISUAL)) ? 128 : 0;
                }
                return;
            }
        },
        // マウスカーソルを道具の絵に合わせる（CE50 は古い pointer_N.png を付ける）
        updateCursor() {
            const sel = $gameVariables.value(V_POINTER) || 1;
            const file = `osw_cursor_${sel}.png`;
            if (!document.body.style.cursor.includes(file)) {
                document.body.style.cursor = `url('img/system/${file}') 32 32, auto`;
            }
        },
        // 夫の電話が鳴っている間だけ着信カードを出す（ゆっくり点滅）
        updatePhone() {
            const ringing = window.OSW && OSW.st && OSW.st.husband && OSW.st.husband.state === 'ringing';
            const pic = $gameScreen.picture(57);
            if (ringing) {
                if (!pic) show(57, 'osw/phone', 1, L.phone[0], L.phone[1], 100, 100, 255);
                const p = $gameScreen.picture(57);
                if (p) p._opacity = 170 + Math.round(85 * Math.sin(Graphics.frameCount / 6));
            } else if (pic) {
                $gameScreen.erasePicture(57);
            }
        },
        // セリフを折り返す（L.wrap 字を超える時だけ）（句読点の後ろで切る。「……っ、」の途中では切らない）
        wrap(text) {
            const W = L.wrap;
            const out = [];
            for (const para of String(text).split('\n')) {
                let rest = para;
                while ([...rest].length > W) {
                    const ch = [...rest];
                    let cut = W;
                    for (let k = W; k >= W - 12; k--) {
                        if ('、。…！？」）'.includes(ch[k - 1]) && !'、。…！？」）っ'.includes(ch[k] || '')) { cut = k; break; }
                    }
                    // 「……」の途中や行頭の句読点で切らない
                    while (cut < ch.length && '、。…っ！？」）'.includes(ch[cut]) && cut < W + 2) cut++;
                    out.push(ch.slice(0, cut).join(''));
                    rest = ch.slice(cut).join('');
                }
                out.push(rest);
            }
            return out.join('\n');
        }
    };

    const _show = Game_Screen.prototype.showPicture;
    function show(id, name, origin, x, y, sx, sy, op) {
        _show.call($gameScreen, id, name, origin, x, y, sx, sy, op, 0);
    }

    Game_Screen.prototype.showPicture = function(id, name, origin, x, y, sx, sy, op, blend) {
        if (id === 60 && name === 'stim_bar_bg') H.active = H.usable();
        if (H.active) {
            const r = H.remap(id, name, origin, x, y, sx, sy, op);
            if (r) [name, origin, x, y, sx, sy, op] = r;
        }
        _show.call(this, id, name, origin, x, y, sx, sy, op, blend);
        if (H.active) H.after(id);
    };

    // 選択枠の移動（CE50 は元の横一列の座標で動かす）
    const _move = Game_Screen.prototype.movePicture;
    Game_Screen.prototype.movePicture = function(id, origin, x, y, sx, sy, op, blend, dur, easing) {
        if (H.active && id === 77) {
            const s = H.slot($gameVariables.value(V_POINTER) || 1);
            [origin, x, y] = [1, s[0], s[1]];
        }
        _move.call(this, id, origin, x, y, sx, sy, op, blend, dur, easing);
    };

    // 消す時：道具の枠と一緒に道具6〜10も、お触りの終わり（名札55を消す）で全部
    const _erase = Game_Screen.prototype.erasePicture;
    Game_Screen.prototype.erasePicture = function(id) {
        _erase.call(this, id);
        if (!H.active) return;
        if (id === 71) EXTRA_TOOLS.forEach(p => _erase.call(this, p));
        if (id === 55) {   // 名札を消すのはお触りの終わり（CE40 が 50〜77 を消す）だけ。動画の 50 は切り替えでも消える
            [56, 57, 58, 59, ...EXTRA_TOOLS].forEach(p => _erase.call(this, p));
            H.active = false;
            H._counter = null;
            resetCursor();
        }
    };
    // お触りが終わったらマウスカーソルを元に戻す（大ボスのシナリオで手のまま残っていた・2026-11-19）
    function resetCursor() {
        if (document.body.style.cursor) document.body.style.cursor = '';
        const cv = document.querySelector('canvas');
        if (cv && /url\(/.test(cv.style.cursor)) cv.style.cursor = '';
    }
    const _mapUpd = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _mapUpd.apply(this, arguments);
        if (!H.active && !$gameScreen.picture(60) && /url\(/.test(document.body.style.cursor)) resetCursor();   // 念のため：お触り以外で道具の絵のカーソルが残っていたら戻す
    };

    // セリフの文字：大きさと折り返し
    const _setD = Game_Screen.prototype.setDTextPicture;
    Game_Screen.prototype.setDTextPicture = function(value, size) {
        if (H.active && value === '\\V[57]' && !(size > 0)) size = L.textSize;
        if (H.active && /^\\V\[69\]/.test(value) && !(size > 0)) size = L.logSize;
        _setD.call(this, value, size);
    };
    const _setV = Game_Variables.prototype.setValue;
    Game_Variables.prototype.setValue = function(id, value) {
        if (id === V_TEXT && H.active && typeof value === 'string') value = H.wrap(value);
        _setV.call(this, id, value);
    };

    // 段階が上がった時に段階表示を替える・毎フレーム夫の着信を見る
    const _osw = () => window.OSW;
    const hook = () => {
        const O = _osw();
        if (!O || O._hudHooked) return;
        O._hudHooked = true;
        const _update = O.update;
        O.update = function() {
            _update.apply(this, arguments);
            if (H.active) H.tick();
        };
    };
    const _boot = Scene_Boot.prototype.start;
    Scene_Boot.prototype.start = function() {
        _boot.apply(this, arguments);
        hook();
    };
})();
