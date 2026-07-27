import { execa } from "execa";
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'

export interface TranscodeOptions {
    inputPath: string;
    outputPath: string;
}


// Transcodes input video to H.264/AAC MP4 with faststart for web playback
export async function transcodeVideo(options: TranscodeOptions): Promise<void> {
    const { inputPath, outputPath } = options;

    await execa(ffmpegInstaller.path, [
        '-i', inputPath,
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
        '-y',                    // overwrite output file if it already exists
        outputPath,
    ]);
}

// Extracts a single frame at the 2-second mark as a JPEG thumbnail
export async function generateThumbnail(
    inputPath: string,
    outputPath: string
): Promise<void> {
    await execa(ffmpegInstaller.path, [
        '-i', inputPath,
        '-ss', '00:00:02',
        '-frames:v', '1',
        '-q:v', '2',
        '-y',
        outputPath,
    ]);
}
