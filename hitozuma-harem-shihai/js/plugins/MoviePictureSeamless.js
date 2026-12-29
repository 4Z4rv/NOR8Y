//=============================================================================
// MoviePictureSeamless.js
// ----------------------------------------------------------------------------
// MoviePicture.js用 シームレス連続再生パッチ
//=============================================================================

/*:
 * @plugindesc MoviePicture.jsの動画をシームレスに連続再生するパッチ
 * @target MZ
 * @base PluginCommonBase
 * @base MoviePicture
 * @orderAfter MoviePicture
 * @author 
 *
 * @param pictureIdA
 * @text ピクチャ番号A
 * @desc シームレス再生用のピクチャ番号A
 * @default 99
 * @type number
 * @min 1
 * @max 100
 *
 * @param pictureIdB
 * @text ピクチャ番号B
 * @desc シームレス再生用のピクチャ番号B（Aと異なる番号）
 * @default 100
 * @type number
 * @min 1
 * @max 100
 *
 * @command SEAMLESS_START
 * @text シームレス再生開始
 * @desc 動画リストをシームレスに連続再生します。
 *
 * @arg videoList
 * @text 動画リスト
 * @desc 連続再生する動画ファイルのリスト
 * @default []
 * @type file[]
 * @dir movies
 *
 * @arg x
 * @text X座標
 * @desc 表示X座標
 * @default 0
 * @type number
 * @min -9999
 * @max 9999
 *
 * @arg y
 * @text Y座標
 * @desc 表示Y座標
 * @default 0
 * @type number
 * @min -9999
 * @max 9999
 *
 * @arg origin
 * @text 原点
 * @desc 0:左上 1:中央
 * @default 0
 * @type select
 * @option 左上
 * @value 0
 * @option 中央
 * @value 1
 *
 * @arg scaleX
 * @text 拡大率X
 * @desc 横方向の拡大率（%）
 * @default 100
 * @type number
 *
 * @arg scaleY
 * @text 拡大率Y
 * @desc 縦方向の拡大率（%）
 * @default 100
 * @type number
 *
 * @arg volume
 * @text 音量
 * @desc 動画の音量
 * @default 100
 * @type number
 * @max 100
 *
 * @arg finishSwitch
 * @text 完了スイッチ
 * @desc 全ての動画再生が完了したらONになるスイッチ
 * @default 0
 * @type switch
 *
 * @arg loopLast
 * @text 最後の動画をループ
 * @desc 有効にすると最後の動画をループ再生します。
 * @default false
 * @type boolean
 *
 * @command SEAMLESS_WAIT
 * @text シームレス再生完了待ち
 * @desc シームレス再生が完了するまでウェイトします。
 *
 * @command SEAMLESS_STOP
 * @text シームレス再生停止
 * @desc シームレス再生を停止し、動画を消去します。
 *
 * @help
 * MoviePicture.jsの動画連続再生時に発生する空白フレームを
 * 解消するためのパッチプラグインです。
 *
 * 2つのピクチャ番号を使って交互に動画を表示することで、
 * 切り替え時の空白を無くします。
 *
 * ■使い方
 * プラグインコマンド「シームレス再生開始」で動画リストを指定するだけです。
 * 
 * ■イベントコマンド例
 * ◆プラグインコマンド：シームレス再生開始
 *   動画リスト: [video1, video2, video3]
 *   X: 408, Y: 312, 原点: 中央
 *   最後の動画をループ: true
 * ◆プラグインコマンド：シームレス再生完了待ち
 *
 * ■最後の動画をループ
 * 「最後の動画をループ」をONにすると、リストの最後の動画が
 * ループ再生されます。「シームレス再生停止」で停止できます。
 * ループ中は「シームレス再生完了待ち」が終わらないので注意してください。
 * 
 * ■注意
 * - ピクチャ番号A/Bは他で使用しない番号を設定してください
 * - このプラグインはMoviePicture.jsの後に配置してください
 */

