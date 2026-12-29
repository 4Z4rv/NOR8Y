/*:
 * @target MZ
 * @plugindesc 射精動画が終わったら、最後のコマの代わりに元の絵（stills・モザイク済み）を出す（人妻版_企画/モザイク_射精絵/install_shasei_still.py が作る・手で直さない）
 * @author クリッカー（人妻）
 * @help 絵がある動画だけ差し替える（無ければ今までどおり最後のコマで止まる）。位置と大きさは FitStill.js が合わせる。
 */
(() => {
    const M = {"erika_boss/3-0-5": "stills/erika_boss/3-0-5", "erika_boss/3-1-11": "stills/erika_boss/3-1-11", "erika_boss/3-2-11": "stills/erika_boss/3-2-11", "erika_boss/3-3-11": "stills/erika_boss/3-3-11", "masaki_boss/2-0-5": "stills/masaki_boss/2-0-5", "masaki_boss/2-1-11": "stills/masaki_boss/2-1-11", "masaki_boss/2-2-9": "stills/masaki_boss/2-2-9", "masaki_boss/2-3-10": "stills/masaki_boss/2-3-10", "mob/airi_5": "stills/airi/5", "mob/akane_5": "stills/akane/5", "mob/akari_5": "stills/akari/5", "mob/an_5": "stills/an/5", "mob/aoi_5": "stills/aoi/5", "mob/asami_5": "stills/asami/5", "mob/aya_5": "stills/aya/5", "mob/ayaka_5": "stills/ayaka/5", "mob/ayano_5": "stills/ayano/5", "mob/azusa_5": "stills/azusa/5", "mob/chihiro_5": "stills/chihiro/5", "mob/chiyo_5": "stills/chiyo/5", "mob/ema_5": "stills/ema/5", "mob/emily_5": "stills/emily/5", "mob/fumino_5": "stills/fumino/5", "mob/fuyumi_5": "stills/fuyumi/5", "mob/hana_5": "stills/hana/5", "mob/hikari_5": "stills/hikari/5", "mob/hikaru_5": "stills/hikaru/5", "mob/hinata_5": "stills/hinata/5", "mob/hitomi_5": "stills/hitomi/5", "mob/ichigo_5": "stills/ichigo/5", "mob/jun_5": "stills/jun/5", "mob/kagura_5": "stills/kagura/5", "mob/kana_5": "stills/kana/5", "mob/kanade_5": "stills/kanade/5", "mob/kanna_5": "stills/kanna/5", "mob/karen_5": "stills/karen/5", "mob/karin_5": "stills/karin/5", "mob/katsuyo_5": "stills/katsuyo/5", "mob/komugi_5": "stills/komugi/5", "mob/kumi_5": "stills/kumi/5", "mob/linfang_5": "stills/linfang/5", "mob/mako_5": "stills/mako/5", "mob/makoto_5": "stills/makoto/5", "mob/mao_5": "stills/mao/5", "mob/mari_5": "stills/mari/5", "mob/maria_5": "stills/maria/5", "mob/maya_5": "stills/maya/5", "mob/miho_5": "stills/miho/5", "mob/miku_5": "stills/miku/5", "mob/mina_5": "stills/mina/5", "mob/mine_5": "stills/mine/5", "mob/minori_5": "stills/minori/5", "mob/mio_5": "stills/mio/5", "mob/mitsue_5": "stills/mitsue/5", "mob/miyabi_5": "stills/miyabi/5", "mob/nagi_5": "stills/nagi/5", "mob/nagisa_5": "stills/nagisa/5", "mob/nanami_5": "stills/nanami/5", "mob/nao_5": "stills/nao/5", "mob/naomi_5": "stills/naomi/5", "mob/natsumi_5": "stills/natsumi/5", "mob/noa_5": "stills/noa/5", "mob/noe_5": "stills/noe/5", "mob/ran_5": "stills/ran/5", "mob/rei_5": "stills/rei/5", "mob/reina_5": "stills/reina/5", "mob/reo_5": "stills/reo/5", "mob/reon_5": "stills/reon/5", "mob/rin_5": "stills/rin/5", "mob/rinko_5": "stills/rinko/5", "mob/riri_5": "stills/riri/5", "mob/risa_5": "stills/risa/5", "mob/ritsuko_5": "stills/ritsuko/5", "mob/ruka_5": "stills/ruka/5", "mob/ryo_5": "stills/ryo/5", "mob/ryoko_5": "stills/ryoko/5", "mob/sachiko_5": "stills/sachiko/5", "mob/saki_5": "stills/saki/5", "mob/sakura_5": "stills/sakura/5", "mob/sara_5": "stills/sara/5", "mob/satoko_5": "stills/satoko/5", "mob/saya_5": "stills/saya/5", "mob/sayuri_5": "stills/sayuri/5", "mob/sena_5": "stills/sena/5", "mob/shiho_5": "stills/shiho/5", "mob/shiori_5": "stills/shiori/5", "mob/shizu_5": "stills/shizu/5", "mob/shizuku_5": "stills/shizuku/5", "mob/sou_5": "stills/sou/5", "mob/sumi_5": "stills/sumi/5", "mob/tina_5": "stills/tina/5", "mob/tome_5": "stills/tome/5", "mob/tsubaki_5": "stills/tsubaki/5", "mob/tsubasa_5": "stills/tsubasa/5", "mob/tsumugi_5": "stills/tsumugi/5", "mob/umi_5": "stills/umi/5", "mob/urara_5": "stills/urara/5", "mob/yoko_5": "stills/yoko/5", "mob/yu_5": "stills/yu/5", "mob/yui_5": "stills/yui/5", "mob/yuka_5": "stills/yuka/5", "mob/yuki_5": "stills/yuki/5", "mob/yuriko_5": "stills/yuriko/5", "mob/yuzu_5": "stills/yuzu/5", "reiko_boss/1-0-5": "stills/reiko_boss/1-0-5", "reiko_boss/1-1-9": "stills/reiko_boss/1-1-9", "reiko_boss/1-2-12": "stills/reiko_boss/1-2-12", "reiko_boss/1-3-11": "stills/reiko_boss/1-3-11", "saeko_boss/4-0-5": "stills/saeko_boss/4-0-5", "saeko_boss/4-1-10": "stills/saeko_boss/4-1-10", "saeko_boss/4-2-11": "stills/saeko_boss/4-2-11", "saeko_boss/4-3-11": "stills/saeko_boss/4-3-11"};
    window.HzShaseiStill = M;
    const _upd = Sprite_Picture.prototype.updateVideoFinish;
    Sprite_Picture.prototype.updateVideoFinish = function() {
        const pic = this.picture();
        const still = pic && pic.isVideo && pic.isVideo() && M[pic.name()];
        if (still) {
            if (!this._hzPre) { this._hzPre = ImageManager.loadPicture(still); }  // 先に読んでおく
            if (this.bitmap && this.bitmap.isEnded && this.bitmap.isEnded() && this._hzPre.isReady()) {
                this._hzPre = null;
                this._hzSwap = still;  // 差し替えはこのフレームの動画処理が終わってから（途中で替えると音量設定でエラー）
                return;
            }
        } else {
            this._hzPre = null;
        }
        _upd.apply(this, arguments);
    };
    const _spUpdate = Sprite_Picture.prototype.update;
    Sprite_Picture.prototype.update = function() {
        _spUpdate.apply(this, arguments);
        const still = this._hzSwap, pic = this.picture();
        if (!still) return;
        this._hzSwap = null;
        if (pic && pic.isVideo && pic.isVideo()) {
            if (this.bitmap && this.bitmap.pause) this.bitmap.pause();
            $gameScreen.showPicture(this._pictureId, still, pic.origin(), pic.x(), pic.y(),
                pic.scaleX(), pic.scaleY(), pic.opacity(), pic.blendMode());
        }
    };
})();
