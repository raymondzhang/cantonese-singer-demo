// 粤语歌曲数据库
export interface Song {
  id: string;
  title: string;
  artist: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  lyrics: LyricLine[];
  scene: {
    title: string;
    phrases: {cantonese: string; jyutping: string; mandarin: string}[];
  };
  // 可选：外部音频URL，如果没有则使用语音合成
  audioUrl?: string;
}

export interface LyricLine {
  cantonese: string;
  jyutping: string;
  mandarin: string;
  startTime: number;
  duration: number; // 该句歌词持续时间（秒）
}

export const songs: Song[] = [
  {
    id: '1',
    title: '喜欢你',
    artist: 'Beyond',
    difficulty: 'beginner',
    lyrics: [
      { cantonese: '喜欢你', jyutping: 'hei2 fun1 nei5', mandarin: '喜欢你', startTime: 0, duration: 2 },
      { cantonese: '那双眼动人', jyutping: 'naa5 soeng1 ngaan5 dung6 jan4', mandarin: '那双眼动人', startTime: 2, duration: 2.5 },
      { cantonese: '笑声更迷人', jyutping: 'siu3 sing1 gang13 mai4 jan4', mandarin: '笑声更迷人', startTime: 4.5, duration: 2.5 },
      { cantonese: '愿再可', jyutping: 'jyun6 zoi3 ho2', mandarin: '愿再可', startTime: 7, duration: 2 },
      { cantonese: '轻抚你', jyutping: 'heng1 fu2 nei5', mandarin: '轻抚你', startTime: 9, duration: 2 },
      { cantonese: '那可爱面容', jyutping: 'naa5 ho2 oi3 min6 jung4', mandarin: '那可爱面容', startTime: 11, duration: 3 },
      { cantonese: '挽手说梦话', jyutping: 'waan5 sau2 syut3 mung6 waa6', mandarin: '挽手说梦话', startTime: 14, duration: 3 },
      { cantonese: '像昨天你共我', jyutping: 'zoeng6 zok3 tin1 nei5 gung6 ngo5', mandarin: '像昨天你共我', startTime: 17, duration: 3 },
    ],
    scene: {
      title: '表白场景',
      phrases: [
        { cantonese: '我钟意你', jyutping: 'ngo5 zung1 ji3 nei5', mandarin: '我喜欢你' },
        { cantonese: '你好靓', jyutping: 'nei5 hou2 leng3', mandarin: '你好漂亮' },
        { cantonese: '我哋一齐啦', jyutping: 'ngo5 dei6 jat1 cai4 laa1', mandarin: '我们在一起吧' },
        { cantonese: '你做我女朋友啦', jyutping: 'nei5 zou6 ngo5 neoi5 pang4 jau5 laa1', mandarin: '你做我女朋友吧' },
        { cantonese: '我好中意你呀', jyutping: 'ngo5 hou2 zung1 ji3 nei5 aa3', mandarin: '我好喜欢你呀' },
      ]
    }
  },
  {
    id: '2',
    title: '富士山下',
    artist: '陈奕迅',
    difficulty: 'intermediate',
    lyrics: [
      { cantonese: '拦路雨偏似雪花', jyutping: 'laan4 lou6 jyu5 pin1 ci5 syut3 faa1', mandarin: '拦路雨偏似雪花', startTime: 0, duration: 3 },
      { cantonese: '饮泣的你冻吗', jyutping: 'jam2 jap1 dik1 nei5 dung3 maa3', mandarin: '饮泣的你冻吗', startTime: 3, duration: 3 },
      { cantonese: '这风褛我给你', jyutping: 'ze2 fung1 lau3 ngo5 kap1 nei5', mandarin: '这风褛我给你', startTime: 6, duration: 3 },
      { cantonese: '磨到有襟花', jyutping: 'mo4 dou3 jau5 kam1 faa1', mandarin: '磨到有襟花', startTime: 9, duration: 3 },
      { cantonese: '连调了职也不怕', jyutping: 'lin4 tiu4 liu5 zik1 jaa3 bat1 paa3', mandarin: '连调了职也不怕', startTime: 12, duration: 3 },
      { cantonese: '怎么始终牵挂', jyutping: 'zam2 mo1 ci2 zung1 hin1 gwaa3', mandarin: '怎么始终牵挂', startTime: 15, duration: 3 },
    ],
    scene: {
      title: '告别/分手场景',
      phrases: [
        { cantonese: '我好挂住你', jyutping: 'ngo5 hou2 gwaa3 zyu6 nei5', mandarin: '我很想你' },
        { cantonese: '你要保重', jyutping: 'nei5 jiu3 bou2 zung6', mandarin: '你要保重' },
        { cantonese: '我哋分开啦', jyutping: 'ngo5 dei6 fan1 hoi1 laa1', mandarin: '我们分手了' },
        { cantonese: '再见啦', jyutping: 'zoi3 gin3 laa1', mandarin: '再见啦' },
        { cantonese: '以后照顾自己', jyutping: 'ji5 hau6 ziu3 gu3 zi6 gei2', mandarin: '以后照顾自己' },
      ]
    }
  },
  {
    id: '3',
    title: '海阔天空',
    artist: 'Beyond',
    difficulty: 'intermediate',
    lyrics: [
      { cantonese: '今天我', jyutping: 'gam1 tin1 ngo5', mandarin: '今天我', startTime: 0, duration: 2 },
      { cantonese: '寒夜里看雪飘过', jyutping: 'hon4 je6 leoi5 hon3 syut3 piu1 gwo3', mandarin: '寒夜里看雪飘过', startTime: 2, duration: 3 },
      { cantonese: '怀着冷却了的心窝', jyutping: 'waai4 zoek6 laang5 koek3 liu5 dik1 sam1 wo1', mandarin: '怀着冷却了的心窝', startTime: 5, duration: 3 },
      { cantonese: '飘远方', jyutping: 'piu1 jyun5 fong1', mandarin: '飘远方', startTime: 8, duration: 3 },
      { cantonese: '风雨里追赶', jyutping: 'fung1 jyu5 leoi5 zeoi1 gon2', mandarin: '风雨里追赶', startTime: 11, duration: 3 },
      { cantonese: '雾里分不清影踪', jyutping: 'mou6 leoi5 fan1 bat1 cing1 jing2 zung1', mandarin: '雾里分不清影踪', startTime: 14, duration: 3 },
    ],
    scene: {
      title: '理想/奋斗场景',
      phrases: [
        { cantonese: '我唔会放弃', jyutping: 'ngo5 m4 wui5 fong3 hei3', mandarin: '我不会放弃' },
        { cantonese: '你嘅梦想係咩', jyutping: 'nei5 ge3 mung6 soeng2 hai6 me1', mandarin: '你的梦想是什么' },
        { cantonese: '一齐加油', jyutping: 'jat1 cai4 gaa1 jau2', mandarin: '一起加油' },
        { cantonese: '坚持到底', jyutping: 'gin1 ci4 dou3 dai2', mandarin: '坚持到底' },
        { cantonese: '我哋一定得', jyutping: 'ngo5 dei6 jat1 ding6 dak1', mandarin: '我们一定行' },
      ]
    }
  }
];
