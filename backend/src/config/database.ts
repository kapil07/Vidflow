import { Pool, PoolClient } from 'pg'
import { config } from './index.js'
import { logger } from './logger.js'

export const pool = new Pool({
    connectionString: config.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000
})

pool.on('error', (err) => {
    logger.error(`Unexpected PostgreSQL pool error: ${err}`)
})

export async function checkDatabaseConnection(): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query('Select 1');
        logger.info('PostgreSql connected')
    } finally {
        client.release();
    }
}

// Helper for transactions - handles acquires , begin , commit/roolback, release
export async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>
): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query('BEGIN')
        const result = await fn(client);
        await client.query('COMMIT')
        return result
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release();
    }
}

