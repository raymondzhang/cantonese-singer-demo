// 语音识别服务 - 使用 Azure Speech-to-Text API
// 由于主流语音评测 API 不支持粤语，使用语音识别+文本匹配作为替代方案

// TypeScript 类型声明
interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: { transcript: string };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

export interface RecognitionResult {
  text: string;
  confidence: number;
  duration: number;
}

export interface ScoreResult {
  accuracy: number;      // 准确度 (0-100) - 文本匹配度
  fluency: number;       // 流畅度 (0-100) - 基于音频特征
  completeness: number;  // 完整度 (0-100) - 时长匹配度
  totalScore: number;    // 总分 (0-100)
  recognizedText: string; // 识别出的文本
  feedback: string;      // 反馈建议
}

// 使用 Web Speech API 作为替代方案（浏览器原生支持）
export class BrowserSpeechRecognizer {
  private recognition: SpeechRecognition | null = null;
  private isSupported: boolean;

  constructor() {
    this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  }

  isAvailable(): boolean {
    return this.isSupported;
  }

  // 识别语音（预留接口，实际需要后端支持）
  recognize(_audioBlob: Blob, _language: string = 'zh-HK'): Promise<RecognitionResult> {
    return new Promise((resolve, reject) => {
      if (!this.isSupported) {
        reject(new Error('浏览器不支持语音识别'));
        return;
      }
      
      // 由于 Web Speech API 不直接支持音频文件识别，
      // 这里返回一个模拟结果，实际应该调用 Azure/其他后端 API
      resolve({
        text: '',
        confidence: 0,
        duration: 0
      });
    });
  }

  // 实时语音识别（用于更直接的交互）
  startRealtimeRecognition(
    onResult: (text: string, isFinal: boolean) => void,
    onError: (error: string) => void,
    language: string = 'zh-HK'
  ): void {
    if (!this.isSupported) {
      onError('浏览器不支持语音识别');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.lang = language;
    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      onResult(finalTranscript || interimTranscript, !!finalTranscript);
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      onError(event.error);
    };

    this.recognition.start();
  }

  stopRealtimeRecognition(): void {
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
  }
}

// 文本相似度计算（用于评分）
export function calculateTextSimilarity(text1: string, text2: string): number {
  // 标准化文本
  const normalize = (s: string) => s.replace(/[^\u4e00-\u9fa5]/g, '').trim();
  
  const s1 = normalize(text1);
  const s2 = normalize(text2);
  
  if (s1 === s2) return 100;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  // 计算编辑距离
  const distance = levenshteinDistance(s1, s2);
  const maxLen = Math.max(s1.length, s2.length);
  
  return Math.round((1 - distance / maxLen) * 100);
}

// 编辑距离算法
function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,      // 删除
          dp[i][j - 1] + 1,      // 插入
          dp[i - 1][j - 1] + 1   // 替换
        );
      }
    }
  }
  
  return dp[m][n];
}

// 生成反馈建议
export function generateFeedback(accuracy: number, fluency: number, _completeness: number): string {
  if (accuracy >= 90 && fluency >= 80) {
    return '发音非常标准！声调和语速都很到位。';
  } else if (accuracy >= 80) {
    return '发音不错！注意保持语速的流畅性。';
  } else if (accuracy >= 60) {
    if (fluency < 60) {
      return '发音基本正确，建议多练习，注意语速的连贯性。';
    } else {
      return '发音还可以，部分字音需要纠正，建议多听原唱。';
    }
  } else {
    return '需要多加练习，建议先使用"跟我说"模式逐字学习。';
  }
}

// 评分结果接口
export interface ScoreResult {
  accuracy: number;
  fluency: number;
  completeness: number;
  totalScore: number;
  recognizedText: string;
  feedback: string;
}
