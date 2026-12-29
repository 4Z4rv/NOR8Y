/*:
 * @target MZ
 * @plugindesc Menu hack Clicker: nhấn F6 để mở, nhập chỉ số trực tiếp khi đang chơi.
 * @author cheat
 * @help
 * Bấm nút "C" nhỏ (hoặc F6 trên PC) để mở/đóng menu. Kéo nút hoặc thanh tiêu đề để di chuyển. Hỗ trợ cảm ứng.
 * Mỗi chỉ số có ô nhập + nút "Đặt". Tick "Khóa" để giữ giá trị (không bị game tính lại).
 */
(() => {
    const V = n => $gameVariables.value(n);
    const S = (n, v) => $gameVariables.setValue(n, v);
    const ready = () => window.Upg && window.$gameVariables && window.$gameParty && $gameVariables;

    // Giá trị bị khóa: key -> số
    const lock = {};
    const god = { on: false };

    const FIELDS = [
        // [key, nhãn, getter, setter]
        ["gold", "Tiền", () => $gameParty.gold(), v => { $gameParty.gainGold(v - $gameParty.gold()); S(109, $gameParty.gold()); }],
        ["lv", "Level", () => V(1), v => { S(1, v); }],
        ["click", "ST Click", () => V(4), v => S(4, v)],
        ["auto", "ST Auto", () => V(5), v => S(5, v)],
        ["interval", "Khoảng cách Auto (nhỏ=nhanh)", () => V(107), v => S(107, v)],
        ["exp", "EXP/click", () => V(108), v => S(108, v)],
        ["hpmax", "HP tối đa", () => V(22), v => S(22, v)],
        ["hp", "HP hiện tại", () => V(23), v => S(23, v)],
        ["crit", "Chí mạng %", () => Upg.critRate(), null],
    ];
    const SKILL_NAMES = ["Ngón tay", "Tự động bấm", "Thể lực", "Tinh lực", "Chỗ hiểm", "Bấm liên tục"];

    // ---- Patch Upg ----
    function patch() {
        if (!window.Upg || Upg.__cheat) return;
        Upg.__cheat = true;
        const recalc = Upg.recalc.bind(Upg);
        const applyLocks = () => {
            for (const k in lock) {
                const f = FIELDS.find(x => x[0] === k);
                if (f && f[3]) f[3](lock[k]);
            }
        };
        Upg.recalc = function () { recalc(); applyLocks(); };
        const crit = Upg.critRate.bind(Upg);
        Upg.critRate = function () { return "crit" in lock ? lock.crit : crit(); };
        const isMax = Upg.isMax.bind(Upg);
        Upg.isMax = function (k) { return window.__cheatNoMax ? false : isMax(k); };
    }

    // ---- UI ----
    let root = null, btn = null, inputs = {}, locks = {}, skillInputs = [];
    const css = `
    #cc{position:fixed;top:44px;left:6px;width:min(330px,96vw);max-height:80vh;overflow:auto;z-index:99999;background:#0b0b0b;color:#ffd6ea;font:13px sans-serif;border:2px solid #ff3d9a;border-radius:0;box-shadow:4px 4px 0 #ff3d9a;touch-action:pan-y;-webkit-overflow-scrolling:touch}
    #cc *{border-radius:0!important;box-sizing:border-box}
    #cc .h{background:#ff3d9a;color:#000;padding:8px 10px;cursor:move;font-weight:bold;display:flex;justify-content:space-between;touch-action:none;user-select:none}
    #cc .b{padding:8px 10px}
    #cc .r{display:flex;align-items:center;gap:4px;margin:4px 0}
    #cc .r label{flex:1;font-size:12px}
    #cc input[type=number]{width:88px;height:30px;background:#000;color:#ff7ac0;border:1px solid #ff3d9a;padding:2px 4px;font-size:14px}
    #cc input[type=checkbox]{accent-color:#ff3d9a;width:18px;height:18px}
    #cc button{background:#000;color:#ff3d9a;border:1px solid #ff3d9a;padding:5px 9px;cursor:pointer;font-size:12px;min-height:30px}
    #cc button:hover,#cc button:active{background:#ff3d9a;color:#000}
    #cc h4{margin:10px 0 3px;color:#ff3d9a;font-size:12px;border-bottom:1px solid #ff3d9a;letter-spacing:1px;text-transform:uppercase}
    #cc .lk{font-size:11px;color:#ff9fcf;white-space:nowrap;display:flex;align-items:center;gap:2px}
    #ccbtn{position:fixed;top:6px;left:6px;width:34px;height:34px;z-index:99998;background:#000;color:#ff3d9a;border:2px solid #ff3d9a;border-radius:0;font:bold 16px monospace;line-height:30px;text-align:center;cursor:pointer;opacity:1;transition:opacity .4s;user-select:none;touch-action:none}
    #ccbtn.dim{opacity:.1}
    #ccbtn:active{background:#ff3d9a;color:#000}
    `;
    function row(label, input, btnText, onBtn, lockKey) {
        const d = document.createElement("div"); d.className = "r";
        const l = document.createElement("label"); l.textContent = label; d.appendChild(l);
        d.appendChild(input);
        const b = document.createElement("button"); b.textContent = btnText; b.onclick = onBtn; d.appendChild(b);
        if (lockKey) {
            const w = document.createElement("span"); w.className = "lk";
            const c = document.createElement("input"); c.type = "checkbox";
            c.onchange = () => {
                if (c.checked) { lock[lockKey] = Number(inputs[lockKey].value); Upg.recalc(); }
                else delete lock[lockKey];
            };
            locks[lockKey] = c;
            w.appendChild(c); w.appendChild(document.createTextNode("Khóa"));
            d.appendChild(w);
        }
        return d;
    }
    function num(v) { const i = document.createElement("input"); i.type = "number"; i.value = v; return i; }

    function build() {
        const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
        root = document.createElement("div"); root.id = "cc"; root.style.display = "none";
        // chặn phím/chuột lọt vào game khi gõ trong menu
        ["keydown", "keyup", "keypress"].forEach(ev => root.addEventListener(ev, e => { if (e.key !== "F6") e.stopPropagation(); }));
        ["mousedown", "mouseup", "click", "touchstart", "touchend", "touchmove", "pointerdown", "pointerup", "wheel"].forEach(ev => root.addEventListener(ev, e => e.stopPropagation()));

        const h = document.createElement("div"); h.className = "h";
        h.innerHTML = "<span>CHEAT</span><span>F6 / H</span>"; root.appendChild(h);
        const b = document.createElement("div"); b.className = "b"; root.appendChild(b);

        let h4 = document.createElement("h4"); h4.textContent = "Chỉ số"; b.appendChild(h4);
        FIELDS.forEach(([key, label, get, set]) => {
            const i = num(0); inputs[key] = i;
            const apply = () => {
                const v = Number(i.value); if (isNaN(v)) return;
                if (key === "crit") { lock.crit = v; locks.crit.checked = true; return; }
                set(v);
                if (key === "lv") Upg.recalc();
                if (key === "hpmax") S(23, Math.min(V(23), v));
            };
            b.appendChild(row(label, i, "Đặt", apply, key === "gold" || key === "lv" || key === "hp" ? null : key));
        });

        h4 = document.createElement("h4"); h4.textContent = "Cấp kỹ năng (cửa hàng)"; b.appendChild(h4);
        SKILL_NAMES.forEach((name, k) => {
            const i = num(0); skillInputs[k] = i;
            b.appendChild(row(name, i, "Đặt", () => {
                S(101 + k, Math.max(0, Math.floor(Number(i.value) || 0)));
                Upg.recalc(); Upg.refreshShop();
            }));
        });
        const mx = document.createElement("div"); mx.className = "r";
        const bm = document.createElement("button"); bm.textContent = "Max tất cả";
        bm.onclick = () => { for (let k = 0; k < 6; k++) S(101 + k, Upg.T[k].max || 30); Upg.recalc(); Upg.refreshShop(); sync(true); };
        mx.appendChild(bm); b.appendChild(mx);
        const nm = document.createElement("div"); nm.className = "r";
        const c2 = document.createElement("input"); c2.type = "checkbox"; c2.onchange = () => { window.__cheatNoMax = c2.checked; Upg.refreshShop(); };
        nm.appendChild(c2); nm.appendChild(document.createTextNode(" Bỏ giới hạn cấp")); b.appendChild(nm);

        h4 = document.createElement("h4"); h4.textContent = "Nhanh"; b.appendChild(h4);
        const q = document.createElement("div"); q.className = "r"; q.style.flexWrap = "wrap";
        const mk = (t, f) => { const x = document.createElement("button"); x.textContent = t; x.onclick = () => { f(); sync(true); }; q.appendChild(x); };
        mk("+100k", () => { $gameParty.gainGold(100000); S(109, $gameParty.gold()); });
        mk("Hồi HP", () => S(23, V(22)));
        mk("Level +10", () => { S(1, V(1) + 10); Upg.recalc(); });
        const gb = document.createElement("button");
        gb.textContent = "Bất tử"; gb.onclick = () => { god.on = !god.on; gb.textContent = "Bất tử" + (god.on ? " ✔" : ""); };
        q.appendChild(gb);
        const ob = document.createElement("button"); ob.textContent = "One-hit";
        ob.onclick = () => { lock.click = lock.auto = 99999999; locks.click.checked = locks.auto.checked = true; Upg.recalc(); sync(true); };
        q.appendChild(ob);
        b.appendChild(q);

        document.body.appendChild(root);
        // nút nhỏ để mở menu trên điện thoại
        const tg = document.createElement("div"); tg.id = "cct"; tg.textContent = "H";
        ["mousedown", "mouseup", "touchstart", "touchend", "pointerdown", "pointerup"].forEach(ev => tg.addEventListener(ev, e => e.stopPropagation()));
        tg.addEventListener("click", e => { e.stopPropagation(); toggle(); });
        document.body.appendChild(tg);

        // nút mở nhỏ (hỗ trợ cảm ứng) + kéo thả bằng pointer events
        btn = document.createElement("div"); btn.id = "ccbtn"; btn.textContent = "C";
        document.body.appendChild(btn);
        ["mousedown", "mouseup", "click", "touchstart", "touchend", "touchmove"].forEach(ev => btn.addEventListener(ev, e => e.stopPropagation()));
        makeDraggable(btn, btn, toggle);
        // tự mờ còn 10% sau 2 giây không chạm; chạm/di chuột vào thì hiện lại
        let dimT = null;
        const wake = () => { btn.classList.remove("dim"); clearTimeout(dimT); dimT = setTimeout(() => btn.classList.add("dim"), 2000); };
        ["pointerdown", "pointermove", "pointerup", "mouseenter", "touchstart"].forEach(ev => btn.addEventListener(ev, wake, true));
        wake();
        makeDraggable(h, root);
        h.querySelector("span:last-child").style.cursor = "pointer";
        h.querySelector("span:last-child").onclick = e => { e.stopPropagation(); toggle(); };
        h.querySelector("span:last-child").onpointerdown = e => e.stopPropagation();
    }

    function makeDraggable(handle, target, onTap) {
        let sx, sy, ox, oy, moved = false, down = false;
        handle.addEventListener("pointerdown", e => {
            down = true; moved = false; sx = e.clientX; sy = e.clientY;
            ox = target.offsetLeft; oy = target.offsetTop;
            handle.setPointerCapture(e.pointerId);
            e.stopPropagation();
        });
        handle.addEventListener("pointermove", e => {
            if (!down) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
            if (moved) {
                target.style.left = Math.max(0, Math.min(innerWidth - 30, ox + dx)) + "px";
                target.style.top = Math.max(0, Math.min(innerHeight - 30, oy + dy)) + "px";
            }
            e.stopPropagation();
        });
        const up = e => { if (!down) return; down = false; if (!moved && onTap) onTap(); e.stopPropagation(); };
        handle.addEventListener("pointerup", up);
        handle.addEventListener("pointercancel", () => down = false);
    }

    // đồng bộ ô nhập với giá trị thật (bỏ qua ô đang được gõ trừ khi force)
    function sync(force) {
        if (!root || !ready()) return;
        FIELDS.forEach(([key, , get]) => {
            const i = inputs[key];
            if (force || document.activeElement !== i) { try { i.value = get(); } catch (e) {} }
        });
        skillInputs.forEach((i, k) => { if (force || document.activeElement !== i) i.value = V(101 + k) || 0; });
    }

    function toggle() {
        if (!root) build();
        const show = root.style.display === "none";
        root.style.display = show ? "block" : "none";
        if (show) { patch(); sync(true); }
    }
    window.addEventListener("load", () => { if (!root) build(); });
    document.addEventListener("keydown", e => { if (e.key === "F6") { e.preventDefault(); toggle(); } });

    const _upd = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _upd.apply(this, arguments);
        if (!ready()) return;
        patch();
        if (god.on && V(22) > 0) S(23, V(22));
        if (root && root.style.display !== "none" && Graphics.frameCount % 20 === 0) sync(false);
    };
})();