(() => {
    'use strict';
    const script = document.currentScript;
    const param = PluginManagerEx.createParameter(script);

    const PICTURE_ID_A = param.pictureIdA || 99;
    const PICTURE_ID_B = param.pictureIdB || 100;

    // シームレス再生管理クラス
    class SeamlessVideoPlayer {
        constructor() {
            this.reset();
        }

        reset() {
            this._videoList = [];
            this._currentIndex = 0;
            this._activePictureId = null;
            this._standbyPictureId = null;
            this._isPlaying = false;
            this._settings = null;
            this._finishSwitch = 0;
            this._finished = false;
            this._switchFrame = -9999;  // 切り替え時のフレームを記録
            this._skipFinishPictureId = null;  // 終了通知をスキップするピクチャID
            this._loopLast = false;  // 最後の動画をループするか
            this._preparingPictureId = null;  // 準備中のピクチャID
            this._preparingFilename = null;  // 準備中のファイル名
            this._allowErase = false;  // 手動消去を許可するフラグ
            this._eraseTimeoutId = null;  // 消去タイマーID
        }

        start(args) {
            // 前回の消去タイマーをキャンセル（競合防止）
            if (this._eraseTimeoutId) {
                clearTimeout(this._eraseTimeoutId);
                this._eraseTimeoutId = null;
            }
            
            // 前回の再生で使われていたピクチャを消去
            this._clearPreviousPictures();
            
            this.reset();
            
            // 動画リストをパース
            this._videoList = args.videoList || [];
            if (this._videoList.length === 0) {
                console.warn('MoviePictureSeamless: No videos in list');
                return;
            }

            this._settings = {
                x: args.x || 0,
                y: args.y || 0,
                origin: args.origin || 0,
                scaleX: args.scaleX || 100,
                scaleY: args.scaleY || 100,
                volume: args.volume !== undefined ? args.volume : 100
            };
            this._finishSwitch = args.finishSwitch || 0;
            this._loopLast = args.loopLast || false;

            this._isPlaying = true;
            this._finished = false;
            this._currentIndex = 0;

            // 最初の動画を再生
            this._activePictureId = PICTURE_ID_A;
            this._standbyPictureId = PICTURE_ID_B;
            
            // 動画が1個だけでループする場合は、HTMLVideoElementのloop属性を使用
            const isOnlyOneVideoLoop = this._videoList.length === 1 && this._loopLast;
            this._playVideo(this._activePictureId, this._videoList[0], true, 255, isOnlyOneVideoLoop);
            
            // 初期フレームを記録
            this._switchFrame = Graphics.frameCount;

            // 次の動画があれば裏で準備
            if (this._videoList.length > 1) {
                setTimeout(() => {
                    if (this._isPlaying && this._videoList.length > 1) {
                        this._prepareVideo(this._standbyPictureId, this._videoList[1]);
                    }
                }, 500);
            }
        }

        // 前回の再生で使われていたピクチャを消去
        _clearPreviousPictures() {
            // 手動消去を許可してから消去
            this._allowErase = true;
            $gameScreen.erasePicture(PICTURE_ID_A);
            $gameScreen.erasePicture(PICTURE_ID_B);
            this._allowErase = false;
            
            // Spriteのフラグもクリア
            const spriteset = SceneManager._scene?._spriteset;
            if (spriteset && spriteset._pictureContainer) {
                spriteset._pictureContainer.children.forEach(sprite => {
                    if (sprite._pictureId === PICTURE_ID_A || sprite._pictureId === PICTURE_ID_B) {
                        sprite._seamlessNotified = false;
                    }
                });
            }
        }

        _playVideo(pictureId, filename, autoplay, opacity, loop = false) {
            console.log(`SeamlessVideo: Playing "${filename}" on picture ${pictureId}, loop=${loop}`);
            
            // 動画を準備
            $gameScreen.setVideoPicture({
                fileName: filename,
                loop: loop,
                smooth: true,
                volume: autoplay ? this._settings.volume : 0,
                reload: true,
                autoplay: autoplay,
                finishSwitch: 0
            });

            // ピクチャを表示
            const s = this._settings;
            $gameScreen.showPicture(
                pictureId,
                '',
                s.origin,
                s.x,
                s.y,
                s.scaleX,
                s.scaleY,
                opacity,
                0
            );
        }

        _prepareVideo(pictureId, filename) {
            console.log(`SeamlessVideo: Preparing "${filename}" on picture ${pictureId}`);
            
            // 準備中のピクチャIDとファイル名を記録
            this._preparingPictureId = pictureId;
            this._preparingFilename = filename;
            
            // 裏で動画を準備（不透明度0で見えないように）
            this._playVideo(pictureId, filename, false, 0);
            
            // 動画ロード完了後に一時停止してリセット
            this._waitAndPauseVideo(pictureId, filename);
        }

        // 動画のロード完了を待って一時停止
        _waitAndPauseVideo(pictureId, expectedFilename) {
            const checkAndPause = () => {
                // 再生が停止していたらキャンセル
                if (!this._isPlaying) {
                    console.log(`SeamlessVideo: Cancelled pause for picture ${pictureId} (not playing)`);
                    return;
                }
                
                // 準備対象が変わっていたらキャンセル
                if (this._preparingPictureId !== pictureId || 
                    this._preparingFilename !== expectedFilename) {
                    console.log(`SeamlessVideo: Cancelled pause for picture ${pictureId} (preparing changed to ${this._preparingPictureId})`);
                    return;
                }
                
                // 既にアクティブになっていたらキャンセル
                if (this._activePictureId === pictureId) {
                    console.log(`SeamlessVideo: Cancelled pause for picture ${pictureId} (now active)`);
                    return;
                }
                
                const spriteset = SceneManager._scene?._spriteset;
                if (!spriteset || !spriteset._pictureContainer) {
                    setTimeout(checkAndPause, 100);
                    return;
                }
                
                const sprite = spriteset._pictureContainer.children.find(
                    s => s._pictureId === pictureId
                );
                
                if (sprite && sprite.bitmap && sprite.bitmap._video) {
                    const video = sprite.bitmap._video;
                    // 動画のロードが完了していたら一時停止
                    if (video.readyState >= 2) {
                        // 再度アクティブかどうかチェック（タイミング問題対策）
                        if (this._activePictureId === pictureId) {
                            console.log(`SeamlessVideo: Cancelled pause for picture ${pictureId} (became active)`);
                            return;
                        }
                        video.pause();
                        video.currentTime = 0;
                        sprite.bitmap._ended = false;
                        console.log(`SeamlessVideo: Standby video paused and reset on picture ${pictureId}`);
                    } else {
                        // まだロード中なら再チェック
                        setTimeout(checkAndPause, 100);
                    }
                } else {
                    // Spriteがまだなければ再チェック
                    setTimeout(checkAndPause, 100);
                }
            };
            
            // 少し遅延させてからチェック開始
            setTimeout(checkAndPause, 200);
        }

        // 動画終了時に呼ばれる
        onVideoFinish(pictureId) {
            if (!this._isPlaying) return;
            if (pictureId !== this._activePictureId) return;
            
            // 切り替え後、新しいアクティブピクチャの最初の終了通知はスキップ
            if (this._skipFinishPictureId === pictureId) {
                console.log(`SeamlessVideo: Skipping finish notification for picture ${pictureId}`);
                this._skipFinishPictureId = null;
                // Game_Pictureの_seamlessFinishedフラグもリセット（次の終了通知を受け取れるように）
                const picture = $gameScreen.picture(pictureId);
                if (picture) {
                    picture._seamlessFinished = false;
                }
                return;
            }
            
            // 切り替え後のガード: 動画の長さに基づいて動的に調整
            const video = this._getVideoElement(pictureId);
            let guardFrames = 30;
            if (video && video.duration > 0) {
                const durationFrames = Math.floor(video.duration * 60);
                guardFrames = Math.min(30, Math.floor(durationFrames * 0.3));
                guardFrames = Math.max(guardFrames, 5);
            }
            
            if (Graphics.frameCount - this._switchFrame < guardFrames) {
                return;
            }

            console.log(`SeamlessVideo: Video finished on picture ${pictureId}`);
            this._onVideoEnded();
        }

        _onVideoEnded() {
            this._currentIndex++;

            // 全ての動画が終了した場合
            if (this._currentIndex >= this._videoList.length) {
                // 最後の動画をループする設定の場合
                if (this._loopLast) {
                    this._loopLastVideo();
                    return;
                }
                this._onAllFinished();
                return;
            }

            console.log(`SeamlessVideo: Switching to video ${this._currentIndex + 1}/${this._videoList.length}`);

            // 切り替えフレームを記録（終了判定のガード用）
            this._switchFrame = Graphics.frameCount;

            // ピクチャを入れ替え
            const oldActiveId = this._activePictureId;
            this._activePictureId = this._standbyPictureId;
            this._standbyPictureId = oldActiveId;
            
            // 新しいアクティブピクチャの最初の終了通知をスキップするよう設定
            this._skipFinishPictureId = this._activePictureId;

            // 古いアクティブピクチャを隠す（消去はしない）
            const oldPicture = $gameScreen.picture(this._standbyPictureId);
            if (oldPicture) {
                oldPicture._opacity = 0;
                oldPicture.setVideoPause(true);
            }

            // 新しいアクティブピクチャを表示して再生開始
            const activePicture = $gameScreen.picture(this._activePictureId);
            if (activePicture) {
                console.log(`SeamlessVideo: Found active picture ${this._activePictureId}`);
                activePicture._opacity = 255;
                activePicture.setVideoPause(false);
                activePicture.setVideoVolume(this._settings.volume);
                activePicture._seamlessFinished = false;
                
                // Sprite_Picture経由で動画をリセット
                this._resetVideoSprite(this._activePictureId);
            } else {
                // ピクチャが見つからない場合は、直接動画を準備して再生
                console.log(`SeamlessVideo: Picture ${this._activePictureId} not found, creating directly`);
                this._playVideo(this._activePictureId, this._videoList[this._currentIndex], true, 255, false);
            }
            
            // Spriteの通知フラグもリセット
            this._resetSpriteNotified(this._activePictureId);

            // 次の動画があれば、古いピクチャ番号で準備
            const nextIndex = this._currentIndex + 1;
            if (nextIndex < this._videoList.length) {
                // 古いピクチャを消去してから新しい動画を準備
                setTimeout(() => {
                    if (this._isPlaying) {
                        // 自動消去抑制を一時的に無効化して消去
                        this._allowErase = true;
                        $gameScreen.erasePicture(this._standbyPictureId);
                        this._allowErase = false;
                        // 少し待ってから新しい動画を準備
                        setTimeout(() => {
                            if (this._isPlaying) {
                                this._prepareVideo(this._standbyPictureId, this._videoList[nextIndex]);
                            }
                        }, 50);
                    }
                }, 100);
            }
        }

        _onAllFinished() {
            console.log('SeamlessVideo: All videos finished');

            if (this._finishSwitch > 0) {
                $gameSwitches.setValue(this._finishSwitch, true);
            }

            this._isPlaying = false;
            this._finished = true;
            
            // 次のフレームでピクチャを消去（更新サイクル中のエラー防止）
            // タイマーIDを保存して、start()でキャンセルできるようにする
            this._eraseTimeoutId = setTimeout(() => {
                this._allowErase = true;
                $gameScreen.erasePicture(PICTURE_ID_A);
                $gameScreen.erasePicture(PICTURE_ID_B);
                this._allowErase = false;
                this._eraseTimeoutId = null;
            }, 0);
        }

        // 最後の動画をループ再生
        _loopLastVideo() {
            console.log('SeamlessVideo: Looping last video');
            
            // インデックスを最後の動画に戻す
            this._currentIndex = this._videoList.length - 1;
            
            // 切り替えフレームを記録
            this._switchFrame = Graphics.frameCount;
            this._skipFinishPictureId = this._activePictureId;
            
            // 動画をリセットして最初から再生
            this._resetVideoSprite(this._activePictureId);
            
            // Spriteの通知フラグもリセット
            this._resetSpriteNotified(this._activePictureId);
            
            // Game_Pictureの終了フラグもリセット
            const picture = $gameScreen.picture(this._activePictureId);
            if (picture) {
                picture._seamlessFinished = false;
            }
        }

        stop() {
            // 前回の消去タイマーをキャンセル
            if (this._eraseTimeoutId) {
                clearTimeout(this._eraseTimeoutId);
                this._eraseTimeoutId = null;
            }
            
            this._isPlaying = false;
            this.reset();
            
            // reset()の後にsetTimeoutを呼ぶ（reset()で_eraseTimeoutIdがnullになるため）
            this._eraseTimeoutId = setTimeout(() => {
                this._allowErase = true;
                $gameScreen.erasePicture(PICTURE_ID_A);
                $gameScreen.erasePicture(PICTURE_ID_B);
                this._allowErase = false;
                this._eraseTimeoutId = null;
            }, 0);
        }

        isPlaying() {
            return this._isPlaying;
        }

        isFinished() {
            return this._finished;
        }

        isSeamlessPicture(pictureId) {
            return this._isPlaying && 
                   (pictureId === PICTURE_ID_A || pictureId === PICTURE_ID_B);
        }

        getActivePictureId() {
            return this._activePictureId;
        }

        // 直接終了検知（Spriteset_Base.updateSeamlessVideoから呼ばれる）
        onVideoFinishDirect(pictureId) {
            if (!this._isPlaying) return;
            if (pictureId !== this._activePictureId) return;
            
            // 切り替え後、新しいアクティブピクチャの最初の終了通知はスキップ
            if (this._skipFinishPictureId === pictureId) {
                console.log(`SeamlessVideo: Skipping finish notification for picture ${pictureId}`);
                this._skipFinishPictureId = null;
                // 次の終了通知を受け取れるようにフラグをリセット
                this._resetSpriteNotified(pictureId);
                return;
            }
            
            // 切り替え後のガード: 動画の長さに基づいて動的に調整
            // 短い動画でもガードが長すぎないようにする
            const video = this._getVideoElement(pictureId);
            let guardFrames = 30; // デフォルト30フレーム（約0.5秒）
            if (video && video.duration > 0) {
                // 動画の30%または30フレームの小さい方をガードとする
                const durationFrames = Math.floor(video.duration * 60);
                guardFrames = Math.min(30, Math.floor(durationFrames * 0.3));
                guardFrames = Math.max(guardFrames, 5); // 最低5フレーム
            }
            
            if (Graphics.frameCount - this._switchFrame < guardFrames) {
                return;
            }

            console.log(`SeamlessVideo: Video finished on picture ${pictureId}`);
            this._onVideoEnded();
        }
        
        // ピクチャIDからHTMLVideoElementを取得
        _getVideoElement(pictureId) {
            const spriteset = SceneManager._scene?._spriteset;
            if (!spriteset || !spriteset._pictureContainer) return null;
            
            const sprite = spriteset._pictureContainer.children.find(
                s => s._pictureId === pictureId
            );
            
            if (sprite && sprite.bitmap && sprite.bitmap._video) {
                return sprite.bitmap._video;
            }
            return null;
        }

        // Sprite_Picture経由で動画をリセットして最初から再生
        _resetVideoSprite(pictureId) {
            const spriteset = SceneManager._scene?._spriteset;
            if (!spriteset || !spriteset._pictureContainer) {
                console.log(`SeamlessVideo: Spriteset not found for picture ${pictureId}`);
                return false;
            }
            
            const sprite = spriteset._pictureContainer.children.find(
                s => s._pictureId === pictureId
            );
            
            if (!sprite) {
                console.log(`SeamlessVideo: Sprite not found for picture ${pictureId}`);
                return false;
            }
            
            if (!sprite.bitmap) {
                console.log(`SeamlessVideo: Bitmap not found for picture ${pictureId}`);
                return false;
            }
            
            if (!sprite.bitmap.isVideo || !sprite.bitmap.isVideo()) {
                console.log(`SeamlessVideo: Bitmap is not video for picture ${pictureId}`);
                return false;
            }
            
            const video = sprite.bitmap._video;
            if (!video) {
                console.log(`SeamlessVideo: Video element not found for picture ${pictureId}`);
                return false;
            }
            
            console.log(`SeamlessVideo: Resetting video on picture ${pictureId}, currentTime=${video.currentTime}, ended=${video.ended}, paused=${video.paused}`);
            // 動画を最初に戻す
            video.currentTime = 0;
            // endedフラグをリセット（Bitmap_Videoの内部フラグ）
            sprite.bitmap._ended = false;
            // 再生開始
            video.play().then(() => {
                console.log(`SeamlessVideo: Video play started on picture ${pictureId}`);
            }).catch(e => {
                console.warn(`SeamlessVideo: Video play error on picture ${pictureId}:`, e);
            });
            return true;
        }

        // Spriteの通知フラグをリセット
        _resetSpriteNotified(pictureId) {
            const spriteset = SceneManager._scene?._spriteset;
            if (!spriteset || !spriteset._pictureContainer) return;
            
            const sprite = spriteset._pictureContainer.children.find(
                s => s._pictureId === pictureId
            );
            
            if (sprite) {
                sprite._seamlessNotified = false;
            }
        }
    }

    // グローバルインスタンス
    const seamlessPlayer = new SeamlessVideoPlayer();
    window._seamlessVideoPlayer = seamlessPlayer;

    // 毎フレーム動画の終了状態をチェック
    const _Spriteset_Base_update = Spriteset_Base.prototype.update;
    Spriteset_Base.prototype.update = function() {
        _Spriteset_Base_update.call(this);
        this.updateSeamlessVideo();
    };

    Spriteset_Base.prototype.updateSeamlessVideo = function() {
        if (!seamlessPlayer.isPlaying()) return;
        
        const pictureId = seamlessPlayer.getActivePictureId();
        if (!pictureId) return;
        
        if (!this._pictureContainer) return;
        
        const sprite = this._pictureContainer.children.find(
            s => s._pictureId === pictureId
        );
        
        if (!sprite || !sprite.bitmap || !sprite.bitmap._video) return;
        
        const video = sprite.bitmap._video;
        
        // HTMLVideoElementのloop属性が有効な場合は終了検知をスキップ
        if (video.loop) {
            return;
        }
        
        const isEnded = video.ended || (video.currentTime >= video.duration - 0.1 && video.duration > 0);
        
        if (isEnded && !sprite._seamlessNotified) {
            sprite._seamlessNotified = true;
            console.log(`SeamlessVideo: Detected video end on picture ${pictureId} (ended=${video.ended}, time=${video.currentTime}/${video.duration})`);
            seamlessPlayer.onVideoFinishDirect(pictureId);
        }
    };

    // Game_Picture.onFinishVideo をフックして動画終了を検知（バックアップ）
    const _Game_Picture_onFinishVideo = Game_Picture.prototype.onFinishVideo;
    Game_Picture.prototype.onFinishVideo = function() {
        _Game_Picture_onFinishVideo.call(this);
        
        // 既に終了処理済みならスキップ
        if (this._seamlessFinished) return;
        
        // このピクチャのIDを取得
        const pictures = $gameScreen._pictures;
        for (let i = 1; i < pictures.length; i++) {
            if (pictures[i] === this) {
                if (seamlessPlayer.isSeamlessPicture(i)) {
                    this._seamlessFinished = true;
                    seamlessPlayer.onVideoFinish(i);
                }
                break;
            }
        }
    };
    
    // showVideo時にフラグをリセット
    const _Game_Picture_showVideo = Game_Picture.prototype.showVideo;
    Game_Picture.prototype.showVideo = function(video) {
        _Game_Picture_showVideo.call(this, video);
        this._seamlessFinished = false;
    };

    // シームレス再生中は自動消去を抑制（手動消去は許可）
    const _Sprite_Picture_eraseVideo = Sprite_Picture.prototype.eraseVideo;
    Sprite_Picture.prototype.eraseVideo = function() {
        // 手動消去が許可されている場合は消去
        if (seamlessPlayer._allowErase) {
            _Sprite_Picture_eraseVideo.call(this);
            return;
        }
        // シームレス再生中のピクチャは自動消去を抑制
        if (seamlessPlayer.isSeamlessPicture(this._pictureId)) {
            return;
        }
        _Sprite_Picture_eraseVideo.call(this);
    };

    // updateVideoにnullガードを追加（erasePicture直後のエラー防止）
    const _Sprite_Picture_updateVideo = Sprite_Picture.prototype.updateVideo;
    Sprite_Picture.prototype.updateVideo = function() {
        if (!this.picture()) {
            return;
        }
        _Sprite_Picture_updateVideo.call(this);
    };

    // updateVideoSpeedにnullガードを追加
    const _Sprite_Picture_updateVideoSpeed = Sprite_Picture.prototype.updateVideoSpeed;
    Sprite_Picture.prototype.updateVideoSpeed = function() {
        if (!this.picture()) return;
        _Sprite_Picture_updateVideoSpeed.call(this);
    };

    // updateVideoPauseにnullガードを追加
    const _Sprite_Picture_updateVideoPause = Sprite_Picture.prototype.updateVideoPause;
    Sprite_Picture.prototype.updateVideoPause = function() {
        if (!this.picture()) return;
        _Sprite_Picture_updateVideoPause.call(this);
    };

    // updateVideoVolumeにnullガードを追加
    const _Sprite_Picture_updateVideoVolume = Sprite_Picture.prototype.updateVideoVolume;
    Sprite_Picture.prototype.updateVideoVolume = function() {
        if (!this.picture()) return;
        _Sprite_Picture_updateVideoVolume.call(this);
    };

    // updateVideoLoopにnullガードを追加
    const _Sprite_Picture_updateVideoLoop = Sprite_Picture.prototype.updateVideoLoop;
    Sprite_Picture.prototype.updateVideoLoop = function() {
        if (!this.picture()) return;
        _Sprite_Picture_updateVideoLoop.call(this);
    };

    // プラグインコマンド
    PluginManagerEx.registerCommand(script, 'SEAMLESS_START', args => {
        seamlessPlayer.start(args);
    });

    PluginManagerEx.registerCommand(script, 'SEAMLESS_WAIT', function(args) {
        this.setWaitMode('seamlessVideo');
    });

    PluginManagerEx.registerCommand(script, 'SEAMLESS_STOP', args => {
        seamlessPlayer.stop();
    });

    // ウェイトモード
    const _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === 'seamlessVideo') {
            if (!seamlessPlayer.isPlaying()) {
                this._waitMode = '';
                return false;
            }
            return true;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    // シーン遷移時にリセット
    const _Scene_Base_terminate = Scene_Base.prototype.terminate;
    Scene_Base.prototype.terminate = function() {
        seamlessPlayer.stop();
        _Scene_Base_terminate.call(this);
    };

})();
