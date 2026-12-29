/*:
 * @target MZ
 * @plugindesc 射精の動画に入る時（HzShasei.arm）、ピストンの BGS（bgs/piston/…）のラインを止める。イク声が鳴ったら喘ぎ声（bgs/pincree/…）のラインも止める
 * @author クリッカー（人妻）
 * @help HitozumaShaseiSync.js より下に置く。2026-11-19 ユーザー依頼「射精動画の時はピストンは鳴らさなくていい」
 * イク声が鳴り始めたら、喘ぎ声の BGS（bgs/pincree/…）のラインも止める（イク声と喘ぎ声が二重になるため・2026-11-19 ユーザー指摘）。
 */
(() => {
    function stopLines(re) {
        const bufs = AudioManager._allBgsBuffer || [];
        const prevIdx = AudioManager._bgsLineIndex, prevAll = AudioManager._stopAllBgs;
        bufs.forEach((b, k) => {
            if (!b || b === window.$hzIkuBuf || !re.test(decodeURIComponent(b._url || ""))) return;
            AudioManager._bgsLineIndex = k;
            AudioManager._stopAllBgs = false;   // そのラインだけ止める（ParallelBgs）
            AudioManager.stopBgs();
        });
        AudioManager._bgsLineIndex = prevIdx;
        AudioManager._stopAllBgs = prevAll;
    }
    const stopPiston = () => stopLines(/\/piston\//);
    window.HzStopPiston = stopPiston;
    // イク声（HitozumaShaseiSync の $hzIkuBuf）が新しく鳴り始めたら、喘ぎ声のループを止める。
    // イク声が鳴り終わったら、その場面で次に使う弱い喘ぎ（吐息）の BGS を同じラインで流す（2026-11-19 ユーザー「射精のあとは低位の喘ぎ声 BGS で」）
    function deepest(it) {
        while (it && it._childInterpreter && it._childInterpreter.isRunning()) it = it._childInterpreter;
        return it;
    }
    function nextSoftMoan() {   // 実行中のイベントの先で最初に流す bgs/pincree/…（そのタイプの吐息＝SOFT の時だけ使う）
        const roots = [$gameMap && $gameMap._interpreter];
        if ($gameMap) for (const e of $gameMap._commonEvents || []) roots.push(e._interpreter);
        for (const r of roots) {
            const it = deepest(r);
            if (!it || !it._list || !it.isRunning()) continue;
            for (let i = it._index; i < it._list.length; i++) {
                const c = it._list[i];
                if (c.code === 245 && /\/pincree\//.test(c.parameters[0].name)) return c.parameters[0];
            }
        }
        return null;
    }
    function runningLists() {   // 動いているイベント（子のコモンイベントも）の中身
        const out = [], roots = [$gameMap && $gameMap._interpreter];
        if ($gameMap) for (const ev of $gameMap._commonEvents || []) roots.push(ev._interpreter);
        for (let it of roots) while (it && it.isRunning && it.isRunning()) { if (it._list) out.push(it._list); it = it._childInterpreter; }
        return out;
    }
    // BGS の全停止（H シーンの終わり＝コモンイベント「スチル終了」）が来たら、待っている吐息は取りやめる
    const _stopAll = AudioManager.stopAllBgs;
    if (_stopAll) AudioManager.stopAllBgs = function() { if (after) after.bgs = null; softLine = -1; return _stopAll.apply(this, arguments); };
    const SOFT = { otona: 17, gyaru: 11, kawaii: 18, cool: 18, yankee: 18, dauna: 14, mesugaki: 13 };   // 声タイプごとの「吐息」（素材 Pincree の名前で確認・2026-11-19）
    let lastIku = null, after = null;   // after = { iku, line, bgs }
    let softLine = -1;                  // こちらで流した吐息のライン
    const MOAN = /\/(pincree|gehinfera)\//;
    // イク声が鳴っている間にイベントが喘ぎ声を流そうとしたら、イク声が終わるまで待たせる（それを吐息の代わりに流す）。
    // イベントが別のラインで喘ぎ声を流したら、こちらで流した吐息は止める（二重にしない）
    const _playBgs = AudioManager.playBgs;
    AudioManager.playBgs = function(bgs) {
        try {
            if (bgs && bgs.name && MOAN.test(bgs.name)) {
                if (after && after.iku === window.$hzIkuBuf) {
                    after.bgs = bgs; after.line = this._bgsLineIndex; after.ev = true;
                    return;
                }
                if (softLine >= 0 && softLine != this._bgsLineIndex) {
                    const prev = this._bgsLineIndex, prevAll = this._stopAllBgs;
                    this._bgsLineIndex = softLine; this._stopAllBgs = false;
                    _stopBgsOne.call(this);
                    this._bgsLineIndex = prev; this._stopAllBgs = prevAll;
                }
                softLine = -1;
            }
        } catch (e) { console.warn("MoanStop", e); }
        return _playBgs.apply(this, arguments);
    };
    const _stopBgsOne = AudioManager.stopBgs;
    const _upd = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() {
        _upd.call(this);
        try {
            const iku = window.$hzIkuBuf || null;
            if (iku !== lastIku) {
                lastIku = iku;
                after = null;
                if (iku) {
                    const bufs = AudioManager._allBgsBuffer || [];
                    const line = bufs.findIndex(b => b && b !== iku && /\/pincree\//.test(decodeURIComponent(b._url || "")));
                    const url = line >= 0 ? bufs[line]._url : "";
                    stopLines(MOAN);   // 喘ぎ声と下品フェラ（声入り）の両方（2026-11-21 ユーザー「大ボスも射精でかぶる」）
                    let bgs = nextSoftMoan();
                    if (!(bgs && bgs.name === `bgs/pincree/${bgs.name.split("/")[2]}/${SOFT[bgs.name.split("/")[2]]}`)) {   // 先に無い（ボス等）→止めた喘ぎ声と同じ声タイプの吐息
                        const m = decodeURIComponent(url || "").match(/\/pincree\/([a-z]+)\//);
                        bgs = m && SOFT[m[1]] ? { name: `bgs/pincree/${m[1]}/${SOFT[m[1]]}`, volume: 100, pitch: 100, pan: 0 } : null;
                    }
                    after = { iku, line: line > 0 ? line : 1, bgs, t: 0, lists: runningLists() };
                }
            }
            if (after && after.iku === iku) {
                after.t++;
                const done = iku.isError && iku.isError() || (iku.isReady() && !iku.isPlaying() && after.t > 10);
                if (done) {
                    const a = after; after = null;
                    if (!a.bgs) return;
                    const bufs = AudioManager._allBgsBuffer || [];
                    const still = runningLists().some(l => a.lists.includes(l));   // 射精した H シーンがまだ続いている時だけ（終わった後の別のイベントでは流さない・2026-11-20 ユーザー「Hシーン後も喘ぎ声が残る」）
                    if (still && (a.ev || !bufs[a.line]) && $gameMap && $gameMap.isEventRunning()) {   // その間にイベントが別の BGS を流していたら何もしない
                        const prev = AudioManager._bgsLineIndex;
                        AudioManager._bgsLineIndex = a.line;
                        AudioManager.playBgs(a.bgs);
                        AudioManager._bgsLineIndex = prev;
                        softLine = a.line;
                    }
                }
            }
        } catch (e) { console.warn("MoanStop", e); }
    };
    if (window.HzShasei && HzShasei.arm) {
        const _arm = HzShasei.arm.bind(HzShasei);
        HzShasei.arm = function() {
            try { stopPiston(); } catch (e) { console.warn("PistonStop", e); }
            return _arm.apply(null, arguments);
        };
    }
})();
