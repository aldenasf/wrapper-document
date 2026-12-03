import 'dotenv/config'
export const dbConfig = {
  auth: {
    client: 'pg',
    connection: {
      host: process.env.AUTH_DB_HOST ?? '127.0.0.1',
      port: Number(process.env.AUTH_DB_PORT ?? 5432),
      user: process.env.AUTH_DB_USERNAME ?? 'postgres',
      password: process.env.AUTH_DB_PASSWORD ?? '',
      database: process.env.AUTH_DB_DATABASE ?? 'sipas',
    },
    searchPath: [process.env.AUTH_DB_SCHEMA ?? 'public', 'public'],
    pool: { min: 2, max: 10 }
  },
  iam: {
    client: 'pg',
    connection: {
      host: process.env.IAM_DB_HOST ?? '127.0.0.1',
      port: Number(process.env.IAM_DB_PORT ?? 5432),
      user: process.env.IAM_DB_USERNAME ?? 'postgres',
      password: process.env.IAM_DB_PASSWORD ?? '',
      database: process.env.IAM_DB_DATABASE ?? 'sipas',
    },
    searchPath: [process.env.IAM_DB_SCHEMA ?? 'public', 'public'],
    pool: { min: 2, max: 10 }
  },
  document: {
    client: 'pg',
    connection: {
      host: process.env.DOCUMENT_DB_HOST ?? '127.0.0.1',
      port: Number(process.env.DOCUMENT_DB_PORT ?? 5432),
      user: process.env.DOCUMENT_DB_USERNAME ?? 'postgres',
      password: process.env.DOCUMENT_DB_PASSWORD ?? '',
      database: process.env.DOCUMENT_DB_DATABASE ?? 'sipas',
    },
    searchPath: [process.env.DOCUMENT_DB_SCHEMA ?? 'public', 'public'],
    pool: { min: 2, max: 10 }
  },
};



/**
 * @type { import('knex').Knex.Config }
 */
export default {
  ...dbConfig[process.env.APP_PRIMARY_MODULE ?? 'auth'], // <-- for CLI migration & seeder
  pool: {
    afterCreate: (conn, done) => {
      conn.query(`CREATE SCHEMA IF NOT EXISTS ${process.env.APP_PRIMARY_MODULE};`, (err) => done(err, conn));
    }
  },
  migrations: {
    directory: `./app/${process.env.APP_PRIMARY_MODULE ?? 'auth'}/_backend/databases/migrations`,
    extension: 'ts'
  },
  seeds: {
    directory: `./app/${process.env.APP_PRIMARY_MODULE ?? 'auth'}/_backend/databases/seeds`,
    extension: 'ts'
  }
};