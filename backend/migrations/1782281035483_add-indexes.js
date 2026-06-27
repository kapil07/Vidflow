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
    pgm.sql(`
        CREATE INDEX idx_videos_user_status
        ON videos(user_id, status)
        WHERE deleted_at IS NULL;
    `);
    pgm.sql(`
        CREATE INDEX idx_videos_user_created
        ON videos(user_id, created_at DESC)
        WHERE deleted_at IS NULL;
    `)
    pgm.createIndex('refresh_tokens', ['user_id', 'revoked_at'],
        { name: 'idx_refresh_tokens_user' });

};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.sql('DROP INDEX IF EXISTS idx_videos_user_status;');
    pgm.sql('DROP INDEX IF EXISTS idx_videos_user_created;');
    pgm.dropIndex('refresh_tokens', ['user_id', 'revoked_at'], { name: 'idx_refresh_tokens_user' });
};
