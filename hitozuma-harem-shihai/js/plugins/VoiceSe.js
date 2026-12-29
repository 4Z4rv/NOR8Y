/*:
 * @target MZ
 * @plugindesc セリフの声（SE の voice/ フォルダ）は、次のセリフが出たら止める（声を重ねない）
 * @author クリッカー（人妻）
 * @help
 * ・次の声を鳴らす時、前の声を止める。
 * ・次のセリフの窓が出た時も、前のセリフの間に鳴った声を止める（次のセリフに声が無くても切り替わる）。
 *   次のセリフの直前に鳴らした声（そのセリフの声）は止めない。
 * 効果音（voice/ 以外）は止めない。
 * セリフの声が鳴っている間は、喘ぎ声の BGS（全ライン）とイク声を無音にし、鳴り終わったら元の音量に戻す（2026-11-19）。
 */
(() => {
    let last = null;      // 今鳴っている声
    let lastSerial = -1;  // その声を鳴らした時のセリフ番号
    let serial = 0;       // セリフが終わるたびに増える
    const _playSe = AudioManager.playSe;
    AudioManager.playSe = function(se) {
        const isVoice = se && se.name && se.name.startsWith("voice/");
        if (isVoice && last) { last.stop(); last = null; }
        // 鳴らす前にある音を覚えておき、増えた 1 つを「今の声」にする
        // （本体は鳴り終わった音を先に捨てるので、数の比較では新しい声を見落とす）
        const prev = new Set(this._seBuffers);
        _playSe.call(this, se);
        const nb = this._seBuffers[this._seBuffers.length - 1];
        if (isVoice && nb && !prev.has(nb)) {
            last = nb;
            lastSerial = serial;
        }
    };
    const _term = Window_Message.prototype.terminateMessage;
    Window_Message.prototype.terminateMessage = function() {
        _term.call(this);
        serial++;
    };
    const _start = Window_Message.prototype.startMessage;
    Window_Message.prototype.startMessage = function() {
        if (last && lastSerial < serial) { last.stop(); last = null; }
        _start.call(this);
    };
    // セリフの声が鳴っている間は 喘ぎ声の BGS だけを止める（ピストン等は鳴らす）
    const muted = new Map();   // バッファ → 元の音量
    function allBgs() {
        const m = AudioManager._allBgsBuffer;
        const list = m ? Object.values(m).filter(Boolean) : (AudioManager._bgsBuffer ? [AudioManager._bgsBuffer] : []);
        // 止めるのは喘ぎ声（bgs/pincree/…）とイク声だけ。ピストン・バイブ・フェラ音などは鳴らしたまま（2026-11-19 ユーザー依頼）
        const moan = list.filter(b => /\/pincree\//.test(decodeURIComponent(b._url || "")));
        if (window.$hzIkuBuf) moan.push(window.$hzIkuBuf);
        return moan;
    }
    function updateMute() {
        // 読み込み中（まだ鳴り始めていない）も「鳴っている」扱い。読み込み失敗は除く
        const on = last && !(last.isError && last.isError()) && (last.isPlaying() || !last.isReady());
        if (on) {
            for (const b of allBgs()) {
                if (!muted.has(b)) { muted.set(b, b.volume); b.volume = 0; }
            }
        } else if (muted.size) {
            for (const [b, v] of muted) b.volume = v;
            muted.clear();
        }
    }
    const _upd = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() {
        _upd.call(this);
        try { updateMute(); } catch (e) { console.warn("VoiceSe", e); }
    };
})();
