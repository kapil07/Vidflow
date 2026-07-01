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
  pgm.alterColumn('videos', 'original_filename', { notNull: false });
  pgm.alterColumn('videos', 'file_size', { notNull: false });
  pgm.alterColumn('videos', 'mime_type', { notNull: false });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.alterColumn('videos', 'original_filename', { notNull: true });
  pgm.alterColumn('videos', 'file_size', { notNull: true });
  pgm.alterColumn('videos', 'mime_type', { notNull: true });
};
