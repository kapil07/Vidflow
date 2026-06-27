import z from 'zod'

export const CreateVideoSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(255),
    description: z.string().max(5000).optional(),
  }),
});

export const UpdateVideoSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(255).optional(),
    description: z.string().max(5000).optional(),
  }),
});

export const VideoIdSchema = z.object({
  params: z.object({
    id: z.uuid(),
  }),
});

export const ListVideosSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(20),

    status: z
      .enum([
        "UPLOADING",
        "QUEUED",
        "PROCESSING",
        "READY",
        "ERROR",
      ])
      .optional(),
  }),
});