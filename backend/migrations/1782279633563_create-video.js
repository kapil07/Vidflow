/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    // ENUM
    pgm.createType('video_status', ['UPLOADING', 'QUEUED', 'PROCESSING', 'READY', 'ERROR']);

    pgm.createTable('videos', {
        id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
        user_id: { type: 'uuid', notNull: true, references: 'users(id)', onDelete: 'CASCADE'},
        title: { type: 'varchar(255)', notNull: true},
        description: { type: 'text'},
        original_filename: { type: 'text', notNull: true},
        file_size: { type: 'bigint', notNull: true},
        mime_type: { type: 'varchar(50)', notNull: true},
        duration: { type: 'integer'},
        status: { type : 'video_status', notNull: true, default: 'UPLOADING'},
        storage_path: { type: 'text'},
        thumbnail_url: {type: 'text'},
        metadata: { type: 'jsonb'},
        error_message: { type: 'text'},
        views_count: { type: 'integer', notNull: true, default: 0},
        created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()')},
        updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()')},
        deleted_at: {type: 'timestamptz'}
    })
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropTable('videos'),
    pgm.dropType('video_status')
};
