/*:
 * @target MZ
 * @plugindesc 次に出す動画（MoviePicture の PREPARE）を先に読み込んでおき、切り替えで前の動画が止まって見えるのを防ぐ
 * @author クリッカー（人妻）
 * @orderAfter MoviePicture
 * @help
 * 実行中のイベント（子のコモンイベントも）の先を見て、次の「ピクチャ動画準備」の動画を裏で読み込む（再生はしない）。
 * その動画が表示される時は、読み込み済みのものを渡す。2026-11-19。
 */
(() => {
    const LOOK = 600;          // 何行先まで見るか
    let cache = null;          // { name, smooth, bmp }
    let tick = 0;
    const _load = ImageManager.loadVideo;

    function deepest(it) {
        while (it && it._childInterpreter && it._childInterpreter.isRunning()) it = it._childInterpreter;
        return it;
    }
    function nextVideo() {
        const roots = [$gameMap && $gameMap._interpreter];
        if ($gameMap) for (const e of $gameMap._commonEvents || []) roots.push(e._interpreter);
        for (const r of roots) {
            const it = deepest(r);
            if (!it || !it._list || !it.isRunning()) continue;
            const L = it._list;
            for (let i = it._index, n = 0; i < L.length && n < LOOK; i++, n++) {
                const c = L[i];
                if (c.code === 357 && c.parameters[0] === "MoviePicture" && c.parameters[1] === "PREPARE") {
                    const a = c.parameters[3] || {};
                    if (a.fileName) return { name: a.fileName, smooth: a.smooth !== "false" };
                }
            }
        }
        return null;
    }
    function drop() {
        if (cache) { try { cache.bmp.destroy(); } catch (e) {} cache = null; }
    }
    function preload() {
        const nv = nextVideo();
        if (!nv) return;
        if (cache && cache.name === nv.name) return;
        // 今まさに表示中の動画は読み込まない
        for (const p of $gameScreen._pictures || []) if (p && p.isVideo && p.isVideo() && p.name() === nv.name) return;
        drop();
        const bmp = _load.call(ImageManager, nv.name, nv.smooth);   // MoviePicture の Bitmap_Video（外からは見えないので元の読み込みで作る）
        const v = bmp._video;
        const c = { name: nv.name, smooth: nv.smooth, bmp };
        if (v) {
            v.autoplay = false; v.muted = true; v.preload = "auto"; v.pause();
            // 読み込み中に勝手に再生が始まっても、渡すまでは頭で止めておく
            c.hold = () => { if (cache === c) { v.pause(); if (v.currentTime > 0) v.currentTime = 0; } };
            v.addEventListener("play", c.hold);
            v.addEventListener("timeupdate", c.hold);
        }
        cache = c;
    }

    window.HzVideoPreload = { get cache() { return cache; }, nextVideo: () => nextVideo(), preload: () => preload(), get tick() { return tick; } };

    ImageManager.loadVideo = function(filename, smooth) {
        if (cache && filename && cache.name === filename && cache.bmp._video) {
            const c = cache, bmp = c.bmp;
            cache = null;
            const v = bmp._video;
            if (c.hold) { v.removeEventListener("play", c.hold); v.removeEventListener("timeupdate", c.hold); }
            bmp._ended = false;
            v.muted = false;
            v.autoplay = true;
            try { if (v.currentTime > 0) v.currentTime = 0; } catch (e) {}
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
            return bmp;
        }
        return _load.apply(this, arguments);
    };

    const _upd = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _upd.apply(this, arguments);
        if (++tick % 6 === 0) { try { preload(); } catch (e) { console.warn("VideoPreload", e); } }
    };
    const _term = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() { drop(); _term.apply(this, arguments); };
})();
