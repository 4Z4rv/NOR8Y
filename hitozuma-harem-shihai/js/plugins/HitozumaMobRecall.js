/*:
 * @target MZ
 * @plugindesc 回想部屋のモブ回想の一覧（人妻版_企画/回想部屋/install_mob_recall.py が作る・手で直さない）
 * @help イベントのスクリプト HzMobRecall.open() で開く。一度 H を見た子だけ選べる。
 */
(() => {
    'use strict';
    const ROWS = [["sachiko", 201, "Sachiko"], ["rei", 202, "Rei"], ["naomi", 203, "Naomi"], ["kumi", 204, "Kumi"], ["linfang", 205, "Rin"], ["mio", 206, "Mio"], ["makoto", 207, "Makoto"], ["yuka", 208, "Yuka"], ["asami", 209, "Mami"], ["hinata", 210, "Hinata"], ["yuriko", 211, "Yuriko"], ["ayaka", 212, "Ayaka"], ["sayuri", 213, "Sayuri"], ["saya", 214, "Saya"], ["miho", 215, "Miho"], ["fumino", 216, "Fumino"], ["natsumi", 217, "Natsumi"], ["chihiro", 218, "Chihiro"], ["yuzu", 219, "Yuzu"], ["rin", 220, "Rin"], ["miyabi", 221, "Miyabi"], ["karin", 222, "Karin"], ["reo", 223, "Rei"], ["mari", 224, "Matsuri"], ["maria", 225, "Maria"], ["kagura", 226, "Kagura"], ["an", 227, "An"], ["akari", 228, "Akari"], ["riri", 229, "Lili"], ["komugi", 230, "Komugi"], ["ruka", 231, "Luka"], ["shizuku", 232, "Shizuku"], ["tina", 233, "Tina"], ["yui", 234, "Yui"], ["ayano", 235, "Ayano"], ["satoko", 236, "Sachiko"], ["mitsue", 237, "Mitsue"], ["umi", 238, "Umi"], ["shiho", 239, "Shiho"], ["ichigo", 240, "Ichigo"], ["tsubaki", 241, "Tsubaki"], ["minori", 242, "Mino"], ["sena", 243, "Sena"], ["saki", 244, "Saki"], ["risa", 245, "Lisa"], ["jun", 246, "Jun"], ["hikaru", 247, "Hikaru"], ["ran", 248, "Ran"], ["karen", 249, "Karen"], ["sara", 250, "Sara"], ["yu", 251, "Yui"], ["nagi", 252, "Nagi"], ["shiori", 253, "Shiori"], ["chiyo", 254, "Chiyo"], ["emily", 255, "Emily"], ["nanami", 256, "Nanami"], ["hana", 257, "Hana"], ["noa", 258, "Noa"], ["sou", 259, "Aoi"], ["reina", 260, "Rena"], ["maya", 261, "Maya"], ["tsumugi", 262, "Tsumugi"], ["tsubasa", 263, "Tsubasa"], ["tome", 264, "Tome"], ["noe", 265, "Noe"], ["airi", 266, "Airi"], ["yoko", 267, "Yoko"], ["ema", 268, "Emma"], ["sumi", 269, "Sumi"], ["rinko", 270, "Rinko"], ["mao", 271, "Mao"], ["hitomi", 272, "Hitomi"], ["aoi", 273, "Aoi"], ["fuyumi", 274, "Fuyumi"], ["reon", 275, "Reon"], ["katsuyo", 276, "Katsuyo"], ["hikari", 277, "Hikaru"], ["urara", 278, "Rei"], ["nao", 279, "Nao"], ["ryo", 280, "Ryo"], ["kanna", 281, "Shiori"], ["yuki", 282, "Yuki"], ["nagisa", 283, "Nagisa"], ["azusa", 284, "Azusa"], ["ryoko", 285, "Ryoko"], ["mine", 286, "Mine"], ["sakura", 287, "Sakura"], ["mako", 288, "Mako"], ["ritsuko", 289, "Ritsuko"], ["kanade", 290, "Kanade"], ["miku", 291, "Miku"], ["shizu", 292, "Shizu"], ["mina", 293, "Mina"], ["akane", 294, "Akane"], ["aya", 295, "Aya"], ["kana", 296, "Kana"]];   // [フォルダ名, CE番号, 名前]
    const seen = () => Object.fromEntries(ROWS.map(r => [r[1], true]));  // 2026-11-19 ユーザー決定: ボスと同じく全員いつでも選べる
    window.HzMobRecall = {
        open() { SceneManager.push(Scene_MobRecall); },
        all() { const s = $gameSystem._mobHSeen || ($gameSystem._mobHSeen = {}); for (const r of ROWS) s[r[1]] = true; },  // テスト用：全部見たことにする
    };

    class Window_MobRecall extends Window_Command {
        makeCommandList() {
            const s = seen();
            for (const r of ROWS) this.addCommand(s[r[1]] ? r[2] : "？？？", "mob", !!s[r[1]], r);
        }
        maxCols() { return 4; }
        itemHeight() { return 44; }
        updateHelp() {}
        select(i) { super.select(i); if (this._onSel) this._onSel(this.currentExt()); }
    }

    class Scene_MobRecall extends Scene_MenuBase {
        create() {
            super.create();
            const s = seen(), n = ROWS.filter(r => s[r[1]]).length;
            this._title = new Window_Help(new Rectangle(520, 16, 1000, 76));
            this._title.setText(`Hồi tưởng nhân vật phụ　${n} / ${ROWS.length} người`);
            this.addWindow(this._title);
            this._stand = new Sprite();
            this._stand.anchor.set(0.5, 1);
            this._stand.x = 260; this._stand.y = 1010;
            this.addChild(this._stand);
            const w = new Window_MobRecall(new Rectangle(520, 100, 1000, 908));
            w._onSel = r => this.showStand(r);
            w.setHandler("mob", this.onOk.bind(this));
            w.setHandler("cancel", this.popScene.bind(this));
            this.addWindow(w);
            this._list = w;
            w.select(0);
        }
        showStand(r) {
            if (!this._stand) return;
            if (!r || !seen()[r[1]]) { this._stand.bitmap = null; return; }
            const bmp = ImageManager.loadPicture("stand/" + r[0] + "/1");
            this._stand.bitmap = bmp;
            bmp.addLoadListener(() => { const k = Math.min(500 / bmp.width, 980 / bmp.height); this._stand.scale.set(k, k); });
        }
        onOk() {
            const r = this._list.currentExt();
            this.popScene();
            if (AudioManager.stopAllBgs) AudioManager.stopAllBgs(); else AudioManager.stopBgs();   // ボス回想と同じく BGS を全部止めてから
            $gameTemp.reserveCommonEvent(r[1]);
        }
    }
    window.Scene_MobRecall = Scene_MobRecall;
})();
