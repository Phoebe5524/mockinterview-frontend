# AI Mock Interview Frontend

AI 模拟面试前端项目，基于 React + Vite + TypeScript + TailwindCSS 构建。

当前版本支持候选人登录、摄像头/麦克风权限申请、AI 虚拟面试官提问、上传题库文档识别面试问题、录音、上传音频、后端转写、面试分析评分展示。

## 功能概览

- 候选人姓名登录
- 可选周日访问校验
- 摄像头和麦克风权限申请
- 候选人摄像头小窗预览
- AI 虚拟面试官卡片
- 浏览器语音朗读提示
- 默认面试题流程
- 上传 `.docx` / `.txt` / `.md` 文档并识别面试问题
- 使用上传文档中的问题进行面试提问
- MediaRecorder 录制面试音频
- 面试结束后上传完整音频到后端
- 后端异步转写和分析
- 展示完整 transcript
- 展示分析结果中的 `score` 和 `summary`

## 技术栈

- React 18
- Vite
- TypeScript
- TailwindCSS
- React Router
- Zustand
- Framer Motion

## 本地启动

### 1. 安装依赖

```bash
npm install
```

### 2. 创建环境变量文件

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

`.env` 示例：

```env
VITE_API_BASE_URL=http://8.216.36.217:5050
VITE_INTERVIEW_DURATION_MINUTES=60
VITE_ENABLE_SUNDAY_CHECK=false
```

说明：

- `VITE_API_BASE_URL`：后端 API 地址
- `VITE_INTERVIEW_DURATION_MINUTES`：面试倒计时时长，单位分钟
- `VITE_ENABLE_SUNDAY_CHECK`：是否启用周日校验
  - `true`：只有周日可以进入面试
  - `false`：关闭周日校验，方便开发和演示

修改 `.env` 后需要重启 dev server。

### 3. 启动开发服务

```bash
npm run dev
```

默认访问：

```txt
http://localhost:5173
```

如果端口被占用，Vite 会自动换到下一个可用端口。

## 构建

```bash
npm run build
```

构建产物在：

```txt
dist/
```

本地预览构建产物：

```bash
npm run preview
```

## 后端依赖

前端依赖后端提供以下接口。

### 文档上传与题目识别

```http
POST /api/documents/upload
Content-Type: multipart/form-data
```

FormData 字段：

- `document`：必填，支持 `.docx` / `.txt` / `.md`
- `title`：可选

前端会读取返回结果中的：

- `document.id`
- `document.title`
- `questions[].prompt`

### 创建面试记录

```http
POST /api/interviews
Content-Type: application/json
```

请求体：

```json
{
  "candidateName": "候选人姓名",
  "questionText": "面试问题文本",
  "referenceText": "参考文本"
}
```

### 上传面试音频

```http
POST /api/interviews/:id/audio
Content-Type: multipart/form-data
```

FormData 字段：

- `audio`：必填，录音文件

### 后端转写

```http
POST /api/interviews/:id/transcribe
Content-Type: application/json
```

请求体：

```json
{
  "providers": ["xunfei"]
}
```

### 查询面试详情

```http
GET /api/interviews/:id
```

前端会轮询该接口，等待状态变为：

- `transcribed`
- `analyzed`
- `failed`

### 分析面试

```http
POST /api/interviews/:id/analyze
Content-Type: application/json
```

请求体：

```json
{
  "scoringProvider": "openai"
}
```

前端当前只展示分析结果中的：

- `score`
- `summary`

## 使用流程

1. 打开前端页面
2. 输入候选人姓名
3. 可选：上传面试题文档
4. 点击进入面试
5. 允许浏览器使用摄像头和麦克风
6. 点击开始面试
7. AI 面试官逐题提问
8. 候选人回答问题
9. 点击下一题或结束面试
10. 面试结束后自动上传音频
11. 等待后端转写和分析
12. 页面展示 transcript、score、summary

## 题库说明

如果没有上传文档，系统会使用默认题库：

```txt
src/constants/questions.ts
```

如果上传了文档，前端会把后端识别出的 `questions[].prompt` 存到 localStorage，并在面试中优先使用这些问题。

清除已上传题库：

- 回到登录页
- 在“面试题文档”区域点击“清除”

## 语音提示说明

项目使用浏览器内置 Web Speech API：

```ts
window.speechSynthesis
```

实际声音质量取决于用户系统和浏览器已安装的语音包。代码会优先选择中文女声和更自然的 voice，但如果系统没有高质量中文语音，听起来仍可能比较机械。

如果需要更自然的虚拟人声，建议后续接入后端 TTS 服务，不要把第三方 TTS API Key 放在前端。

## 虚拟面试官说明

当前默认使用前端 2D 机器人面试官，不依赖远程图片或第三方 avatar API。

项目中保留了 talking-head video 的前端适配层：

```txt
src/services/avatarApi.ts
src/components/Avatar/AvatarVideoPlayer.tsx
```

但默认未开启，因为后端目前需要先实现：

```http
POST /api/avatar/generate
```

如果后续后端支持该接口，可以在页面逻辑中重新启用 video avatar。

## 部署

推荐使用 Vercel 部署。

### 1. 推送到 GitHub

```bash
git init
git add .
git commit -m "initial frontend"
git branch -M main
git remote add origin https://github.com/your-name/your-repo.git
git push -u origin main
```

### 2. Vercel 导入项目

配置：

- Framework Preset：Vite
- Build Command：`npm run build`
- Output Directory：`dist`

### 3. 配置环境变量

在 Vercel 项目设置中添加：

```env
VITE_API_BASE_URL=http://8.216.36.217:5050
VITE_INTERVIEW_DURATION_MINUTES=60
VITE_ENABLE_SUNDAY_CHECK=false
```

注意：

- 线上前端如果是 `https://...`，后端最好也提供 HTTPS，否则浏览器可能拦截 HTTP 请求。
- 后端需要配置 CORS，允许你的前端线上域名访问。

## 常见问题

### 修改 `.env` 后为什么没生效？

需要重启：

```bash
npm run dev
```

### 为什么无法进入面试？

检查：

- 是否填写候选人姓名
- `.env` 中是否开启了周日校验
- 如果开启周日校验，当前日期必须是周日

关闭周日校验：

```env
VITE_ENABLE_SUNDAY_CHECK=false
```

### 为什么摄像头或麦克风没有画面？

检查：

- 浏览器是否允许摄像头和麦克风权限
- 系统设置中是否允许浏览器访问摄像头和麦克风
- 是否有其他应用占用了摄像头或麦克风

### 为什么上传题库失败？

检查：

- 文件字段必须是后端支持的 `.docx` / `.txt` / `.md`
- 后端 `/api/documents/upload` 是否可用
- 后端是否配置了上传大小限制

### 为什么语音听起来机械？

浏览器内置 TTS 的声音取决于当前系统可用 voice。可以尝试：

- 使用 Safari 或 Chrome 对比
- 在系统设置中安装更多中文语音
- 后续接入后端 TTS 服务

## 项目结构

```txt
src/
  components/
    Avatar/
    Interview/
    Layout/
  constants/
  hooks/
  pages/
  services/
  stores/
  utils/
```

主要文件：

- `src/pages/LoginPage.tsx`：登录和题库文档上传
- `src/pages/InterviewPage.tsx`：面试主页面
- `src/services/documentApi.ts`：题库文档上传
- `src/services/interviewApi.ts`：面试创建、音频上传、转写、分析
- `src/hooks/useMediaRecorder.ts`：录音
- `src/hooks/useQuestionFlow.ts`：问题流程
- `src/stores/interviewStore.ts`：候选人和题库状态

