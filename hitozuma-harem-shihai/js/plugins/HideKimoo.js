/*:
 * @target MZ
 * @plugindesc Ẩn sprite đứng của kimoo
 */
(() => {
  const hide = o => {
    if (o.bitmap && o.bitmap._url && o.bitmap._url.includes("/kimoo/")) {
      o.visible = false;
      o.alpha = 0;
    }
    if (o.children) o.children.forEach(hide);
  };
  const _update = Scene_Base.prototype.update;
  Scene_Base.prototype.update = function() {
    _update.call(this);
    if (this._spriteset) hide(this._spriteset);
  };
})();