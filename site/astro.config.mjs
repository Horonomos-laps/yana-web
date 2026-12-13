// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  outDir: '../docs-dist',
  site: 'https://yana.horonomos.com',
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
});
