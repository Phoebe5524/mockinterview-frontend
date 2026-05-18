import { useCallback, useEffect, useRef, useState } from "react";

type RecorderStatus = "idle" | "recording" | "stopped" | "error";

type StopRecordingOptions = {
  keepStatus?: boolean;
};

function createAudioOnlyStream(mediaStream: MediaStream) {
  const audioTracks = mediaStream.getAudioTracks();

  if (audioTracks.length === 0) {
    throw new Error("当前媒体流中没有可用的音频轨道。");
  }

  return new MediaStream(audioTracks);
}

function getRecorderOptions(): MediaRecorderOptions | undefined {
  if (MediaRecorder.isTypeSupported("audio/webm")) {
    return {
      mimeType: "audio/webm",
    };
  }

  return undefined;
}

export function useMediaRecorder() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioBlobRef = useRef<Blob | null>(null);
  const isMountedRef = useRef(false);
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [audioBlobSize, setAudioBlobSize] = useState(0);

  const startRecording = useCallback((mediaStream: MediaStream) => {
    if (typeof MediaRecorder === "undefined") {
      setStatus("error");
      setErrorMessage("当前浏览器不支持音频录制，请更换现代浏览器后重试。");
      return false;
    }

    if (recorderRef.current?.state === "recording") {
      return true;
    }

    try {
      const audioOnlyStream = createAudioOnlyStream(mediaStream);
      const recorder = new MediaRecorder(audioOnlyStream, getRecorderOptions());

      audioChunksRef.current = [];
      audioBlobRef.current = null;
      setAudioBlobSize(0);
      setErrorMessage("");

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        if (!isMountedRef.current) {
          return;
        }

        setStatus("error");
        setErrorMessage("录音过程中发生错误，请结束面试后重新开始。");
      };

      recorder.start();
      recorderRef.current = recorder;
      setStatus("recording");
      return true;
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "音频录制启动失败，请检查麦克风权限后重试。",
      );
      return false;
    }
  }, []);

  const stopRecording = useCallback(
    ({ keepStatus = false }: StopRecordingOptions = {}) => {
      return new Promise<Blob | null>((resolve) => {
        const recorder = recorderRef.current;

        if (!recorder || recorder.state === "inactive") {
          resolve(audioBlobRef.current);
          return;
        }

        recorder.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });

          audioBlobRef.current = audioBlob;
          recorderRef.current = null;

          if (isMountedRef.current && !keepStatus) {
            setAudioBlobSize(audioBlob.size);
            setStatus("stopped");
          }

          resolve(audioBlob);
        };

        recorder.stop();
      });
    },
    [],
  );

  const getAudioBlob = useCallback(() => {
    return audioBlobRef.current;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      if (recorderRef.current?.state === "recording") {
        void stopRecording({ keepStatus: true });
      }
    };
  }, [stopRecording]);

  return {
    status,
    errorMessage,
    audioBlobSize,
    startRecording,
    stopRecording,
    getAudioBlob,
  };
}
