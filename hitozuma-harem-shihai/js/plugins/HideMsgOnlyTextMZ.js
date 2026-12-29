/*:
 * @target MZ
 * @plugindesc [v1.5] メッセージ本文はウィンドウ非表示で「文字だけ」、名前は表示（文字のみ）にする／イベントで切替可能（復帰修正）
 * @author ChatGPT
 *
 * @help HideMsgOnlyTextMZ.js
 * テキストだけ表示モードと通常表示をイベントで切り替えできます。
 * v1.5: 通常表示に戻した際に背景/枠/▼/不透明度が復帰しない問題を修正。
 *
 * @command hide
 * @text テキストだけ表示モードにする
 * @desc 本文ウィンドウの枠/背景/▼を消し、文字だけを表示。名前は表示（背景・枠は透明化）。
 *
 * @command show
 * @text 通常表示に戻す
 * @desc 本文/名前ウィンドウの見た目を通常表示に戻します。
 */
(() => {
  "use strict";
  const pluginName = "HideMsgOnlyTextMZ";
  let TEXT_ONLY = false;

  // デフォルト値（復帰用）
  const DEFAULTS = {
    windowOpacity: 255,
    backOpacity: 225,
    frameVisible: true,
    bgType: 0, // 0:通常 1:暗くする 2:透明
    pauseVisible: true,
    contentsOpacity: 255,
    name: {
      windowOpacity: 255,
      backOpacity: 225,
      frameVisible: true,
      contentsOpacity: 255,
      bgType: 0
    }
  };

  // Plugin Commands
  PluginManager.registerCommand(pluginName, "hide", () => { TEXT_ONLY = true; });
  PluginManager.registerCommand(pluginName, "show", () => { TEXT_ONLY = false; });

  // ---- Window_Message（本文） ----
  const _WM_startMessage = Window_Message.prototype.startMessage;
  Window_Message.prototype.startMessage = function() {
    _WM_startMessage.call(this);
    this._applyTextOnlyMode();
  };

  const _WM_updatePlacement = Window_Message.prototype.updatePlacement;
  Window_Message.prototype.updatePlacement = function() {
    _WM_updatePlacement.call(this);
    this._applyTextOnlyMode();
  };

  const _WM_newPage = Window_Message.prototype.newPage;
  Window_Message.prototype.newPage = function(textState) {
    _WM_newPage.call(this, textState);
    this._applyTextOnlyMode();
  };

  Window_Message.prototype._applyTextOnlyMode = function() {
    if (TEXT_ONLY) {
      this.setBackgroundType(2);
      this.opacity = 0;
      this.backOpacity = 0;
      if ("frameVisible" in this) this.frameVisible = false;
      if (this._pauseSignSprite) this._pauseSignSprite.visible = false;
      this.contentsOpacity = 255;
    } else {
      this.setBackgroundType(DEFAULTS.bgType);
      this.opacity = DEFAULTS.windowOpacity;
      this.backOpacity = DEFAULTS.backOpacity;
      if ("frameVisible" in this) this.frameVisible = DEFAULTS.frameVisible;
      if (this._pauseSignSprite) this._pauseSignSprite.visible = DEFAULTS.pauseVisible;
      this.contentsOpacity = DEFAULTS.contentsOpacity;
    }
  };

  // ---- Window_NameBox（名前） ----
  const _WNB_start = Window_NameBox.prototype.start;
  Window_NameBox.prototype.start = function(actorName, position) {
    _WNB_start.call(this, actorName, position);
    this._applyTextOnlyModeToName();
  };

  const _WNB_updatePlacement = Window_NameBox.prototype.updatePlacement;
  Window_NameBox.prototype.updatePlacement = function() {
    _WNB_updatePlacement.call(this);
    this._applyTextOnlyModeToName();
  };

  Window_NameBox.prototype._applyTextOnlyModeToName = function() {
    if (TEXT_ONLY) {
      // 名前は文字だけ（帯や枠は出さない）
      this.opacity = 0;
      this.backOpacity = 0;
      if ("frameVisible" in this) this.frameVisible = false;
      this.contentsOpacity = 255;
      if (this.setBackgroundType) this.setBackgroundType(2);
      this.show();
    } else {
      // 通常表示に戻す
      this.opacity = DEFAULTS.name.windowOpacity;
      this.backOpacity = DEFAULTS.name.backOpacity;
      if ("frameVisible" in this) this.frameVisible = DEFAULTS.name.frameVisible;
      this.contentsOpacity = DEFAULTS.name.contentsOpacity;
      if (this.setBackgroundType) this.setBackgroundType(DEFAULTS.name.bgType);
    }
  };
})();