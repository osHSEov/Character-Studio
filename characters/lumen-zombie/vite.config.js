export default {
  base: './',
  build: {
    assetsInlineLimit: 30000000,
    modulePreload: false,
    rollupOptions: { output: { entryFileNames: 'demo.js' } },
  },
}
