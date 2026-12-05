import { DataSource } from 'typeorm';
import 'dotenv/config';
import { databaseOptions } from '../src/modules/database/database.options';

export const AppDataSource = new DataSource(databaseOptions());
