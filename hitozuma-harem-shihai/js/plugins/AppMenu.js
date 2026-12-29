/*:
 * @target MZ
 * @plugindesc メニューに「アプリ（強化）」を足し、選ぶとコモンイベントを呼ぶ
 * @author クリッカー（人妻）
 * @param commandName
 * @text コマンド名
 * @default アプリ（強化）
 * @param commonEventId
 * @text 呼ぶコモンイベント
 * @type common_event
 * @default 32
 * @help
 * メインメニューの先頭に「アプリ（強化）」を足す。選ぶとメニューを閉じ、指定のコモンイベント（強化ショップ）を実行する。
 */
(() => {
    const p = PluginManager.parameters("AppMenu");
    const NAME = p.commandName || "Ứng dụng (Cường hóa)";
    const CE = Number(p.commonEventId || 32);

    const _addMain = Window_MenuCommand.prototype.addMainCommands;
    Window_MenuCommand.prototype.addMainCommands = function() {
        this.addCommand(NAME, "appShop", true);
        _addMain.apply(this, arguments);
    };

    const _create = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function() {
        _create.apply(this, arguments);
        this._commandWindow.setHandler("appShop", () => {
            if (window.Scene_AppShop) {
                SceneManager.push(Scene_AppShop);  // AppShopScene.js の専用画面
            } else {
                $gameTemp.reserveCommonEvent(CE);  // 無ければ選択肢版（CE32）
                SceneManager.goto(Scene_Map);
            }
        });
    };
})();
