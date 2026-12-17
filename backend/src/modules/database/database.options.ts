import { extname, join } from 'node:path';
import { DataSourceOptions } from 'typeorm';

export function databaseOptions(): DataSourceOptions {
  const extension = extname(__filename);

  return {
    type: 'mysql',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'doctor_appointment_platform',
    entities: [join(__dirname, '..', '**', `*.entity${extension}`)],
    migrations: [join(__dirname, '..', '..', '..', 'db', 'migrations', `*${extension}`)],
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true',
  };
}
