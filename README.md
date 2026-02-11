# 🎵 粤语歌姬 - 学粤语唱歌 App

通过学唱粤语歌来学习粤语的 Web 应用。

> 🎉 **纪念版**：本项目全程由 OpenClaw (Kimi Code) 自主开发完成

## ✨ 功能特点

- 🎤 **歌曲学习**：3首经典粤语歌，歌词大字显示 + 粤拼标注
- 🔊 **语音指导**：
  - "跟我说" - 正常语调朗读粤语发音
  - "跟我唱" - 唱歌语调朗读（更高音调）
- 🎙️ **发音评分**：AI 语音评测，多维度评分反馈
  - 音量适中度
  - 发音清晰度
  - 节奏稳定性
  - 时长匹配度
- 💬 **场景学习**：每首歌对应一个口语场景（表白/告别/奋斗）
- 📱 **响应式设计**：支持桌面和移动端

## 🎵 歌曲列表

1. **喜欢你** - Beyond（表白场景）
   - 学习句子：我钟意你、你好靓、我哋一齐啦
2. **富士山下** - 陈奕迅（告别场景）
   - 学习句子：我好挂住你、你要保重、我哋分开啦
3. **海阔天空** - Beyond（奋斗场景）
   - 学习句子：我唔会放弃、一齐加油、坚持到底

## 🚀 在线访问

**GitHub Pages**: https://hazardblue.github.io/cantonese-singer-demo/

## 🛠️ 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

## 📱 技术栈

- **前端框架**: React 18 + TypeScript
- **样式**: Tailwind CSS
- **构建工具**: Vite
- **音频处理**: Web Audio API
- **语音合成**: Web Speech API
- **图标**: Lucide React

## 📝 粤拼标注

使用 [粤语拼音方案 (Jyutping)](https://www.jyutping.org/) 进行发音标注。

例如：
- 喜欢你 = hei2 fun1 nei5
- 我钟意你 = ngo5 zung1 ji3 nei5

## 🎯 发音评分原理

由于主流语音评测 API（科大讯飞、Azure、百度）均不支持粤语发音评测，本项目采用以下方案：

1. **音频特征分析**：分析录音的音量、清晰度、稳定性
2. **时长匹配**：对比录音时长与标准歌词时长的匹配度
3. **综合评分**：多维度加权计算最终得分

未来计划接入 Azure Speech-to-Text 的粤语识别能力，通过文本匹配进一步提升评分准确度。

## 🔮 未来规划

- [x] 基础歌曲学习功能
- [x] 语音朗读与跟唱
- [x] 发音评分系统
- [ ] 更多经典粤语歌曲（目标10-20首）
- [ ] 逐字发音功能
- [ ] 歌词接龙游戏
- [ ] 学习进度保存
- [ ] 发音 PK 排行榜
- [ ] 接入 Azure 粤语语音识别

## 🤝 贡献

欢迎提交 Issue 和 PR！

## 📄 许可

MIT License

---

Made with ❤️ for Cantonese learners

**Development Time**: ~4 hours (OpenClaw fully autonomous)
