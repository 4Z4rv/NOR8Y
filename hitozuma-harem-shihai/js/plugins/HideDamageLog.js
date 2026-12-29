/*:
 * @target MZ
 * @plugindesc Ẩn dòng log "vào X sát thương" và "phản đòn X sát thương".
 * @author -
 * @help Chặn lệnh gọi common event 30 (ログに追加) khi chuỗi log
 * (biến 37) chứa "sát thương". Không cần sửa event.
 * Đổi PATTERN bên dưới nếu muốn ẩn thêm loại dòng khác.
 */
(() => {
    "use strict";
    const LOG_EVENT_ID = 30;
    const LOG_VAR_ID = 37;
    const PATTERN = /sát thương/;
    const _command117 = Game_Interpreter.prototype.command117;
    Game_Interpreter.prototype.command117 = function(params) {
        if (params[0] === LOG_EVENT_ID &&
            PATTERN.test(String($gameVariables.value(LOG_VAR_ID)))) {
            return true; // bỏ qua, không thêm vào log
        }
        return _command117.call(this, params);
    };
})();