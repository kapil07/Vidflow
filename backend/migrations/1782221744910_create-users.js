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
    pgm.createExtension("pgcrypto", { ifNotExists: true });

    pgm.createTable("users", {
        id: { type: "uuid", primaryKey: true, default: pgm.func("gen_random_uuid()") },
        email: { type: 'varchar(255)', notNull: true, unique: true },
        password_hash: { type: 'varchar(255)', notNull: true },
        display_name: { type: 'varchar(255)', notNull: true },
        avatar_url: { type: 'text' },
        storage_used: { type: 'bigint', notNull: true, default: 0 },
        storage_limit: { type: 'bigint', notNull: true, default: 10737418240 },
        is_verified: { type: 'boolean', notNull: true, default: false},
        created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()')},
        updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()')}
    })
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => { 
    pgm.dropTable('users')
};
