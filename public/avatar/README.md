请将 AI 虚拟面试官的人像图片放在这里：

```txt
public/avatar/interviewer.png
```

前端会优先加载 `/avatar/interviewer.png` 作为真实人脸风格的 AI 面试官头像。如果该文件不存在，会尝试读取 `/avatar/interviewer.jpeg`；如果两者都不存在，页面会自动使用内置的职业风格占位形象，不会崩溃。
