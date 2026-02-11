import { useState, useEffect, useRef, useCallback } from 'react';
import { songs, type Song } from './data/songs';
import { Play, Pause, Mic, BookOpen, ChevronLeft, Star, Volume2, MicOff, Volume1, Music } from 'lucide-react';
import './App.css';

// 语音合成器 - 用于朗读粤语歌词
class SpeechSynthesizer {
  private voices: SpeechSynthesisVoice[] = [];
  private cantoneseVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    this.loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
    }
  }

  private loadVoices() {
    if (!window.speechSynthesis) return;
    
    this.voices = window.speechSynthesis.getVoices();
    
    // 尝试找到粤语语音 (zh-HK)
    this.cantoneseVoice = this.voices.find(v => 
      v.lang === 'zh-HK' || v.lang.startsWith('zh-HK')
    ) || null;
    
    // 如果没有粤语，找普通话 (zh-CN)
    if (!this.cantoneseVoice) {
      this.cantoneseVoice = this.voices.find(v => 
        v.lang === 'zh-CN' || v.lang.startsWith('zh-CN')
      ) || null;
    }
    
    // 最后找任何中文语音
    if (!this.cantoneseVoice) {
      this.cantoneseVoice = this.voices.find(v => 
        v.lang.startsWith('zh')
      ) || null;
    }
    
    console.log('可用语音:', this.voices.map(v => `${v.name}(${v.lang})`).join(', '));
    if (this.cantoneseVoice) {
      console.log('选择语音:', this.cantoneseVoice.name, this.cantoneseVoice.lang);
    }
  }

  // 朗读文本 - "跟我说"模式
  speak(text: string, rate: number = 0.85): Promise<void> {
    return this.synthesize(text, { rate, pitch: 1, style: 'speak' });
  }

  // 唱歌模式 - "跟我唱"模式
  sing(text: string): Promise<void> {
    // 使用更高的音调和更有节奏感的速度来模拟唱歌
    return this.synthesize(text, { rate: 1.1, pitch: 1.3, style: 'sing' });
  }

  // 底层合成方法
  private synthesize(
    text: string, 
    options: { rate: number; pitch: number; style: 'speak' | 'sing' }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!window.speechSynthesis) {
        reject(new Error('浏览器不支持语音合成'));
        return;
      }

      // 取消之前的语音
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.rate;
      utterance.pitch = options.pitch;
      utterance.volume = 1;
      
      if (this.cantoneseVoice) {
        utterance.voice = this.cantoneseVoice;
        utterance.lang = this.cantoneseVoice.lang;
      } else {
        utterance.lang = 'zh-HK';
      }

      utterance.onend = () => resolve();
      
      utterance.onerror = (e) => {
        if (e.error === 'canceled' || e.error === 'interrupted') {
          resolve();
        } else {
          console.error('语音合成错误:', e);
          reject(e);
        }
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  stop(): void {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  isReady(): boolean {
    return !!window.speechSynthesis && this.voices.length > 0;
  }
}

// 音频播放器类 - 使用 Web Audio API 生成节拍和提示音
class AudioPlayer {
  private audioContext: AudioContext | null = null;

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    // 如果 context 被挂起（浏览器自动播放策略），尝试恢复
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  // 播放节拍声
  playBeat(frequency: number = 440, duration: number = 0.1, volume: number = 0.3): void {
    try {
      const ctx = this.getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.value = frequency;
      osc.type = 'sine';
      
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      osc.start(now);
      osc.stop(now + duration);
    } catch (e) {
      console.error('播放失败:', e);
    }
  }

  // 播放开始提示音
  playStart(): void {
    this.playBeat(523.25, 0.15, 0.4); // C5
    setTimeout(() => this.playBeat(659.25, 0.15, 0.4), 150); // E5
  }

  // 播放结束提示音
  playEnd(): void {
    this.playBeat(659.25, 0.1, 0.3); // E5
    setTimeout(() => this.playBeat(523.25, 0.2, 0.3), 100); // C5
  }

  // 播放"叮"提示音（用于歌词切换）
  playTick(): void {
    this.playBeat(880, 0.05, 0.2); // A5
  }

  // 公共方法，用于外部调用
  beep(frequency: number = 800, duration: number = 0.1): void {
    this.playBeat(frequency, duration, 0.3);
  }

  stop(): void {
    // Web Audio API 不需要显式停止，声音会自动结束
  }
}

// 录音管理器类
class RecorderManager {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private audioData: Float32Array = new Float32Array(0);
  private recordingStartTime: number = 0;

  async startRecording(onVolumeChange?: (volume: number) => void): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      this.mediaRecorder = new MediaRecorder(this.stream);
      this.audioChunks = [];
      this.recordingStartTime = Date.now();

      // 设置音频分析
      this.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      this.microphone.connect(this.analyser);

      // 收集音频数据用于分析
      const bufferLength = this.analyser.frequencyBinCount;
      this.audioData = new Float32Array(bufferLength);

      // 音量监测
      const volumeInterval = setInterval(() => {
        if (!this.analyser || !this.mediaRecorder || this.mediaRecorder.state !== 'recording') {
          clearInterval(volumeInterval);
          return;
        }
        
        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(dataArray);
        
        // 计算平均音量
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const normalizedVolume = Math.min(average / 128, 1);
        
        onVolumeChange?.(normalizedVolume);
      }, 50);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.start(100);

    } catch (error) {
      console.error('录音启动失败:', error);
      throw error;
    }
  }

  stopRecording(): Promise<{ blob: Blob; duration: number; audioData: Float32Array }> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder || !this.stream) {
        reject(new Error('录音未开始'));
        return;
      }

      const recordDuration = (Date.now() - this.recordingStartTime) / 1000;

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        
        // 清理资源
        this.stream?.getTracks().forEach(track => track.stop());
        if (this.audioContext?.state !== 'closed') {
          this.audioContext?.close();
        }
        this.microphone = null;
        this.analyser = null;

        resolve({ blob, duration: recordDuration, audioData: this.audioData });
      };

      this.mediaRecorder.stop();
    });
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}

