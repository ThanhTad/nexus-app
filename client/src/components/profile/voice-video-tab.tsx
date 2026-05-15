"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, Video } from "lucide-react";
import { toast } from "sonner";
import { useWebRTCStore } from "@/hooks/webrtc/store";

type WindowWithWebkitAudio = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

export const VoiceVideoTab = () => {
    const [isTestingMic, setIsTestingMic] = useState(false);
    const [isTestingCam, setIsTestingCam] = useState(false);
    const [volume, setVolume] = useState(0);
    const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const selectedAudioDeviceId = useWebRTCStore((state) => state.selectedAudioDeviceId);
    const selectedVideoDeviceId = useWebRTCStore((state) => state.selectedVideoDeviceId);
    const setSelectedAudioDeviceId = useWebRTCStore((state) => state.setSelectedAudioDeviceId);
    const setSelectedVideoDeviceId = useWebRTCStore((state) => state.setSelectedVideoDeviceId);

    const videoRef = useRef<HTMLVideoElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationRef = useRef<number>(0);

    const stopAllTesting = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        if (audioContextRef.current) {
            void audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setIsTestingMic(false);
        setIsTestingCam(false);
        setVolume(0);
    }, []);

    // Dọn dẹp stream khi unmount
    useEffect(() => {
        const loadDevices = async () => {
            if (!navigator.mediaDevices?.enumerateDevices) return;

            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                setAudioDevices(devices.filter((device) => device.kind === "audioinput"));
                setVideoDevices(devices.filter((device) => device.kind === "videoinput"));
            } catch (error) {
                void error;
                toast.error("Không thể tải danh sách thiết bị.");
            }
        };

        void loadDevices();
        navigator.mediaDevices?.addEventListener("devicechange", loadDevices);

        return () => {
            navigator.mediaDevices?.removeEventListener("devicechange", loadDevices);
            stopAllTesting();
        };
    }, [stopAllTesting]);

    const handleTestMic = async () => {
        if (isTestingMic) {
            stopAllTesting();
            return;
        }
        stopAllTesting();

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: selectedAudioDeviceId
                    ? { deviceId: { exact: selectedAudioDeviceId } }
                    : true,
            });
            streamRef.current = stream;

            const AudioContextCtor =
                window.AudioContext ||
                (window as WindowWithWebkitAudio).webkitAudioContext;
            if (!AudioContextCtor) {
                toast.error("Trình duyệt của bạn không hỗ trợ kiểm tra microphone.");
                return;
            }

            const audioContext = new AudioContextCtor();
            audioContextRef.current = audioContext;

            const analyser = audioContext.createAnalyser();
            const microphone = audioContext.createMediaStreamSource(stream);

            analyser.smoothingTimeConstant = 0.8;
            analyser.fftSize = 256;
            microphone.connect(analyser);

            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            const checkVolume = () => {
                analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) {
                    sum += dataArray[i];
                }
                const avg = sum / dataArray.length;
                setVolume(avg);
                animationRef.current = requestAnimationFrame(checkVolume);
            };

            checkVolume();
            setIsTestingMic(true);
        } catch (error) {
            void error;
            toast.error("Không thể truy cập Microphone. Vui lòng kiểm tra quyền.");
        }
    };

    const handleTestCam = async () => {
        if (isTestingCam) {
            stopAllTesting();
            return;
        }
        stopAllTesting();

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: selectedVideoDeviceId
                    ? { deviceId: { exact: selectedVideoDeviceId } }
                    : true,
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setIsTestingCam(true);
        } catch (error) {
            void error;
            toast.error("Không thể truy cập Camera. Vui lòng kiểm tra quyền.");
        }
    };

    return (
        <div className="space-y-6">
            <Card className="border-zinc-200 bg-zinc-100/70 shadow-none dark:border-white/10 dark:bg-[#232428]">
                <CardHeader>
                    <CardTitle>Thiết bị đầu vào</CardTitle>
                    <CardDescription>Chọn microphone và camera mặc định cho voice/video.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            Microphone
                        </span>
                        <select
                            value={selectedAudioDeviceId ?? ""}
                            onChange={(event) => setSelectedAudioDeviceId(event.target.value || null)}
                            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition focus:ring-2 focus:ring-indigo-400/60 dark:border-white/10 dark:bg-[#111214] dark:text-zinc-100"
                        >
                            <option value="">Mặc định hệ thống</option>
                            {audioDevices.map((device, index) => (
                                <option key={device.deviceId} value={device.deviceId}>
                                    {device.label || `Microphone ${index + 1}`}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            Camera
                        </span>
                        <select
                            value={selectedVideoDeviceId ?? ""}
                            onChange={(event) => setSelectedVideoDeviceId(event.target.value || null)}
                            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition focus:ring-2 focus:ring-indigo-400/60 dark:border-white/10 dark:bg-[#111214] dark:text-zinc-100"
                        >
                            <option value="">Mặc định hệ thống</option>
                            {videoDevices.map((device, index) => (
                                <option key={device.deviceId} value={device.deviceId}>
                                    {device.label || `Camera ${index + 1}`}
                                </option>
                            ))}
                        </select>
                    </label>
                </CardContent>
            </Card>

            <Card className="border-zinc-200 bg-zinc-100/70 shadow-none dark:border-white/10 dark:bg-[#232428]">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Mic className="h-5 w-5" /> Kiểm tra Microphone
                    </CardTitle>
                    <CardDescription>Hãy thử nói gì đó để xem Mic của bạn có hoạt động không.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col gap-4">
                        <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-300 dark:bg-[#111214]">
                            <div
                                className="h-full bg-emerald-500 transition-all duration-75"
                                style={{ width: `${Math.min((volume / 100) * 100, 100)}%` }}
                            />
                        </div>
                        <Button
                            onClick={handleTestMic}
                            variant={isTestingMic ? "destructive" : "default"}
                            className="w-fit bg-indigo-600 text-white hover:bg-indigo-500"
                        >
                            {isTestingMic ? "Dừng kiểm tra Mic" : "Kiểm tra Mic"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card className="border-zinc-200 bg-zinc-100/70 shadow-none dark:border-white/10 dark:bg-[#232428]">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Video className="h-5 w-5" /> Kiểm tra Camera
                    </CardTitle>
                    <CardDescription>Xem trước hình ảnh Camera của bạn.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col gap-4">
                        {isTestingCam ? (
                            <div className="aspect-video w-full max-w-md overflow-hidden rounded-lg border border-zinc-700 bg-black">
                                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                            </div>
                        ) : (
                            <div className="flex aspect-video w-full max-w-md items-center justify-center rounded-lg bg-zinc-300 dark:bg-[#111214]">
                                <Video className="h-10 w-10 text-zinc-500 opacity-50" />
                            </div>
                        )}

                        <Button
                            onClick={handleTestCam}
                            variant={isTestingCam ? "destructive" : "default"}
                            className="w-fit bg-indigo-600 text-white hover:bg-indigo-500"
                        >
                            {isTestingCam ? "Dừng kiểm tra Camera" : "Kiểm tra Camera"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
