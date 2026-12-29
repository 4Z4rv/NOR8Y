/*:
 * @target MZ
 * @plugindesc お触りのセリフに声を付ける（OsawariPlus の後ろに置く）。声の間は喘ぎ声の BGS を小さくする
 * @help
 * 人妻版_企画/音声/elevenlabs/install_osawari_voice.py が作るファイル。手で直さない（作り直すと消える）。
 * 声のファイル：audio/se/osawari/osw_<ボスID>_<段階>_<種類>.ogg
 * 種類：idle_N／intro_N／p<道具>_N（触り始め・2秒・5秒＝1〜3）／weak／stop_N／edge_N／climax／climaxedge
 * 夫からの電話：osw_<ボスID>_h_hplea／hcont_N／hafterc／hafters
 */
(() => {
    'use strict';
    const HAVE = new Set(["osw_1000_0_climax", "osw_1000_0_climaxedge", "osw_1000_0_edge_1", "osw_1000_0_edge_2", "osw_1000_0_edge_3", "osw_1000_0_idle_1", "osw_1000_0_idle_2", "osw_1000_0_p10_1", "osw_1000_0_p10_2", "osw_1000_0_p10_3", "osw_1000_0_p1_1", "osw_1000_0_p1_2", "osw_1000_0_p1_3", "osw_1000_0_p2_1", "osw_1000_0_p2_2", "osw_1000_0_p2_3", "osw_1000_0_p3_1", "osw_1000_0_p3_2", "osw_1000_0_p3_3", "osw_1000_0_p4_1", "osw_1000_0_p4_2", "osw_1000_0_p4_3", "osw_1000_0_p5_1", "osw_1000_0_p5_2", "osw_1000_0_p5_3", "osw_1000_0_p6_1", "osw_1000_0_p6_2", "osw_1000_0_p6_3", "osw_1000_0_p8_1", "osw_1000_0_p8_2", "osw_1000_0_p8_3", "osw_1000_0_p9_1", "osw_1000_0_p9_2", "osw_1000_0_p9_3", "osw_1000_0_stop_1", "osw_1000_0_stop_2", "osw_1000_0_weak", "osw_1000_1_climax", "osw_1000_1_climaxedge", "osw_1000_1_edge_1", "osw_1000_1_edge_2", "osw_1000_1_edge_3", "osw_1000_1_idle_1", "osw_1000_1_idle_2", "osw_1000_1_intro_1", "osw_1000_1_p10_1", "osw_1000_1_p10_2", "osw_1000_1_p10_3", "osw_1000_1_p1_1", "osw_1000_1_p1_2", "osw_1000_1_p1_3", "osw_1000_1_p2_1", "osw_1000_1_p2_2", "osw_1000_1_p2_3", "osw_1000_1_p3_1", "osw_1000_1_p3_2", "osw_1000_1_p3_3", "osw_1000_1_p4_1", "osw_1000_1_p4_2", "osw_1000_1_p4_3", "osw_1000_1_p5_1", "osw_1000_1_p5_2", "osw_1000_1_p5_3", "osw_1000_1_p6_1", "osw_1000_1_p6_2", "osw_1000_1_p6_3", "osw_1000_1_p8_1", "osw_1000_1_p8_2", "osw_1000_1_p8_3", "osw_1000_1_p9_1", "osw_1000_1_p9_2", "osw_1000_1_p9_3", "osw_1000_1_stop_1", "osw_1000_1_stop_2", "osw_1000_1_weak", "osw_1000_2_climax", "osw_1000_2_climaxedge", "osw_1000_2_edge_1", "osw_1000_2_edge_2", "osw_1000_2_edge_3", "osw_1000_2_idle_1", "osw_1000_2_idle_2", "osw_1000_2_intro_1", "osw_1000_2_p10_1", "osw_1000_2_p10_2", "osw_1000_2_p10_3", "osw_1000_2_p1_1", "osw_1000_2_p1_2", "osw_1000_2_p1_3", "osw_1000_2_p2_1", "osw_1000_2_p2_2", "osw_1000_2_p2_3", "osw_1000_2_p3_1", "osw_1000_2_p3_2", "osw_1000_2_p3_3", "osw_1000_2_p4_1", "osw_1000_2_p4_2", "osw_1000_2_p4_3", "osw_1000_2_p5_1", "osw_1000_2_p5_2", "osw_1000_2_p5_3", "osw_1000_2_p6_1", "osw_1000_2_p6_2", "osw_1000_2_p6_3", "osw_1000_2_p8_1", "osw_1000_2_p8_2", "osw_1000_2_p8_3", "osw_1000_2_p9_1", "osw_1000_2_p9_2", "osw_1000_2_p9_3", "osw_1000_2_stop_1", "osw_1000_2_stop_2", "osw_1000_2_weak", "osw_1000_h_hafterc", "osw_1000_h_hafters", "osw_1000_h_hcont_1", "osw_1000_h_hcont_2", "osw_1000_h_hcont_3", "osw_1000_h_hplea", "osw_2000_0_climax", "osw_2000_0_climaxedge", "osw_2000_0_edge_1", "osw_2000_0_edge_2", "osw_2000_0_edge_3", "osw_2000_0_idle_1", "osw_2000_0_idle_2", "osw_2000_0_p10_1", "osw_2000_0_p10_2", "osw_2000_0_p10_3", "osw_2000_0_p1_1", "osw_2000_0_p1_2", "osw_2000_0_p1_3", "osw_2000_0_p2_1", "osw_2000_0_p2_2", "osw_2000_0_p2_3", "osw_2000_0_p3_1", "osw_2000_0_p3_2", "osw_2000_0_p3_3", "osw_2000_0_p4_1", "osw_2000_0_p4_2", "osw_2000_0_p4_3", "osw_2000_0_p5_1", "osw_2000_0_p5_2", "osw_2000_0_p5_3", "osw_2000_0_p6_1", "osw_2000_0_p6_2", "osw_2000_0_p6_3", "osw_2000_0_p8_1", "osw_2000_0_p8_2", "osw_2000_0_p8_3", "osw_2000_0_p9_1", "osw_2000_0_p9_2", "osw_2000_0_p9_3", "osw_2000_0_stop_1", "osw_2000_0_stop_2", "osw_2000_0_weak", "osw_2000_1_climax", "osw_2000_1_climaxedge", "osw_2000_1_edge_1", "osw_2000_1_edge_2", "osw_2000_1_edge_3", "osw_2000_1_idle_1", "osw_2000_1_idle_2", "osw_2000_1_intro_1", "osw_2000_1_p10_1", "osw_2000_1_p10_2", "osw_2000_1_p10_3", "osw_2000_1_p1_1", "osw_2000_1_p1_2", "osw_2000_1_p1_3", "osw_2000_1_p2_1", "osw_2000_1_p2_2", "osw_2000_1_p2_3", "osw_2000_1_p3_1", "osw_2000_1_p3_2", "osw_2000_1_p3_3", "osw_2000_1_p4_1", "osw_2000_1_p4_2", "osw_2000_1_p4_3", "osw_2000_1_p5_1", "osw_2000_1_p5_2", "osw_2000_1_p5_3", "osw_2000_1_p6_1", "osw_2000_1_p6_2", "osw_2000_1_p6_3", "osw_2000_1_p8_1", "osw_2000_1_p8_2", "osw_2000_1_p8_3", "osw_2000_1_p9_1", "osw_2000_1_p9_2", "osw_2000_1_p9_3", "osw_2000_1_stop_1", "osw_2000_1_stop_2", "osw_2000_1_weak", "osw_2000_2_climax", "osw_2000_2_climaxedge", "osw_2000_2_edge_1", "osw_2000_2_edge_2", "osw_2000_2_edge_3", "osw_2000_2_idle_1", "osw_2000_2_idle_2", "osw_2000_2_intro_1", "osw_2000_2_p10_1", "osw_2000_2_p10_2", "osw_2000_2_p10_3", "osw_2000_2_p1_1", "osw_2000_2_p1_2", "osw_2000_2_p1_3", "osw_2000_2_p2_1", "osw_2000_2_p2_2", "osw_2000_2_p2_3", "osw_2000_2_p3_1", "osw_2000_2_p3_2", "osw_2000_2_p3_3", "osw_2000_2_p4_1", "osw_2000_2_p4_2", "osw_2000_2_p4_3", "osw_2000_2_p5_1", "osw_2000_2_p5_2", "osw_2000_2_p5_3", "osw_2000_2_p6_1", "osw_2000_2_p6_2", "osw_2000_2_p6_3", "osw_2000_2_p8_1", "osw_2000_2_p8_2", "osw_2000_2_p8_3", "osw_2000_2_p9_1", "osw_2000_2_p9_2", "osw_2000_2_p9_3", "osw_2000_2_stop_1", "osw_2000_2_stop_2", "osw_2000_2_weak", "osw_2000_h_hafterc", "osw_2000_h_hafters", "osw_2000_h_hcont_1", "osw_2000_h_hcont_2", "osw_2000_h_hcont_3", "osw_2000_h_hplea", "osw_3000_0_climax", "osw_3000_0_climaxedge", "osw_3000_0_edge_1", "osw_3000_0_edge_2", "osw_3000_0_edge_3", "osw_3000_0_idle_1", "osw_3000_0_idle_2", "osw_3000_0_p10_1", "osw_3000_0_p10_2", "osw_3000_0_p10_3", "osw_3000_0_p1_1", "osw_3000_0_p1_2", "osw_3000_0_p1_3", "osw_3000_0_p2_1", "osw_3000_0_p2_2", "osw_3000_0_p2_3", "osw_3000_0_p3_1", "osw_3000_0_p3_2", "osw_3000_0_p3_3", "osw_3000_0_p4_1", "osw_3000_0_p4_2", "osw_3000_0_p4_3", "osw_3000_0_p5_1", "osw_3000_0_p5_2", "osw_3000_0_p5_3", "osw_3000_0_p6_1", "osw_3000_0_p6_2", "osw_3000_0_p6_3", "osw_3000_0_p8_1", "osw_3000_0_p8_2", "osw_3000_0_p8_3", "osw_3000_0_p9_1", "osw_3000_0_p9_2", "osw_3000_0_p9_3", "osw_3000_0_stop_1", "osw_3000_0_stop_2", "osw_3000_0_weak", "osw_3000_1_climax", "osw_3000_1_climaxedge", "osw_3000_1_edge_1", "osw_3000_1_edge_2", "osw_3000_1_edge_3", "osw_3000_1_idle_1", "osw_3000_1_idle_2", "osw_3000_1_intro_1", "osw_3000_1_p10_1", "osw_3000_1_p10_2", "osw_3000_1_p10_3", "osw_3000_1_p1_1", "osw_3000_1_p1_2", "osw_3000_1_p1_3", "osw_3000_1_p2_1", "osw_3000_1_p2_2", "osw_3000_1_p2_3", "osw_3000_1_p3_1", "osw_3000_1_p3_2", "osw_3000_1_p3_3", "osw_3000_1_p4_1", "osw_3000_1_p4_2", "osw_3000_1_p4_3", "osw_3000_1_p5_1", "osw_3000_1_p5_2", "osw_3000_1_p5_3", "osw_3000_1_p6_1", "osw_3000_1_p6_2", "osw_3000_1_p6_3", "osw_3000_1_p8_1", "osw_3000_1_p8_2", "osw_3000_1_p8_3", "osw_3000_1_p9_1", "osw_3000_1_p9_2", "osw_3000_1_p9_3", "osw_3000_1_stop_1", "osw_3000_1_stop_2", "osw_3000_1_weak", "osw_3000_2_climax", "osw_3000_2_climaxedge", "osw_3000_2_edge_1", "osw_3000_2_edge_2", "osw_3000_2_edge_3", "osw_3000_2_idle_1", "osw_3000_2_idle_2", "osw_3000_2_intro_1", "osw_3000_2_p10_1", "osw_3000_2_p10_2", "osw_3000_2_p10_3", "osw_3000_2_p1_1", "osw_3000_2_p1_2", "osw_3000_2_p1_3", "osw_3000_2_p2_1", "osw_3000_2_p2_2", "osw_3000_2_p2_3", "osw_3000_2_p3_1", "osw_3000_2_p3_2", "osw_3000_2_p3_3", "osw_3000_2_p4_1", "osw_3000_2_p4_2", "osw_3000_2_p4_3", "osw_3000_2_p5_1", "osw_3000_2_p5_2", "osw_3000_2_p5_3", "osw_3000_2_p6_1", "osw_3000_2_p6_2", "osw_3000_2_p6_3", "osw_3000_2_p8_1", "osw_3000_2_p8_2", "osw_3000_2_p8_3", "osw_3000_2_p9_1", "osw_3000_2_p9_2", "osw_3000_2_p9_3", "osw_3000_2_stop_1", "osw_3000_2_stop_2", "osw_3000_2_weak", "osw_3000_h_hafterc", "osw_3000_h_hafters", "osw_3000_h_hcont_1", "osw_3000_h_hcont_2", "osw_3000_h_hcont_3", "osw_3000_h_hplea", "osw_4000_0_climax", "osw_4000_0_climaxedge", "osw_4000_0_edge_1", "osw_4000_0_edge_2", "osw_4000_0_edge_3", "osw_4000_0_idle_1", "osw_4000_0_idle_2", "osw_4000_0_p10_1", "osw_4000_0_p10_2", "osw_4000_0_p10_3", "osw_4000_0_p1_1", "osw_4000_0_p1_2", "osw_4000_0_p1_3", "osw_4000_0_p2_1", "osw_4000_0_p2_2", "osw_4000_0_p2_3", "osw_4000_0_p3_1", "osw_4000_0_p3_2", "osw_4000_0_p3_3", "osw_4000_0_p4_1", "osw_4000_0_p4_2", "osw_4000_0_p4_3", "osw_4000_0_p5_1", "osw_4000_0_p5_2", "osw_4000_0_p5_3", "osw_4000_0_p6_1", "osw_4000_0_p6_2", "osw_4000_0_p6_3", "osw_4000_0_p8_1", "osw_4000_0_p8_2", "osw_4000_0_p8_3", "osw_4000_0_p9_1", "osw_4000_0_p9_2", "osw_4000_0_p9_3", "osw_4000_0_stop_1", "osw_4000_0_stop_2", "osw_4000_0_weak", "osw_4000_1_climax", "osw_4000_1_climaxedge", "osw_4000_1_edge_1", "osw_4000_1_edge_2", "osw_4000_1_edge_3", "osw_4000_1_idle_1", "osw_4000_1_idle_2", "osw_4000_1_intro_1", "osw_4000_1_p10_1", "osw_4000_1_p10_2", "osw_4000_1_p10_3", "osw_4000_1_p1_1", "osw_4000_1_p1_2", "osw_4000_1_p1_3", "osw_4000_1_p2_1", "osw_4000_1_p2_2", "osw_4000_1_p2_3", "osw_4000_1_p3_1", "osw_4000_1_p3_2", "osw_4000_1_p3_3", "osw_4000_1_p4_1", "osw_4000_1_p4_2", "osw_4000_1_p4_3", "osw_4000_1_p5_1", "osw_4000_1_p5_2", "osw_4000_1_p5_3", "osw_4000_1_p6_1", "osw_4000_1_p6_2", "osw_4000_1_p6_3", "osw_4000_1_p8_1", "osw_4000_1_p8_2", "osw_4000_1_p8_3", "osw_4000_1_p9_1", "osw_4000_1_p9_2", "osw_4000_1_p9_3", "osw_4000_1_stop_1", "osw_4000_1_stop_2", "osw_4000_1_weak", "osw_4000_2_climax", "osw_4000_2_climaxedge", "osw_4000_2_edge_1", "osw_4000_2_edge_2", "osw_4000_2_edge_3", "osw_4000_2_idle_1", "osw_4000_2_idle_2", "osw_4000_2_intro_1", "osw_4000_2_p10_1", "osw_4000_2_p10_2", "osw_4000_2_p10_3", "osw_4000_2_p1_1", "osw_4000_2_p1_2", "osw_4000_2_p1_3", "osw_4000_2_p2_1", "osw_4000_2_p2_2", "osw_4000_2_p2_3", "osw_4000_2_p3_1", "osw_4000_2_p3_2", "osw_4000_2_p3_3", "osw_4000_2_p4_1", "osw_4000_2_p4_2", "osw_4000_2_p4_3", "osw_4000_2_p5_1", "osw_4000_2_p5_2", "osw_4000_2_p5_3", "osw_4000_2_p6_1", "osw_4000_2_p6_2", "osw_4000_2_p6_3", "osw_4000_2_p8_1", "osw_4000_2_p8_2", "osw_4000_2_p8_3", "osw_4000_2_p9_1", "osw_4000_2_p9_2", "osw_4000_2_p9_3", "osw_4000_2_stop_1", "osw_4000_2_stop_2", "osw_4000_2_weak", "osw_4000_h_hafterc", "osw_4000_h_hafters", "osw_4000_h_hcont_1", "osw_4000_h_hcont_2", "osw_4000_h_hcont_3", "osw_4000_h_hplea"]);
    const VOLUME = 90;
    const DUCK = 0.35;                 // 声の間の喘ぎ声の大きさ（元の何倍か）
    let voice = null;
    const ducked = new Map();

    function keyOf(text) {
        const O = window.OSW;
        if (!O || !O.enabled() || !text) return null;
        const s = O.stage(), si = O.st.stage, b = $gameVariables.value(51);
        const find = (list, name) => {
            if (list == null) return null;
            if (!Array.isArray(list)) return list === text ? name : null;
            const i = list.indexOf(text);
            return i >= 0 ? `${name}_${i + 1}` : null;
        };
        const hd = O.husbandData && O.husbandData();   // 夫からの電話（2026-11-21）＝段階に関係なく osw_<ボス>_h_<種類>
        if (hd) {
            const h = find(hd.pleaText, 'hplea') || find(hd.continueLines, 'hcont') ||
                find(hd.afterContinue, 'hafterc') || find(hd.afterStop, 'hafters');
            if (h) return `osw_${b}_h_${h}`;
        }
        let k = find(s.idleText, 'idle') || find(s.stopText, 'stop') || find(s.edgeText, 'edge') ||
            (s.weakText === text ? 'weak' : null) ||
            (Array.isArray(s.introText) ? find(s.introText, 'intro') : (s.introText === text ? 'intro_1' : null)) ||
            (s.climaxReaction === text ? 'climax' : null) || (s.climaxEdge === text ? 'climaxedge' : null);
        if (!k) {
            const rp = s.reactionsByPointer || {};
            const cur = String($gameVariables.value(60));
            const order = [cur].concat(Object.keys(rp).filter(p => p !== cur));
            for (const p of order) { k = find(rp[p], `p${p}`); if (k) break; }
        }
        return k ? `osw_${b}_${si}_${k}` : null;
    }

    let pending = null;               // 声が鳴っている間に来た次のセリフ（最後の 1 つだけ。声が終わったら出す）2026-11-19
    function speaking() { return voice && !(voice.isError && voice.isError()) && (voice.isPlaying() || !voice.isReady()); }
    function urgent(text) { const k = keyOf(text) || ''; return /_climax(edge)?$/.test(k); }   // 絶頂だけは割り込む

    function stopVoice() {
        if (voice) { voice.stop(); voice = null; }
        pending = null;
    }

    function play(text) {
        const name = keyOf(text);
        if (!name || !HAVE.has(name)) return;
        stopVoice();
        const buf = AudioManager.createBuffer('se/osawari/', name);
        AudioManager.updateBufferParameters(buf, AudioManager._seVolume, { volume: VOLUME, pitch: 100, pan: 0 });
        buf.play(false, 0);
        voice = buf;
    }

    function allBgs() {
        const m = AudioManager._allBgsBuffer;
        const list = m ? Object.values(m).filter(Boolean) : (AudioManager._bgsBuffer ? [AudioManager._bgsBuffer] : []);
        if (window.$oswClimaxBuf) list.push(window.$oswClimaxBuf);   // 絶頂の喘ぎ声（CE49・潮のタイミングで鳴る）も下げる
        return list;
    }

    function updateDuck() {
        if (voice && !speaking()) voice = null;
        if (!voice && pending !== null && window.OSW && window.OSW._oswShow) {
            const t = pending; pending = null;
            window.OSW._oswShow(t);
        }
        if (voice) {
            for (const b of allBgs()) {
                if (!ducked.has(b)) { ducked.set(b, b.volume); b.volume = b.volume * DUCK; }
            }
        } else if (ducked.size) {
            for (const [b, v] of ducked) b.volume = v;
            ducked.clear();
        }
    }

    const wrap = () => {
        const O = window.OSW;
        if (!O || O._voiceWrapped) return;
        O._voiceWrapped = true;
        const show = O.showText, climax = O.climaxText;
        O._oswShow = function(text) {
            show.call(O, text);
            try { play(text); } catch (e) { console.warn('OsawariVoice', e); }
        };
        O.showText = function(text) {
            if (speaking() && !urgent(text)) { pending = text; return; }   // 前の声を最後まで聞かせる
            pending = null;
            O._oswShow(text);
        };
        O.climaxText = function() {
            const t = climax.call(this);
            try { play(t); } catch (e) { console.warn('OsawariVoice', e); }
            return t;
        };
        const end = O.endText;
        O.endText = function() { stopVoice(); return end.apply(this, arguments); };
    };
    wrap();

    const _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _update.call(this);
        wrap();
        updateDuck();
    };
})();