// 音频分析器 - 分析音频特征
function analyzeAudioFeatures(blob: Blob, _duration: number): Promise<{ volume: number; clarity: number; stability: number }> {
  return new Promise((resolve) => {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        const data = audioBuffer.getChannelData(0);
        
        // 计算音量（RMS）
        let sum = 0;
        let peak = 0;
        let zeroCrossings = 0;
        let prevSample = 0;
        
        for (let i = 0; i < data.length; i++) {
          const sample = Math.abs(data[i]);
          sum += sample * sample;
          peak = Math.max(peak, sample);
          
          // 计算过零率（用于评估音频稳定性）
          if ((prevSample > 0 && data[i] < 0) || (prevSample < 0 && data[i] > 0)) {
            zeroCrossings++;
          }
          prevSample = data[i];
        }
        
        const rms = Math.sqrt(sum / data.length);
        const volume = Math.min(rms * 5, 1);
        
        // 计算清晰度（峰值与平均值的比率）
        const clarity = peak > 0 ? Math.min(peak / (rms + 0.001), 1) : 0;
        
        // 计算稳定性（基于过零率的合理性）
        const expectedCrossings = data.length / audioBuffer.sampleRate * 500; // 假设平均频率500Hz
        const stability = Math.max(0, 1 - Math.abs(zeroCrossings - expectedCrossings) / expectedCrossings);
        
        await audioContext.close();
        resolve({ volume, clarity, stability });
      } catch {
        resolve({ volume: 0.5, clarity: 0.5, stability: 0.5 });
      }
    };
    
    reader.readAsArrayBuffer(blob);
  });
}

// 导入语音识别服务（预留，用于后续接入）
// import { calculateTextSimilarity, generateFeedback } from './services/speechRecognition';

