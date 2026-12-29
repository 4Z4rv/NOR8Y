/*:
 * @target MZ
 * @plugindesc 射精音とイク声を、動画の射精の瞬間に合わせて鳴らす（人妻版_企画/射精音タイミング/install_shasei_sync.py が作る・手で直さない）
 * @help イベントのスクリプト HzShasei.arm("動画名", "声") で使う。秒の表は下の T。
 */
(() => {
    'use strict';
    const T = {"erika_boss/3-0-5": 0.25, "erika_boss/3-1-11": 0.5, "erika_boss/3-2-11": 0.0, "erika_boss/3-3-11": 0.25, "masaki_boss/2-0-5": 0.45, "masaki_boss/2-1-11": 0.75, "masaki_boss/2-2-9": 1.25, "masaki_boss/2-3-10": 0.25, "mob/airi_5": 0.75, "mob/akane_5": 0.25, "mob/akari_5": 0.5, "mob/an_5": 1.25, "mob/aoi_5": 0.5, "mob/asami_5": 0.5, "mob/aya_5": 0.25, "mob/ayaka_5": 0.4, "mob/ayano_5": 1.0, "mob/azusa_5": 1.5, "mob/chihiro_5": 0.5, "mob/chiyo_5": 1.0, "mob/ema_5": 0.4, "mob/emily_5": 0.5, "mob/fumino_5": 1.75, "mob/fuyumi_5": 1.0, "mob/hana_5": 1.25, "mob/hikari_5": 2.25, "mob/hikaru_5": 1.25, "mob/hinata_5": 1.0, "mob/hitomi_5": 0.25, "mob/ichigo_5": 0.25, "mob/jun_5": 0.75, "mob/kagura_5": 0.5, "mob/kana_5": 0.3, "mob/kanade_5": 0.5, "mob/kanna_5": 0.9, "mob/karen_5": 0.25, "mob/karin_5": 0.5, "mob/katsuyo_5": 0.25, "mob/komugi_5": 1.75, "mob/kumi_5": 0.25, "mob/linfang_5": 1.25, "mob/mako_5": 0.25, "mob/makoto_5": 1.0, "mob/mao_5": 0.25, "mob/mari_5": 0.5, "mob/maria_5": 0.5, "mob/maya_5": 1.5, "mob/miho_5": 1.25, "mob/miku_5": 0.25, "mob/mina_5": 1.0, "mob/mine_5": 2.0, "mob/minori_5": 1.0, "mob/mio_5": 1.2, "mob/mitsue_5": 1.6, "mob/miyabi_5": 0.5, "mob/nagi_5": 1.25, "mob/nagisa_5": 1.25, "mob/nanami_5": 1.0, "mob/nao_5": 2.25, "mob/naomi_5": 2.5, "mob/natsumi_5": 0.5, "mob/noa_5": 0.5, "mob/noe_5": 1.25, "mob/ran_5": 1.5, "mob/rei_5": 0.25, "mob/reina_5": 0.25, "mob/reo_5": 0.5, "mob/reon_5": 1.25, "mob/rin_5": 1.75, "mob/rinko_5": 1.0, "mob/riri_5": 0.25, "mob/risa_5": 1.0, "mob/ritsuko_5": 0.5, "mob/ruka_5": 0.5, "mob/ryo_5": 0.25, "mob/ryoko_5": 1.2, "mob/sachiko_5": 0.5, "mob/saki_5": 0.25, "mob/sakura_5": 0.5, "mob/sara_5": 1.2, "mob/satoko_5": 0.75, "mob/saya_5": 1.75, "mob/sayuri_5": 0.4, "mob/sena_5": 0.25, "mob/shiho_5": 1.75, "mob/shiori_5": 0.75, "mob/shizu_5": 1.25, "mob/shizuku_5": 1.2, "mob/sou_5": 1.25, "mob/sumi_5": 1.0, "mob/tina_5": 0.5, "mob/tome_5": 1.25, "mob/tsubaki_5": 1.2, "mob/tsubasa_5": 0.5, "mob/tsumugi_5": 1.25, "mob/umi_5": 0.5, "mob/urara_5": 1.2, "mob/yoko_5": 1.25, "mob/yu_5": 0.5, "mob/yui_5": 2.5, "mob/yuka_5": 1.5, "mob/yuki_5": 2.5, "mob/yuriko_5": 1.75, "mob/yuzu_5": 1.25, "reiko_boss/1-0-5": 0.25, "reiko_boss/1-1-9": 0.25, "reiko_boss/1-2-12": 1.75, "reiko_boss/1-3-11": 0.0, "saeko_boss/4-0-5": 0.25, "saeko_boss/4-1-10": 0.0, "saeko_boss/4-2-11": 0.25, "saeko_boss/4-3-11": 0.5};
    const SE = { name: 'se/shasei01', volume: 100, pitch: 100, pan: 0 };
    let pend = null;
    function voice(p) {   // イク声：射精の動画が映った時（射精音より先）
        if (p.voiced) return;
        p.voiced = true;
        if (p.voice) {
            if (window.$hzIkuBuf) window.$hzIkuBuf.stop();
            const buf = AudioManager.createBuffer('bgs/', p.voice);
            buf.volume = AudioManager._bgsVolume / 100;
            buf.play(false, 0);
            window.$hzIkuBuf = buf;
        }
    }
    function fire(p) {
        voice(p);
        AudioManager.playSe(SE);
    }
    function findVideo(name) {
        const sc = SceneManager._scene, ss = sc && sc._spriteset;
        if (!ss || !ss._pictureContainer) return null;
        for (const s of ss._pictureContainer.children) {
            if (s._pictureName === name && s.bitmap && s.bitmap._video) return s.bitmap._video;
        }
        return null;
    }
    window.HzShasei = {
        arm(video, voice) {
            if (pend) fire(pend);   // 前のが鳴らずに残っていたら、ここで鳴らしておく
            const t = T[video];
            pend = { video, voice, t, frames: 0, last: null };
            const cur = findVideo(video);
            pend.together = !!(cur && cur.currentTime > 0);   // 今流れている動画の中で射精する場面＝イク声は射精音と一緒に
            if (t == null) { fire(pend); pend = null; }
        },
        update() {
            if (!pend) return;
            pend.frames++;
            const v = findVideo(pend.video);
            if (!v) { if (pend.frames > 240) { fire(pend); pend = null; } return; }
            if (v.currentTime > 0 && !pend.together) voice(pend);   // 射精の動画が映った
            const ct = v.currentTime, t = pend.t, last = pend.last;
            let go = false;
            if (v.ended || (!v.loop && ct >= t && last === null)) go = true;          // もう過ぎた一回きりの動画
            else if (last !== null) {
                if (last < t && ct >= t) go = true;                                    // 普通に通過
                else if (ct < last && (last < t || ct >= t)) go = true;                // ループで頭に戻った
            } else if (ct >= t && ct - t < 0.12) go = true;                            // ちょうどその辺り
            pend.last = ct;
            if (go) { fire(pend); pend = null; }
        },
    };
    const _upd = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() { _upd.call(this); HzShasei.update(); };
})();
