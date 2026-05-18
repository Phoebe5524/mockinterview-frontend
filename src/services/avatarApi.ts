import { apiRequest } from "./apiClient";

type GenerateAvatarVideoResponse = {
  videoUrl: string;
};

function isGenerateAvatarVideoResponse(
  payload: unknown,
): payload is GenerateAvatarVideoResponse {
  return (
    Boolean(payload) &&
    typeof payload === "object" &&
    typeof (payload as { videoUrl?: unknown }).videoUrl === "string" &&
    (payload as { videoUrl: string }).videoUrl.trim().length > 0
  );
}

export async function generateAvatarVideo(scriptText: string) {
  const trimmedScriptText = scriptText.trim();

  if (!trimmedScriptText) {
    throw new Error("没有可生成虚拟人视频的文本。");
  }

  let response: Response;

  try {
    response = await apiRequest("/api/avatar/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        scriptText: trimmedScriptText,
        avatarProvider: "did",
        avatarId: "interviewer",
        voice: "default",
      }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (
      message.includes("Cannot POST /api/avatar/generate") ||
      message.includes("<!DOCTYPE html>") ||
      message.includes("状态码：404")
    ) {
      throw new Error("后端暂未提供 /api/avatar/generate 接口。");
    }

    throw error;
  }

  const payload = (await response.json()) as unknown;

  if (!isGenerateAvatarVideoResponse(payload)) {
    throw new Error("后端未返回有效的虚拟人视频地址。");
  }

  return payload.videoUrl;
}
