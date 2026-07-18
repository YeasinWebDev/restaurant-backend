
import "dotenv/config";
import { defineConfig } from 'prisma/config';
import path from 'node:path';

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL,
  },
  schema: path.join('prisma', 'schema'),
});
