/*:
 * @target MZ
 * @plugindesc 難易度（やさしい／ふつう／むずかしい）。敵HP・反撃・お金に倍率。メニューの「難易度」でいつでも変更
 * @author クリッカー（人妻）
 * @help
 * 難易度は $gameSystem._hzDiff（0=やさしい 1=ふつう 2=むずかしい・セーブに残る・無ければふつう）。
 *   HzDiff.hp()   敵の最大HPの倍率（CE21 で掛ける）
 *   HzDiff.atk()  敵の反撃ダメージの倍率（CE28 で掛ける）
 *   HzDiff.gold() お金の倍率（ClickerUpgrade.js で掛ける）
 *   HzDiff.set(n) 難易度を変える（CE101 の選択肢から）
 * 作成: 人妻版_企画/難易度/install_difficulty.py
 */
(() => {
    const NAMES = ["Dễ", "Thường", "Khó"];
    const T = [  // [敵HP, 反撃, お金]
        [0.7, 0.5, 1.5],
        [1.0, 1.0, 1.0],
        [1.5, 1.5, 0.7],
    ];
    const cur = () => { const n = $gameSystem ? $gameSystem._hzDiff : 1; return n === 0 || n === 2 ? n : 1; };
    const HzDiff = {
        NAMES,
        get() { return cur(); },
        name() { return NAMES[cur()]; },
        set(n) { $gameSystem._hzDiff = n; },
        hp() { return T[cur()][0]; },
        atk() { return T[cur()][1]; },
        gold() { return T[cur()][2]; },
        applyEnemy() {  // CE21：マップが入れた敵HP（V9 最大・V8 今）に倍率
            const m = Math.max(1, Math.round($gameVariables.value(9) * this.hp()));
            $gameVariables.setValue(9, m);
            $gameVariables.setValue(8, m);
        },
    };
    window.HzDiff = HzDiff;

    // メニューに「難易度」
    const _add = Window_MenuCommand.prototype.addOriginalCommands;
    Window_MenuCommand.prototype.addOriginalCommands = function() {
        _add.apply(this, arguments);
        this.addCommand("Độ khó", "hzDiff", true);
    };
    const _create = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function() {
        _create.apply(this, arguments);
        this._commandWindow.setHandler("hzDiff", () => SceneManager.push(Scene_HzDiff));
    };

    class Window_HzDiff extends Window_Command {
        makeCommandList() {
            for (let i = 0; i < 3; i++) this.addCommand((i === cur() ? "● " : "　 ") + NAMES[i], "d" + i);
        }
    }
    const DESC = [
        "HP địch x0.7, phản kích x0.5, tiền x1.5. Dành cho người muốn thưởng thức cảnh H thật chậm rãi.",
        "Cân bằng tiêu chuẩn.",
        "HP địch x1.5, phản kích x1.5, tiền x0.7. Dành cho người muốn tính toán chuyện cường hóa.",
    ];
    class Scene_HzDiff extends Scene_MenuBase {
        create() {
            super.create();
            const w = 360, h = this.calcWindowHeight(3, true);
            const ww = Graphics.boxWidth;
            this._help = new Window_Help(new Rectangle(0, this.mainAreaTop(), ww, this.calcWindowHeight(2, false)));
            this.addWindow(this._help);
            this._win = new Window_HzDiff(new Rectangle((ww - w) / 2, this._help.y + this._help.height + 24, w, h));
            for (let i = 0; i < 3; i++) this._win.setHandler("d" + i, () => { HzDiff.set(i); SoundManager.playOk(); this.popScene(); });
            this._win.setHandler("cancel", this.popScene.bind(this));
            this._win.select(cur());
            this.addWindow(this._win);
        }
        update() {
            super.update();
            this._help.setText("Độ khó (hiện tại:" + HzDiff.name() + ")\n" + DESC[this._win.index()] || "");
        }
    }
    window.Scene_HzDiff = Scene_HzDiff;
})();
