import { Pool } from "pg";
import { IVideoRepository } from "./video.interface.js";
import { CreateVideoData, UpdateAfterUploadData, UpdateVideoData, Video } from "./video.types.js";

export class VideoRepository implements IVideoRepository {
    constructor(private readonly pool: Pool) { }

    private mapRow(row: Record<string, any>): Video {
        return {
            id: row.id,
            userId: row.user_id,
            title: row.title,
            description: row.description,
            originalFilename: row.original_filename,
            fileSize: row.file_size,
            mimeType: row.mime_type,
            duration: row.duration,
            status: row.status,
            storagePath: row.storage_path,
            thumbnailUrl: row.thumbnail_url,
            metadata: row.metadata,
            errorMessage: row.error_message,
            viewsCount: row.views_count,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            deletedAt: row.deleted_at,
        };
    }

    async findAllByUser(userId: string, options: { page: number, limit: number, status?: string }): Promise<{ videos: Video[], total: number }> {
        const offset = (options.page - 1) * options.limit;
        const conditions = ['user_id = $1', 'deleted_at IS NULL'];
        const params = [userId]

        if (options.status) {
            params.push(options.status);
            conditions.push(`status = $${params.length}`)
        }

        const whereClause = conditions.join(' AND ')
        const [countResult, dataResult] = await Promise.all([
            this.pool.query(`SELECT COUNT(*) as total FROM videos WHERE ${whereClause}`, params),
            this.pool.query(`SELECT * FROM videos WHERE ${whereClause}
                ORDER BY created_at DESC 
                LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
                [...params, options.limit, offset])
        ]);

        return {
            videos: dataResult.rows.map(r => this.mapRow(r)),
            total: parseInt(countResult.rows[0].total, 10)
        }
    }

    async findById(id: string, userId: string): Promise<Video | null> {
        const result = await this.pool.query(
            `SELECT * FROM videos where id = $1 AND user_id = $2 AND deleted_at IS NULL`,
            [id, userId]
        );
        return result.rows[0] ? this.mapRow(result.rows[0]) : null
    }

    async create(data: CreateVideoData): Promise<Video> {
        const result = await this.pool.query(
            `INSERT INTO videos (user_id, title, description,status)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [data.userId, data.title, data.description ?? null, 'UPLOADING']
        )
        return this.mapRow(result.rows[0])
    }

    async update(id: string, userId: string, data: UpdateVideoData): Promise<Video | null> {
        const updates = [];
        const params = [];
        if (data.title !== undefined) {
            params.push(data.title);
            updates.push(`title = $${params.length}`);
        }

        if (data.description !== undefined) {
            params.push(data.description);
            updates.push(`description = $${params.length}`)
        }
        if (updates.length === 0) return this.findById(id, userId);
        params.push(id, userId);
        updates.push(`updated_at = now()`);
        const result = await this.pool.query(
            `UPDATE videos SET ${updates.join(', ')}
             WHERE id = $${params.length - 1}
             AND user_id = $${params.length}
             AND deleted_at IS NULL
             RETURNING *`,
            params
        );
        return result.rows[0] ? this.mapRow(result.rows[0]) : null
    }

    async softDelete(id: string, userId: string): Promise<boolean> {
        const result = await this.pool.query(
            `UPDATE videos SET deleted_at = now(), updated_at = now()
             WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
            [id, userId]
        )
        return (result.rowCount ?? 0) > 0
    }

    async updateAfterUpload(id: string, userId: string, data: UpdateAfterUploadData): Promise<Video | null> {
        const result = await this.pool.query(
            `UPDATE videos
             SET 
               storage_path = $1,
               original_filename = $2,
               mime_type = $3,
               file_size = $4,
               duration = $5,
               metadata = $6,
               status = 'QUEUED',
               updated_at = now()
             WHERE id = $7 
                AND user_id = $8
                AND deleted_at IS NULL
                AND status = 'UPLOADING'
             RETURNING *`,
            [
                data.storagePath,
                data.originalFilename,
                data.mimeType,
                data.fileSize,
                Math.round(data.duration), // store as whole seconds (INTEGER column)
                JSON.stringify(data.metadata),
                id,
                userId
            ]
        );

        return result.rows[0] ? this.mapRow(result.rows[0]) : null

    }

    async markProcessing(id: string): Promise<Video | null> {
        const result = await this.pool.query(
            `UPDATE videos
             SET status = 'PROCESSING', updated_at = now()
             WHERE id = $1
                AND status = 'QUEUED'
                AND deleted_at IS NULL
             RETURNING *`,
            [id]
        );

        return result.rows[0] ? this.mapRow(result.rows[0]) : null
    }

    async markReady(id: string, data: { processedStoragePath: string, fileSize: bigint, thumbnailUrl: string }): Promise<Video | null> {
        const result = await this.pool.query(
            `UPDATE videos
             SET status = 'READY',
                 storage_path = $1,
                 thumbnail_url = $2,
                 file_size = $3,
                 updated_at = now()
             WHERE id = $4
                 AND status = 'PROCESSING'
             RETURNING *`,
            [data.processedStoragePath, data.thumbnailUrl, data.fileSize, id]
        )

        return result.rows[0] ? this.mapRow(result.rows[0]) : null
    }

    async markError(id: string, errorMessage: string): Promise<Video | null> {
        const result = await this.pool.query(
            `UPDATE videos
             SET status = 'ERROR',
                 error_message = $1,
                 updated_at = now()
             WHERE id = $2
             RETURNING *`,
            [errorMessage, id]
        );
        return result.rows[0] ? this.mapRow(result.rows[0]) : null;
    }

    // Used by the worker process — no userId ownership check, since the
    // worker operates on jobs by videoId only, not on behalf of a request
    async findByIdInternal(id: string): Promise<Video | null> {
        const result = await this.pool.query(
            `SELECT * FROM videos WHERE id = $1 AND deleted_at IS NULL`,
            [id]
        );
        return result.rows[0] ? this.mapRow(result.rows[0]) : null;
    }

}