function App() {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState(0);
  const [showScene, setShowScene] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [recordingVolume, setRecordingVolume] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [countdown, setCountdown] = useState<number | null>(null);

  const audioPlayerRef = useRef(new AudioPlayer());
  const speechSynthesizerRef = useRef(new SpeechSynthesizer());
  const recorderRef = useRef(new RecorderManager());
  const playTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeLine, setActiveLine] = useState<{ index: number; mode: 'speak' | 'sing' } | null>(null);

  // 检查麦克风权限
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as PermissionName }).then((result) => {
        setPermissionStatus(result.state as 'prompt' | 'granted' | 'denied');
        result.addEventListener('change', () => {
          setPermissionStatus(result.state as 'prompt' | 'granted' | 'denied');
        });
      }).catch(() => {});
    }
  }, []);

  // 播放节拍和歌词提示
  const playLine = useCallback((lineIndex: number) => {
    if (!currentSong) return;
    
    const line = currentSong.lyrics[lineIndex];
    if (!line) return;

    // 播放切换提示音
    audioPlayerRef.current.playTick();
  }, [currentSong]);

  // 朗读/唱单句歌词
  const playLineAudio = async (lineIndex: number, mode: 'speak' | 'sing', e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!currentSong) return;
    
    const line = currentSong.lyrics[lineIndex];
    if (!line) return;

    // 停止其他声音
    speechSynthesizerRef.current.stop();
    
    setActiveLine({ index: lineIndex, mode });
    try {
      if (mode === 'sing') {
        await speechSynthesizerRef.current.sing(line.cantonese);
      } else {
        await speechSynthesizerRef.current.speak(line.cantonese, 0.85);
      }
    } catch (err) {
      console.error(mode === 'sing' ? '唱歌失败:' : '朗读失败:', err);
    } finally {
      setActiveLine(null);
    }
  };

  // 处理播放/暂停
  const handlePlay = async () => {
    if (!currentSong) return;
    
    // 用户交互唤醒音频上下文
    audioPlayerRef.current.playTick();
    
    if (isPlaying) {
      // 暂停
      setIsPlaying(false);
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      audioPlayerRef.current.playEnd();
    } else {
      // 开始播放
      setIsPlaying(true);
      setScore(null);
      
      const startLine = currentLine >= currentSong.lyrics.length ? 0 : currentLine;
      if (currentLine >= currentSong.lyrics.length) {
        setCurrentLine(0);
      }

      // 播放开始提示
      audioPlayerRef.current.playStart();
      
      // 延迟后开始播放序列
      setTimeout(() => {
        if (!isPlaying) return; // 如果已经停止则不继续
        playSequence(startLine);
      }, 400);
    }
  };

  // 顺序播放歌词
  const playSequence = useCallback((lineIdx: number) => {
    if (!currentSong) return;
    
    setCurrentLine(lineIdx);
    playLine(lineIdx);
    
    const line = currentSong.lyrics[lineIdx];
    const delay = (line.duration + 0.5) * 1000;
    
    playTimeoutRef.current = setTimeout(() => {
      if (lineIdx < currentSong.lyrics.length - 1) {
        playSequence(lineIdx + 1);
      } else {
        setIsPlaying(false);
        audioPlayerRef.current.playEnd();
      }
    }, delay);
  }, [currentSong, playLine]);

  // 处理录音
  const handleRecord = async () => {
    if (isRecording) {
      // 停止录音
      try {
        const { blob, duration } = await recorderRef.current.stopRecording();
        setIsRecording(false);
        setRecordingVolume(0);
        
        // 分析录音并评分
        const targetDuration = currentSong ? currentSong.lyrics[currentLine]?.duration || 2 : 2;
        const durationScore = Math.max(0, 1 - Math.abs(duration - targetDuration) / targetDuration);
        
        // 分析音频特征
        const { volume, clarity, stability } = await analyzeAudioFeatures(blob, duration);
        
        // 综合评分算法
        // 音量适中 (20%)、清晰度 (30%)、稳定性 (20%)、时长匹配 (30%)
        const volumeScore = volume > 0.1 && volume < 0.9 ? 1 : volume * 0.8; // 避免过大或过小
        const fluencyScore = clarity * 0.6 + stability * 0.4;
        
        const finalScore = Math.round(
          (volumeScore * 0.2 + fluencyScore * 0.5 + durationScore * 0.3) * 100
        );
        
        // 确保分数在合理范围
        const clampedScore = Math.min(Math.max(finalScore, 50), 100);
        setScore(clampedScore);
        
        audioPlayerRef.current.beep(1000, 0.1);
        
      } catch (err) {
        console.error('停止录音失败:', err);
        setError('停止录音失败，请重试');
      }
    } else {
      // 开始录音
      if (permissionStatus === 'denied') {
        setError('需要麦克风权限才能录音，请在浏览器设置中允许');
        return;
      }
      
      try {
        setError(null);
        setScore(null);
        
        // 倒计时
        setCountdown(3);
        for (let i = 3; i > 0; i--) {
          setCountdown(i);
          audioPlayerRef.current.beep(800, 0.1);
          await new Promise(r => setTimeout(r, 1000));
        }
        setCountdown(null);
        
        await recorderRef.current.startRecording((volume) => {
          setRecordingVolume(volume);
        });
        
        setIsRecording(true);
        audioPlayerRef.current.beep(1200, 0.2);
        
        // 自动停止录音（最长10秒）
        setTimeout(() => {
          if (recorderRef.current.isRecording()) {
            handleRecord();
          }
        }, 10000);
        
      } catch (err) {
        console.error('录音失败:', err);
        setError('无法访问麦克风，请确保已授权并连接了麦克风设备');
        setCountdown(null);
      }
    }
  };

  // 重置
  const reset = () => {
    setIsPlaying(false);
    setIsRecording(false);
    
    if (playTimeoutRef.current) {
      clearTimeout(playTimeoutRef.current);
      playTimeoutRef.current = null;
    }
    
    if (recorderRef.current.isRecording()) {
      recorderRef.current.stopRecording().catch(() => {});
    }
    
    setCurrentSong(null);
    setCurrentLine(0);
    setScore(null);
    setRecordingVolume(0);
    setError(null);
    setCountdown(null);
  };

  // 点击歌词行
  const handleLineClick = (index: number) => {
    setCurrentLine(index);
    if (isPlaying) {
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
      }
      audioPlayerRef.current.playTick();
    }
  };

  // 清理
  useEffect(() => {
    return () => {
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
      }
      if (recorderRef.current.isRecording()) {
        recorderRef.current.stopRecording().catch(() => {});
      }
    };
  }, []);

  // 选择歌曲界面
  if (!currentSong) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-6">
        <div className="max-w-4xl mx-auto">
          <header className="text-center mb-12">
            <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent">
              🎵 粤语歌姬
            </h1>
            <p className="text-gray-400 text-lg">唱好粤语歌，说好广东话</p>
            <div className="mt-4 p-4 bg-white/10 rounded-xl text-sm text-gray-300 max-w-2xl mx-auto">
              <p className="mb-2">📢 <strong>使用说明：</strong></p>
              <ul className="text-left space-y-1 text-gray-400">
                <li>• 🔊 <strong>跟我说</strong>：用正常语调朗读粤语发音</li>
                <li>• 🎵 <strong>跟我唱</strong>：用唱歌语调朗读（更高的音调）</li>
                <li>• ▶️ <strong>播放</strong>：播放节拍提示，跟着节奏唱完整首歌</li>
                <li>• 🎤 <strong>麦克风</strong>：录制你的发音并获得评分</li>
              </ul>
            </div>
          </header>

          <div className="grid md:grid-cols-3 gap-6">
            {songs.map((song) => (
              <div
                key={song.id}
                onClick={() => setCurrentSong(song)}
                className="bg-white/10 backdrop-blur-md rounded-2xl p-6 cursor-pointer hover:bg-white/20 transition-all hover:scale-105 border border-white/10"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    song.difficulty === 'beginner' ? 'bg-green-500/20 text-green-400' :
                    song.difficulty === 'intermediate' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {song.difficulty === 'beginner' ? '入门' : song.difficulty === 'intermediate' ? '进阶' : '高级'}
                  </span>
                  <Star className="w-5 h-5 text-yellow-400" />
                </div>
                <h3 className="text-xl font-bold mb-2">{song.title}</h3>
                <p className="text-gray-400">{song.artist}</p>
                <div className="mt-4 flex items-center text-sm text-gray-500">
                  <Volume2 className="w-4 h-4 mr-2" />
                  <span>{song.lyrics.length} 句歌词</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 px-6 py-3 rounded-full">
              <span className="text-2xl">🎤</span>
              <span className="text-gray-300">选择一首歌开始学习</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 学习界面
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={reset}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>返回</span>
          </button>
          <div className="text-center">
            <h2 className="text-xl font-bold">{currentSong.title}</h2>
            <p className="text-sm text-gray-400">{currentSong.artist}</p>
          </div>
          <button
            onClick={() => setShowScene(!showScene)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showScene ? 'bg-pink-500 text-white' : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>场景</span>
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6">
        {/* 倒计时 */}
        {countdown !== null && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 backdrop-blur-sm">
            <div className="text-8xl font-bold text-pink-500 animate-pulse">
              {countdown}
            </div>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-center">
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {/* 分数显示 */}
        {score !== null && (
          <div className="mb-6 text-center animate-in fade-in slide-in-from-top-4">
            <div className={`inline-flex items-center gap-4 px-8 py-4 rounded-2xl ${
              score >= 90 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
              score >= 75 ? 'bg-gradient-to-r from-pink-500 to-violet-500' :
              'bg-gradient-to-r from-orange-500 to-red-500'
            }`}>
              <span className="text-2xl">{score >= 90 ? '🏆' : score >= 75 ? '🎯' : '💪'}</span>
              <div>
                <p className="text-sm text-white/80">发音评分</p>
                <p className="text-3xl font-bold">{score}分</p>
              </div>
            </div>
            <p className="text-gray-400 mt-2 text-sm">
              {score >= 90 ? '太棒了！发音非常标准！' :
               score >= 75 ? '不错哦，继续加油！' :
               score >= 60 ? '还可以，再练习一下！' : '再试一次吧！'}
            </p>
          </div>
        )}

        {/* 录音音量可视化 */}
        {isRecording && (
          <div className="mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-4 h-4 rounded-full bg-red-500 animate-pulse" />
              <span className="text-red-400 text-sm">正在录音...</span>
            </div>
            <div className="h-8 bg-white/10 rounded-full overflow-hidden flex items-center justify-center">
              <div 
                className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 transition-all duration-100"
                style={{ width: `${recordingVolume * 100}%` }}
              />
            </div>
            <p className="text-center text-xs text-gray-500 mt-1">
              请朗读：「{currentSong.lyrics[currentLine]?.cantonese}」
            </p>
          </div>
        )}

        {/* 歌词区域 */}
        <div className="bg-black/40 backdrop-blur-md rounded-3xl p-8 mb-6 min-h-[400px] flex flex-col items-center justify-center">
          {currentSong.lyrics.map((line, index) => (
            <div
              key={index}
              className={`lyric-line w-full max-w-2xl mb-6 cursor-pointer transition-all duration-300 ${
                index === currentLine ? 'active scale-105' : 
                index < currentLine ? 'opacity-40' : 'opacity-60'
              }`}
              onClick={() => handleLineClick(index)}
            >
              <div className="flex items-start gap-3">
                {/* 按钮组 */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  {/* 跟我说按钮 */}
                  <button
                    onClick={(e) => playLineAudio(index, 'speak', e)}
                    disabled={activeLine?.index === index}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 ${
                      activeLine?.index === index && activeLine?.mode === 'speak'
                        ? 'bg-green-500 animate-pulse' 
                        : 'bg-white/20 hover:bg-white/30'
                    }`}
                    title="跟我说"
                  >
                    {activeLine?.index === index && activeLine?.mode === 'speak' ? (
                      <Volume2 className="w-5 h-5 text-white" />
                    ) : (
                      <Volume1 className="w-5 h-5 text-white" />
                    )}
                  </button>
                  
                  {/* 跟我唱按钮 */}
                  <button
                    onClick={(e) => playLineAudio(index, 'sing', e)}
                    disabled={activeLine?.index === index}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 ${
                      activeLine?.index === index && activeLine?.mode === 'sing'
                        ? 'bg-pink-500 animate-pulse' 
                        : 'bg-pink-500/30 hover:bg-pink-500/50'
                    }`}
                    title="跟我唱"
                  >
                    {activeLine?.index === index && activeLine?.mode === 'sing' ? (
                      <Music className="w-5 h-5 text-white animate-bounce" />
                    ) : (
                      <Music className="w-5 h-5 text-white" />
                    )}
                  </button>
                </div>
                
                {/* 歌词内容 */}
                <div className="flex-1 text-center pt-2">
                  <div className={`text-2xl md:text-3xl font-bold mb-2 ${
                    index === currentLine ? 'text-pink-400' : ''
                  }`}>
                    {index === currentLine && isPlaying && (
                      <span className="inline-block w-2 h-2 bg-pink-500 rounded-full mr-2 animate-pulse" />
                    )}
                    {line.cantonese}
                  </div>
                  <div className="jyutping text-violet-300 mb-1 text-sm">{line.jyutping}</div>
                </div>
                
                {/* 占位，保持对称 */}
                <div className="flex-shrink-0 w-16" />
              </div>
            </div>
          ))}
        </div>

        {/* 控制按钮 */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={handlePlay}
            disabled={isRecording}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
              isPlaying 
                ? 'bg-pink-600 hover:bg-pink-700 shadow-pink-500/30' 
                : 'bg-pink-500 hover:bg-pink-600 shadow-pink-500/30'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 text-white" />
            ) : (
              <Play className="w-8 h-8 text-white ml-1" />
            )}
          </button>
          
          <button
            onClick={handleRecord}
            disabled={isPlaying}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
              isRecording 
                ? 'bg-red-500 animate-pulse shadow-red-500/30' 
                : 'bg-violet-500 hover:bg-violet-600 shadow-violet-500/30'
            }`}
          >
            {isRecording ? (
              <MicOff className="w-8 h-8 text-white" />
            ) : (
              <Mic className="w-8 h-8 text-white" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-500">
          <span>点击</span>
          <Play className="w-4 h-4 inline" />
          <span>跟随节拍</span>
          <span className="mx-2">|</span>
          <span>点击</span>
          <Mic className="w-4 h-4 inline" />
          <span>录发音</span>
        </div>

        {/* 进度条 */}
        <div className="mt-6">
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-violet-500 transition-all duration-500"
              style={{ width: `${((currentLine + 1) / currentSong.lyrics.length) * 100}%` }}
            />
          </div>
          <p className="text-center text-sm text-gray-400 mt-2">
            {currentLine + 1} / {currentSong.lyrics.length}
          </p>
        </div>
      </div>

      {/* 口语场景侧边栏 */}
      {showScene && (
        <div className="fixed right-0 top-0 h-full w-80 bg-black/90 backdrop-blur-md border-l border-white/10 p-6 overflow-y-auto z-50">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">💬 {currentSong.scene.title}</h3>
            <button
              onClick={() => setShowScene(false)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-4">
            {currentSong.scene.phrases.map((phrase, idx) => (
              <div key={idx} className="bg-white/10 rounded-xl p-4 hover:bg-white/15 transition-colors">
                <p className="text-lg font-bold text-pink-400 mb-1">{phrase.cantonese}</p>
                <p className="jyutping text-violet-300 text-sm mb-1">{phrase.jyutping}</p>
                <p className="text-sm text-gray-400">{phrase.mandarin}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 p-4 bg-gradient-to-r from-pink-500/20 to-violet-500/20 rounded-xl">
            <p className="text-sm text-gray-300">
              💡 <strong>学习技巧：</strong>学完这首歌后，试着用这些句子跟朋友对话练习！
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
