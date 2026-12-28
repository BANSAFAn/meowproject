import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://meowlab.fun',
  srcDir: './Meow',
  trailingSlash: 'always',
  prefetch: false,
  build: {
    inlineStylesheets: 'always',
  },
});
