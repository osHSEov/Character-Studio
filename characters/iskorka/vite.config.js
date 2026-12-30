export default {
  base: './',
  build: {
    assetsInlineLimit: 3000000,
    modulePreload: false,
    rollupOptions: { output: { entryFileNames: 'demo.js' } },
  },
}
