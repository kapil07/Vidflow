import { execa } from "execa"
import ffprobeStatic from 'ffprobe-static'
import { FFprobeResult } from "../../modules/videos/video.types.js"

export async function runFFprobe(filePath: string): Promise<FFprobeResult> {
    const { stdout } = await execa(ffprobeStatic.path, [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_streams',
        '-show_format',
        filePath,
    ]);

    const data = JSON.parse(stdout);

    const videoStream = data.streams?.find((s: any) => s.codec_type === 'video')
    const audioStream = data.streams?.find((s: any) => s.codec_type === 'audio')

    // NEW — reject files with no actual video stream (e.g. a .txt renamed to .mp4
    // that FFprobe "parses" without erroring, but finds nothing usable in)
    if (!videoStream) {
        throw new Error('No video stream found in file');
    }

    const rawDuration = parseFloat(data.format?.duration ?? '0');

    return {
        duration: isNaN(rawDuration) ? 0 : rawDuration,
        width: videoStream?.width ?? null,
        height: videoStream?.height ?? null,
        codec: videoStream?.codec_name ?? null,
        audioCodec: audioStream?.codec_name ?? null,
        bitrate: data.format?.bit_rate ? parseInt(data.format.bit_rate, 10) : null,
        frameRate: videoStream?.r_frame_rate ?? null,
    };
}