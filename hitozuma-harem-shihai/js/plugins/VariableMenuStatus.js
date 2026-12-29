/*:
 * @target MZ
 * @plugindesc 特定の1人のアクターについて、メニュー画面のレベル/HP/最大HP表示を指定した変数の値に置き換えます。
 * @author Claude
 *
 * @param actorId
 * @text 対象アクターID
 * @desc このアクターだけ、表示が変数の値に置き換わります。
 * @type actor
 * @default 1
 *
 * @param levelVariableId
 * @text レベル表示用変数ID
 * @desc 0にするとレベル表示は変更されません(実際のレベルのまま)。
 * @type variable
 * @default 0
 *
 * @param hpVariableId
 * @text HP表示用変数ID
 * @desc 0にするとHP表示は変更されません(実際のHPのまま)。
 * @type variable
 * @default 0
 *
 * @param mhpVariableId
 * @text 最大HP表示用変数ID
 * @desc 0にすると最大HP表示は変更されません(実際の最大HPのまま)。
 * @type variable
 * @default 0
 *
 * @help
 * ============================================================================
 * メニュー 変数ステータス表示プラグイン
 * ============================================================================
 * 指定した1人のアクターのみ、メニュー系の画面(メニュー、ステータス、
 * 装備、スキル、アイテムなど)で表示されるレベル・HP・最大HPを、
 * 実際の値ではなく指定したゲーム内変数の値に置き換えて表示します。
 *
 * 【使い方】
 * 1. プラグインパラメータ「対象アクターID」に、表示を変更したい
 *    アクターのIDを指定します。
 * 2. 「レベル表示用変数ID」「HP表示用変数ID」「最大HP表示用変数ID」に、
 *    表示したい数値を入れておく変数のIDを指定します。
 *    (使わない項目は0のままにしてください。実際の値が表示されます)
 * 3. イベントコマンド「変数の操作」で、表示したい数値を該当の変数に
 *    代入してください。ゲーム中いつでも変数の値を変えれば、
 *    メニューの表示も連動して変わります。
 *
 * 【注意点】
 * ・これは表示だけを変えるプラグインです。戦闘計算や実際のレベル・HPの
 *   増減には一切影響しません。
 * ・HPゲージの色や見た目は、指定した変数の値と最大HP表示の割合で
 *   計算されます。
 * ・対象はメニュー系の画面のみです。戦闘中のHPゲージ表示には
 *   影響しません。
 * ============================================================================
 */

(() => {
    "use strict";
    const pluginName = "VariableMenuStatus";
    const parameters = PluginManager.parameters(pluginName);
    const targetActorId = Number(parameters["actorId"] || 0);
    const levelVariableId = Number(parameters["levelVariableId"] || 0);
    const hpVariableId = Number(parameters["hpVariableId"] || 0);
    const mhpVariableId = Number(parameters["mhpVariableId"] || 0);

    //-----------------------------------------------------------------------
    // レベル表示の置き換え
    //-----------------------------------------------------------------------
    const _Window_StatusBase_drawActorLevel = Window_StatusBase.prototype.drawActorLevel;
    Window_StatusBase.prototype.drawActorLevel = function(actor, x, y) {
        if (
            levelVariableId > 0 &&
            actor &&
            actor.actorId() === targetActorId &&
            SceneManager._scene instanceof Scene_MenuBase
        ) {
            this.changeTextColor(ColorManager.systemColor());
            this.changeOutlineColor(ColorManager.outlineColor());
            this.drawText(TextManager.levelA, x, y, 48);
            this.resetTextColor();
            this.drawText($gameVariables.value(levelVariableId), x + 48, y, 36, "right");
        } else {
            _Window_StatusBase_drawActorLevel.call(this, actor, x, y);
        }
    };

    //-----------------------------------------------------------------------
    // HP/最大HPゲージの数値表示置き換え
    //-----------------------------------------------------------------------
    const _Sprite_Gauge_currentValue = Sprite_Gauge.prototype.currentValue;
    Sprite_Gauge.prototype.currentValue = function() {
        if (
            hpVariableId > 0 &&
            this._battler &&
            this._battler.isActor &&
            this._battler.isActor() &&
            this._battler.actorId() === targetActorId &&
            this._statusType === "hp" &&
            SceneManager._scene instanceof Scene_MenuBase
        ) {
            return $gameVariables.value(hpVariableId);
        }
        return _Sprite_Gauge_currentValue.call(this);
    };

    const _Sprite_Gauge_currentMaxValue = Sprite_Gauge.prototype.currentMaxValue;
    Sprite_Gauge.prototype.currentMaxValue = function() {
        if (
            mhpVariableId > 0 &&
            this._battler &&
            this._battler.isActor &&
            this._battler.isActor() &&
            this._battler.actorId() === targetActorId &&
            this._statusType === "hp" &&
            SceneManager._scene instanceof Scene_MenuBase
        ) {
            return $gameVariables.value(mhpVariableId);
        }
        return _Sprite_Gauge_currentMaxValue.call(this);
    };
})();
