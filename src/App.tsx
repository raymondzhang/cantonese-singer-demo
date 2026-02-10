import { useState, useEffect } from 'react';
import { songs, type Song } from './data/songs';
import { Play, Pause, Mic, BookOpen, ChevronLeft, Star, Volume2 } from 'lucide-react';

function App() {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState(0);
  const [showScene, setShowScene] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState<number | null>(null);

  // 模拟播放进度
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPlaying && currentSong) {
      interval = setInterval(() => {
        setCurrentLine((prev) => {
          if (prev < currentSong.lyrics.length - 1) {
            return prev + 1;
          }
          setIsPlaying(false);
          return prev;
        });
      }, 2500); // 每2.5秒一句
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentSong]);

  const handlePlay = () => {
    if (!currentSong) return;
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      setCurrentLine(0);
      setScore(null);
    }
  };

  const handleRecord = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      // 模拟录音评分
      setTimeout(() => {
        setScore(Math.floor(Math.random() * 30) + 70); // 70-100分
        setIsRecording(false);
      }, 3000);
    }
  };

  const reset = () => {
    setCurrentSong(null);
    setIsPlaying(false);
    setCurrentLine(0);
    setScore(null);
    setShowScene(false);
  };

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
        {/* 分数显示 */}
        {score && (
          <div className="mb-6 text-center">
            <div className="inline-flex items-center gap-4 bg-gradient-to-r from-pink-500 to-violet-500 px-8 py-4 rounded-2xl">
              <span className="text-2xl">🎯</span>
              <div>
                <p className="text-sm text-white/80">发音评分</p>
                <p className="text-3xl font-bold">{score}分</p>
              </div>
            </div>
          </div>
        )}

        {/* 歌词区域 */}
        <div className="bg-black/40 backdrop-blur-md rounded-3xl p-8 mb-6 min-h-[400px] flex flex-col items-center justify-center">
          {currentSong.lyrics.map((line, index) => (
            <div
              key={index}
              className={`lyric-line text-center mb-6 cursor-pointer ${
                index === currentLine ? 'active' : index < currentLine ? 'opacity-40' : 'opacity-60'
              }`}
              onClick={() => setCurrentLine(index)}
            >
              <div className="text-3xl md:text-4xl font-bold mb-2">
                {line.cantonese}
              </div>
              <div className="jyutping mb-1">{line.jyutping}</div>
              <div className="text-sm text-gray-400">{line.mandarin}</div>
            </div>
          ))}
        </div>

        {/* 控制按钮 */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={handlePlay}
            className="w-16 h-16 bg-pink-500 hover:bg-pink-600 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg shadow-pink-500/30"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 text-white" />
            ) : (
              <Play className="w-8 h-8 text-white ml-1" />
            )}
          </button>
          
          <button
            onClick={handleRecord}
            className={`record-btn w-16 h-16 rounded-full flex items-center justify-center transition-all hover:scale-110 ${
              isRecording 
                ? 'bg-red-500 recording' 
                : 'bg-violet-500 hover:bg-violet-600'
            }`}
          >
            <Mic className="w-8 h-8 text-white" />
          </button>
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
        <div className="fixed right-0 top-0 h-full w-80 bg-black/90 backdrop-blur-md border-l border-white/10 p-6 overflow-y-auto">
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
              <div key={idx} className="bg-white/10 rounded-xl p-4">
                <p className="text-lg font-bold text-pink-400 mb-1">{phrase.cantonese}</p>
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
