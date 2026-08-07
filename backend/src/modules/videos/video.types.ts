export type VideoStatus =
    | "UPLOADING"
    | "QUEUED"
    | "PROCESSING"
    | "READY"
    | "ERROR";

export interface Video {
    id: string;
    userId: string;

    title: string;
    description: string | null;

    originalFilename: string;
    fileSize: bigint;
    mimeType: string;

    duration: number | null;

    status: VideoStatus;

    storagePath: string | null;
    thumbnailUrl: string | null;

    metadata: Record<string, unknown> | null;
    errorMessage: string | null;

    viewsCount: number;

    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface CreateVideoData {
    userId: string;
    title: string;
    description?: string;
}

export interface UpdateVideoData {
    title?: string;
    description?: string;
}

// What Multer gives us after the file is saved to disk
export interface UploadedFileData {
  path:         string;   // absolute path on disk
  originalname: string;   // original filename from client
  mimetype:     string;   // e.g. "video/mp4"
  size:         number;   // bytes
  filename:     string;   // UUID-based name we generated
}


// What FFprobe gives us back — stored in metadata JSONB column
export interface FFprobeResult {
  duration:    number;         // seconds as float
  width:       number | null;  // video width in pixels
  height:      number | null;  // video height in pixels
  codec:       string | null;  // e.g. "h264"
  audioCodec:  string | null;  // e.g. "aac"
  bitrate:     number | null;  // bits per second
  frameRate:   string | null;  // e.g. "30/1"
}

// Input for the repository updateAfterUpload method
export interface UpdateAfterUploadData {
  storagePath: string;
  originalFilename: string;
  mimeType:    string
  duration:    number;              // INTEGER — store as whole seconds
  metadata:    FFprobeResult;
  fileSize:    bigint;
}

export interface StreamInfo {
  filePath: string;  // absolute path to the file on disk
  fileSize: number;  // total files size in bytes 
  contentType: string; // always "video/mp4" for phase 4 
}