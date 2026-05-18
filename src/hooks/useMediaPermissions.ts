import { useCallback, useEffect, useRef, useState } from "react";

type PermissionStatus = "idle" | "requesting" | "granted" | "error";

type PermissionState = {
  status: PermissionStatus;
  errorMessage: string;
};

function getMediaErrorMessage(error: unknown) {
  if (!(error instanceof DOMException)) {
    return "摄像头和麦克风权限申请失败，请检查浏览器设置后重试。";
  }

  if (error.name === "NotAllowedError" || error.name === "SecurityError") {
    return "需要允许摄像头和麦克风权限后才能开始面试。";
  }

  if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
    return "未检测到可用的摄像头或麦克风，请连接设备后重试。";
  }

  if (error.name === "NotReadableError" || error.name === "TrackStartError") {
    return "摄像头或麦克风当前无法使用，可能被其他应用占用。";
  }

  return "摄像头和麦克风权限申请失败，请检查设备和浏览器设置后重试。";
}

export function useMediaPermissions() {
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(false);
  const [permissionState, setPermissionState] = useState<PermissionState>({
    status: "idle",
    errorMessage: "",
  });

  const stopMediaTracks = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    mediaStreamRef.current = null;
  }, []);

  const requestPermissions = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionState({
        status: "error",
        errorMessage: "当前浏览器不支持摄像头和麦克风访问，请更换现代浏览器后重试。",
      });
      return;
    }

    stopMediaTracks();
    setPermissionState({
      status: "requesting",
      errorMessage: "",
    });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
        return;
      }

      mediaStreamRef.current = stream;
      setPermissionState({
        status: "granted",
        errorMessage: "",
      });
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }

      mediaStreamRef.current = null;
      setPermissionState({
        status: "error",
        errorMessage: getMediaErrorMessage(error),
      });
    }
  }, [stopMediaTracks]);

  useEffect(() => {
    isMountedRef.current = true;
    void requestPermissions();

    return () => {
      isMountedRef.current = false;
      stopMediaTracks();
    };
  }, [requestPermissions, stopMediaTracks]);

  return {
    mediaStream: mediaStreamRef.current,
    status: permissionState.status,
    errorMessage: permissionState.errorMessage,
    requestPermissions,
    stopMediaTracks,
  };
}
