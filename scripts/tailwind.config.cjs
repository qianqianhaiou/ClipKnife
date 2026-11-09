// Compile with Tailwind CSS 3.4.17; no runtime CDN or application build system.
module.exports = {
  content: { relative: true, files: ['../docs/**/*.html', '../docs/assets/*.js', '../docs/assets/demo/*.js'] },
  theme: { extend: {} },
  plugins: []
};
