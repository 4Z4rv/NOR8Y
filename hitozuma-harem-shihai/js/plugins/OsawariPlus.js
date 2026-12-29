/*:
 * @target MZ
 * @plugindesc お触りの段階（絶頂ごと）・触り続けた時の変化・やめた時の反応・弱点・焦らし・夫の電話・反応の図鑑
 * @help
 * $bossData[ボスID].osawari に段階のデータを書く（人妻版_企画/08_お触り段階データ.js）。
 * osawari が無いボスは今までどおり（1回の絶頂で終わり）。
 * 呼び出しは CE40（開始・毎フレーム・手を離した時）、CE46（触った時）、CE49（絶頂）、CE47（終了）から。
 */
(() => {
    'use strict';
    const V_BOSS = 51, V_STIM = 52, V_TEXT = 57, V_CLIMAX = 58, V_POINTER = 60, V_END = 79;
    const S_TOUCHING = 42, S_VISUAL = 32;
    const HOLD_TIERS = [120, 300];   // 触り続けたフレーム数でセリフが進む（2秒・5秒）
    const EDGE_TIERS = [120, 300];   // 100 に達したあと触り続けたフレーム数
    const STOP_MIN_HOLD = 60;        // これより短いタッチは「やめた時の反応」を出さない
    const DECAY_WAIT = 120;          // 手を離してからゲージが下がり始めるまで（フレーム）
    const DECAY_FRAMES = 1200;       // 満タンから空までのフレーム数（約20秒）
    const TEXT_HOLD = 180;           // やめた時の反応などを出しておく長さ

    // 空の文字（undefined）が来ても止まらないようにする（どこから来たかはコンソールに残す）
    const guardText = (obj, key) => {
        const org = obj[key];
        if (typeof org !== 'function') return;
        obj[key] = function(text, ...rest) {
            if (text == null) { console.warn('OSW: Nhận được chuỗi ký tự rỗng', key, new Error().stack); text = ''; }
            return org.call(this, text, ...rest);
        };
    };
    if (window.PluginManagerEx) guardText(PluginManagerEx, 'convertEscapeCharacters');
    guardText(Window_Base.prototype, 'convertEscapeCharacters');

    const OSW = window.OSW = {
        st: null,

        boss() {
            return window.$bossData && window.$bossData[$gameVariables.value(V_BOSS)];
        },
        enabled() {
            const b = this.boss();
            return !!(b && b.osawari && this.st);
        },
        stage() {
            return this.enabled() ? this.boss().osawari.stages[this.st.stage] : null;
        },
        base() {
            const s = this.stage();
            return (s && s.video) || String($gameVariables.value(V_BOSS));
        },

        // ---- 開始 ----
        start() {
            const b = this.boss();
            this.st = {
                stage: 0, locked: false,
                pointer: 0, tier: -1, hold: 0,
                edge: 0, edgeTier: -1, weakShown: false,
                textTimer: 0, textLock: 0,
                husband: { state: 'none', timer: 0, touch: 0, total: 0, shown: -1 }
            };
            if (!(b && b.osawari)) this.st = null;
            else this.applyPointers();
            // テスト用の扉（Map015）で選んだ段階から始める（テストプレイの時だけ）
            const d = window.$oswDebugStage | 0;
            window.$oswDebugStage = 0;
            if (this.st && d > 0 && $gameTemp.isPlaytest() && b.osawari.stages[d]) this.st.jumpTo = d;
        },
        // 段階の pointers・allowed・parts（部位の位置）を 03 のデータに当てる（CE40・CE41〜44・HUD が読むのは 03 の値のため）
        // parts＝{部位: {offsetX, offsetY, width, height}}。体勢が変わる段階で弱点の位置を替える
        applyPointers() {
            const b = this.boss(), s = this.stage();
            const GEO = ['offsetX', 'offsetY', 'width', 'height'];
            if (!b._oswBase) {
                b._oswBase = { available: b.availablePointers, allowed: b.parts.map(p => p && p.allowedPointers),
                               geo: b.parts.map(p => p && Object.fromEntries(GEO.map(k => [k, p[k]]))) };
            }
            b.availablePointers = (s && s.pointers) || b._oswBase.available;
            b.parts.forEach((p, i) => {
                if (!p) return;
                p.allowedPointers = (s && s.allowed && s.allowed[i]) || b._oswBase.allowed[i];
                Object.assign(p, b._oswBase.geo[i], (s && s.parts && s.parts[i]) || {});
            });
        },

        // ---- 文字 ----
        seen() {
            if (!$gameSystem._oswSeen) $gameSystem._oswSeen = {};
            return $gameSystem._oswSeen;
        },
        pick(list, key) {
            if (list == null) return '';
            if (!Array.isArray(list)) list = [list];
            if (!list.length) return '';
            const seen = this.seen();
            const id = $gameVariables.value(V_BOSS);
            const fresh = list.map((t, i) => i).filter(i => !seen[`${id}:${key}:${i}`]);
            const pool = fresh.length ? fresh : list.map((t, i) => i);
            const i = pool[Math.floor(Math.random() * pool.length)];
            seen[`${id}:${key}:${i}`] = true;
            return list[i];
        },
        showText(text) {
            $gameVariables.setValue(V_TEXT, text || ' '); // 空文字は V[] で「0」と出るので空白にする
            $gameScreen.erasePicture(65);
            $gameScreen.setDTextPicture('\\V[57]', 0);
            $gameScreen.showPicture(65, '', 1, 768, 900, 100, 100, 255, 0);
        },
        idleText() {
            const s = this.stage();
            if (!s) return (this.boss() && this.boss().idleText) || '';
            return this.pick(s.idleText, `s${this.st.stage}:idle`);
        },

        // ---- 刺激 ----
        addStim(partId) {
            const part = this.boss().parts[partId];
            let gain = part.stimulation;
            const s = this.stage();
            if (s) {
                gain *= s.gaugeMult || 1;
                if (s.weakPart === partId) gain *= s.weakMult || 2.5;
                if (this.st.husband.state === 'ringing') gain *= this.boss().osawari.husband.gaugeMult || 2;
            }
            if (typeof window.$stimAccumulator !== 'number') window.$stimAccumulator = $gameVariables.value(V_STIM);
            window.$stimAccumulator = Math.min(100, window.$stimAccumulator + gain);
            $gameVariables.setValue(V_STIM, Math.floor(window.$stimAccumulator));
            $gameScreen.picture(61) && ($gameScreen.picture(61)._scaleX = window.$stimAccumulator);
        },

        // ---- 触っている間（CE46 から毎フレーム） ----
        onTouch(isNewPress, partId) {
            if (!this.enabled()) return false;
            const st = this.st, s = this.stage();
            const pointer = $gameVariables.value(V_POINTER);
            if (isNewPress || pointer !== st.pointer) {
                st.hold = 0;
                st.tier = -1;
                st.pointer = pointer;
            }
            st.hold++;
            st.textTimer = 0;
            const h = st.husband;
            if (h.state === 'ringing') {
                h.touch++;
                const n = Math.min(this.husbandData().continueLines.length - 1, Math.floor(h.touch / 120));
                if (n !== h.shown) {
                    h.shown = n;
                    this.showText(this.husbandData().continueLines[n]);
                    this.seen()[`${$gameVariables.value(V_BOSS)}:husband:c${n}`] = true;
                }
                return true;
            }
            if (Graphics.frameCount < st.textLock) return true;
            if ($gameVariables.value(V_STIM) >= 100) {
                st.edge++;
                const t = st.edge < EDGE_TIERS[0] ? 0 : st.edge < EDGE_TIERS[1] ? 1 : 2;
                if (t !== st.edgeTier) {
                    st.edgeTier = t;
                    this.showText(this.lineAt(s.edgeText, t, `s${st.stage}:edge`));
                }
                return true;
            }
            if (s.weakPart === partId && !st.weakShown) {
                st.weakShown = true;
                st.textLock = Graphics.frameCount + 120;
                this.showText(this.pick(s.weakText, `s${st.stage}:weak`));
                return true;
            }
            const t = st.hold < HOLD_TIERS[0] ? 0 : st.hold < HOLD_TIERS[1] ? 1 : 2;
            if (t !== st.tier) {
                st.tier = t;
                const lines = (s.reactionsByPointer || {})[pointer] || [];
                this.showText(this.lineAt(lines, t, `s${st.stage}:p${pointer}`));
            }
            return true;
        },
        lineAt(lines, i, key) {
            if (!Array.isArray(lines) || !lines.length) return '';
            i = Math.min(i, lines.length - 1);
            this.seen()[`${$gameVariables.value(V_BOSS)}:${key}:${i}`] = true;
            return lines[i];
        },
        voiceFor(pointer) {
            const s = this.stage();
            const map = (s && s.voiceByPointer) || this.boss().voiceByPointer || {};
            return map[pointer];
        },

        // ---- 手を離した時（CE40 のリロード） ----
        onRelease() {
            if (!this.enabled()) {
                this.showText((this.boss() && this.boss().idleText) || '');
                return;
            }
            const st = this.st;
            const longTouch = st.hold >= STOP_MIN_HOLD && $gameVariables.value(V_STIM) >= 20;
            st.hold = 0;
            st.tier = -1;
            st.edgeTier = -1;
            if (st.husband.state === 'ringing') {
                this.showText(this.husbandData().pleaText);
                return;
            }
            if (longTouch) {
                this.showText(this.pick(this.stage().stopText, `s${st.stage}:stop`));
                st.textTimer = TEXT_HOLD;
            } else {
                this.showText(this.idleText());
            }
        },

        // ---- 毎フレーム（CE40 のループ） ----
        update(interpreter) {
            if (!this.enabled() || this.st.locked) return;
            const st = this.st;
            if (st.jumpTo && interpreter) {      // テスト：選んだ段階へ（その前の段階まで済んだ扱い）
                st.stage = st.jumpTo - 1;
                delete st.jumpTo;
                this.nextStage(interpreter);
                return;
            }
            const touching = $gameSwitches.value(S_TOUCHING);
            this.holdOutside(interpreter, touching);
            this.decayGauge(touching && TouchInput.isPressed());   // 部位の上にカーソルを置いているだけでは触っていない扱い
            if (st.textTimer > 0 && !touching) {
                st.textTimer--;
                if (st.textTimer === 0) this.showText(this.idleText());
            }
            this.updateHusband(touching);
        },
        // 押したまま部位の枠の外へ出ても触り続ける（動画で体が動いて枠から外れるため）。押している間は枠を隠す
        partAt(x, y) {
            const b = this.boss(), cx = Graphics.boxWidth / 2, cy = Graphics.boxHeight / 2;
            const sel = $gameVariables.value(V_POINTER) || 1;
            for (let i = 1; i <= 4; i++) {
                const p = b.parts[i];
                if (!p) continue;
                if (p.allowedPointers && !p.allowedPointers.includes(sel)) continue;
                const w = p.width != null ? p.width : p.radius != null ? p.radius * 2 : 100;
                const h = p.height != null ? p.height : w;
                if (Math.abs(x - (cx + p.offsetX)) <= w / 2 && Math.abs(y - (cy + p.offsetY)) <= h / 2) return i;
            }
            return 0;
        },
        setMarkers(show) {
            const b = this.boss(), sel = $gameVariables.value(V_POINTER) || 1;
            for (let i = 1; i <= 4; i++) {
                const part = b.parts[i], pic = $gameScreen.picture(50 + i);
                if (!part || !pic) continue;
                const allowed = !part.allowedPointers || part.allowedPointers.includes(sel);
                pic._opacity = (show && allowed && $gameSwitches.value(S_VISUAL)) ? 128 : 0;
            }
        },
        holdOutside(interpreter, touching) {
            const holding = touching && TouchInput.isPressed();
            if (holding !== !!this.st.markersHidden) { this.st.markersHidden = holding; this.setMarkers(!holding); }
            if (!holding || !interpreter || interpreter._childInterpreter) return;
            if (this.partAt(TouchInput.x, TouchInput.y)) return;          // 枠の上ならいつもの処理（CE41〜44）が動く
            const part = $gameVariables.value(53);
            const ce = part >= 1 && part <= 4 && $dataCommonEvents[40 + part];
            if (ce) interpreter.setupChild(ce.list, 0);
        },
        // 触っていない間はゲージを下げる（2秒待ってから、満タン→空 約20秒）。満タンから下がったら絶頂ボタン（68）も引っ込める
        decayGauge(touching) {
            const st = this.st;
            if (touching) { st.idle = 0; return; }
            st.idle = (st.idle || 0) + 1;
            if (st.idle <= DECAY_WAIT) return;
            const v = typeof window.$stimAccumulator === 'number' ? window.$stimAccumulator : $gameVariables.value(V_STIM);
            if (v <= 0) return;
            window.$stimAccumulator = Math.max(0, v - 100 / DECAY_FRAMES);
            $gameVariables.setValue(V_STIM, Math.floor(window.$stimAccumulator));
            const pic = $gameScreen.picture(61);
            if (pic) pic._scaleX = window.$stimAccumulator;
            if (window.$stimAccumulator < 100 && $gameScreen.picture(68)) $gameScreen.erasePicture(68);
        },
        husbandData() {
            return this.boss().osawari.husband;
        },
        updateHusband(touching) {
            const hd = this.husbandData();
            if (!hd) return;
            const h = this.st.husband;
            if (h.state === 'none') {
                if (this.st.stage === hd.stage && $gameVariables.value(V_STIM) >= hd.atStim) {
                    h.state = 'ringing';
                    h.timer = hd.frames || 360;
                    h.touch = 0;
                    h.total = 0;
                    h.shown = -1;
                    this.showText(hd.callText);
                    this.seen()[`${$gameVariables.value(V_BOSS)}:husband:call`] = true;
                    AudioManager.playSe({ name: hd.se || 'Phone', volume: 90, pitch: 100, pan: 0 });
                }
                return;
            }
            if (h.state !== 'ringing') return;
            h.timer--;
            h.total++;
            if (h.total % 120 === 0) AudioManager.playSe({ name: hd.se || 'Phone', volume: 90, pitch: 100, pan: 0 });
            if (h.total === 90 && !touching) this.showText(hd.pleaText);
            if (h.timer > 0) return;
            h.state = 'done';
            const continued = h.touch > h.total * 0.4;
            const key = continued ? 'afterContinue' : 'afterStop';
            this.showText(this.pick(hd[key], `husband:${key}`));
            this.st.textTimer = 240;
            this.st.textLock = Graphics.frameCount + 240;
        },

        // ---- 絶頂（CE49） ----
        climaxText() {
            const s = this.stage();
            if (!s) return (this.boss() && this.boss().climaxReaction) || '(Cực khoái)';
            const edged = this.st.edge >= EDGE_TIERS[1];
            return this.lineAt([edged && s.climaxEdge ? s.climaxEdge : s.climaxReaction], 0,
                `s${this.st.stage}:${edged && s.climaxEdge ? 'climaxEdge' : 'climax'}`);
        },
        // 絶頂の音（潮の音）と白い光を、動画の潮のタイミング（段階の squirtAt 秒）に合わせて出す（CE49）
        climaxFx() {
            const s = this.stage();
            const sec = (s && s.squirtAt) || 0;
            const fire = () => {
                $gameScreen.startFlash([255, 255, 255, 170], 30);
                AudioManager.playSe({ name: 'se/climax_common_ejaculation', volume: 50, pitch: 100, pan: 0 });
            };
            if (sec > 0) setTimeout(fire, sec * 1000); else fire();
        },
        climaxWait() {          // 潮を見せ終わるまで次へ進まない（最低 60 フレーム）
            const s = this.stage();
            return Math.max(60, Math.round(((s && s.squirtAt) || 0) * 60) + 60);
        },
        climaxVoice() {
            const s = this.stage();
            return (s && s.climaxVoice) || this.boss().climaxVoice;
        },
        // 絶頂の喘ぎ声（BGS フォルダ）を潮のタイミング（squirtAt 秒）で1回だけ鳴らす（CE49）。
        // 次の段階へ移る時の stopBgs で切れないよう、BGS とは別に window.$oswClimaxBuf に持つ
        playClimaxVoice() {
            const name = this.climaxVoice();
            if (window.$oswClimaxBuf) { window.$oswClimaxBuf.stop(); window.$oswClimaxBuf = null; }
            clearTimeout(this._climaxVoiceTimer);
            if (!name) return;
            const buf = AudioManager.createBuffer('bgs/', name);
            buf.volume = AudioManager._bgsVolume / 100;
            window.$oswClimaxBuf = buf;
            const s = this.stage();
            const sec = (s && s.squirtAt) || 0;
            const go = () => { if (window.$oswClimaxBuf === buf) buf.play(false, 0); };
            if (sec > 0) this._climaxVoiceTimer = setTimeout(go, sec * 1000); else go();
        },
        onClimax() {
            if (!this.enabled()) return;
            this.st.locked = true;
            this.st.visual = $gameSwitches.value(S_VISUAL);
            if (this.st.edge >= EDGE_TIERS[1]) $gameScreen.startShake(6, 9, 50);
        },
        hasNextStage() {
            return this.enabled() && this.st.stage + 1 < this.boss().osawari.stages.length;
        },

        // ---- 次の段階へ（CE49 で絶頂のあと） ----
        nextStage(interpreter) {
            const st = this.st;
            st.stage++;
            st.locked = false;
            st.pointer = 0;
            st.tier = -1;
            st.hold = 0;
            st.edge = 0;
            st.edgeTier = -1;
            st.weakShown = false;
            st.textTimer = 0;
            st.textLock = 0;
            window.$stimAccumulator = 0;
            $gameVariables.setValue(V_STIM, 0);
            $gameSwitches.setValue(S_TOUCHING, false);
            $gameSwitches.setValue(44, false);
            $gameVariables.setValue(54, 0);
            AudioManager.stopBgs();
            st.playing = null;           // 絶頂のあとは出を流さない
            this.applyPointers();
            const av = this.boss().availablePointers;            // 選んでいた道具が次の段階で鍵なら、使える最初の道具へ
            if (!av.includes($gameVariables.value(V_POINTER))) $gameVariables.setValue(V_POINTER, av[0]);
            // 動画の下に敷く絵（48）も段階の絵に（動画の切り替えの一瞬に前の段階が見えないように）
            if (this.stage().video) $gameScreen.showPicture(48, `${this.stage().video}_bg`, 0, 0, 0, 100, 100, 255, 0);
            this.playIdle(interpreter);
            this.restoreUI();
            const s = this.stage();
            this.showText(s.introText ? this.lineAt([s.introText], 0, `s${st.stage}:intro`) : this.idleText());
            st.textTimer = TEXT_HOLD;
        },
        restoreUI() {
            const cx = Graphics.boxWidth / 2, cy = Graphics.boxHeight / 2;
            const data = this.boss();
            for (let i = 1; i <= 4; i++) {
                const part = data.parts[i];
                if (!part) continue;
                const w = part.width != null ? part.width : part.radius != null ? part.radius * 2 : 100;
                const hgt = part.height != null ? part.height : w;
                $gameScreen.showPicture(50 + i, 'ui_part_marker', 0, cx + part.offsetX - w / 2, cy + part.offsetY - hgt / 2, w, hgt, 0, 0);
            }
            $gameScreen.showPicture(60, 'stim_bar_bg', 1, 768, 40, 100, 100, 255, 0);
            $gameScreen.showPicture(61, 'stim_bar_fg', 0, 574, 28, 0, 100, 255, 0);
            $gameSwitches.setValue(S_VISUAL, !!this.st.visual);
            $gameScreen.showPicture(66, this.st.visual ? 'button_visualize_off' : 'button_visualize_on', 1, 200, 40, 100, 100, 255, 0);
            const available = data.availablePointers || [1, 2, 3, 4, 5];
            $gameScreen.showPicture(71, 'pointer_panel_bg', 1, 1272, 64, 100, 100, 255, 0);
            for (let i = 1; i <= 5; i++) {
                $gameScreen.showPicture(71 + i, `pointer_${i}`, 1, 1102 + 82 * (i - 1), 64, 100, 100, available.includes(i) ? 255 : 80, 0);
            }
            const sel = $gameVariables.value(V_POINTER);
            $gameScreen.showPicture(77, 'pointer_select_highlight', 1, 1102 + 82 * (sel - 1), 64, 100, 100, 255, 0);
            // 部位マーカーの見え方（CE56 と同じ）
            for (let i = 1; i <= 4; i++) {
                const part = data.parts[i];
                const pic = $gameScreen.picture(50 + i);
                if (!part || !pic) continue;
                const allowed = !part.allowedPointers || part.allowedPointers.includes(sel || 1);
                pic._opacity = (allowed && this.st.visual) ? 128 : 0;
            }
        },

        // ---- 動画 ----
        playIdle(interpreter) {
            const s = this.stage(), k = this.st && this.st.playing;
            if (this.st) this.st.playing = null;
            if (k && s && s.outs) {          // 手を離した時：出（N-0）から待機へ
                const b = this.base();
                this.playSeamless(interpreter, [`${b}/${k}-0`, `${b}/0`]);
                return;
            }
            PluginManager.callCommand(interpreter, 'MoviePicture', 'PREPARE', {
                fileName: `${this.base()}/0`, loop: 'true', smooth: 'true', volume: '100',
                reload: 'false', autoplay: 'true', finishSwitch: '0'
            });
            $gameScreen.showPicture(50, '', 0, 0, 0, 100, 100, 255, 0);
        },
        playSeamless(interpreter, list) {
            PluginManager.callCommand(interpreter, 'MoviePictureSeamless', 'SEAMLESS_START', {
                videoList: JSON.stringify(list), x: '0', y: '0', origin: '0', scaleX: '100', scaleY: '100',
                volume: '100', finishSwitch: '0', loopLast: 'true'
            });
        },
        playTouch(interpreter, pointer) {
            const b = this.base(), s = this.stage();
            const part = $gameVariables.value(53);               // 触った部位（CE41〜44）
            const k = (s && s.byPart && s.byPart[`${pointer}:${part}`]) ||
                (pointer === 10 ? 'cam' : pointer);               // 10 は絶頂の名前なので、道具10（撮影）は cam
            const list = [`${b}/0-${k}`];
            if (s && s.intro) list.push(`${b}/${k}_intro`);
            list.push(`${b}/${k}`);
            this.playSeamless(interpreter, list);
            if (this.st) this.st.playing = k;
        },
        playClimax(interpreter) {
            if (this.st) this.st.playing = null;
            const b = this.base();
            this.playSeamless(interpreter, [`${b}/0-10`, `${b}/10`]);
        },

        // ---- 反応の図鑑 ----
        collection() {
            const b = this.boss();
            if (!(b && b.osawari)) return null;
            const id = $gameVariables.value(V_BOSS);
            const keys = [];
            b.osawari.stages.forEach((s, n) => {
                const add = (list, key) => {
                    if (list == null) return;
                    (Array.isArray(list) ? list : [list]).forEach((t, i) => keys.push(`${id}:s${n}:${key}:${i}`));
                };
                add(s.idleText, 'idle');
                Object.keys(s.reactionsByPointer || {}).forEach(p => add(s.reactionsByPointer[p], `p${p}`));
                add(s.stopText, 'stop');
                add(s.weakText, 'weak');
                add(s.edgeText, 'edge');
                add(s.climaxReaction, 'climax');
                add(s.climaxEdge, 'climaxEdge');
                add(s.introText, 'intro');
            });
            const hd = b.osawari.husband;
            if (hd) {
                keys.push(`${id}:husband:call`);
                hd.continueLines.forEach((t, i) => keys.push(`${id}:husband:c${i}`));
                ['afterContinue', 'afterStop'].forEach(k =>
                    (Array.isArray(hd[k]) ? hd[k] : [hd[k]]).forEach((t, i) => keys.push(`${id}:husband:${k}:${i}`)));
            }
            const seen = this.seen();
            return [keys.filter(k => seen[k]).length, keys.length];
        },
        endText() {
            const c = this.collection();
            const text = c ? `Click để kết thúc    Bách khoa phản ứng ${c[0]} / ${c[1]}` : 'Click để kết thúc';
            $gameVariables.setValue(V_END, text);
        }
    };
})();
