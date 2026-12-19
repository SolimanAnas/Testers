# Vendored libraries

`motion.js` is [Motion](https://motion.dev) 15.0.3 (MIT, see `motion-LICENSE.md`), the framework-agnostic build of Framer Motion. It is bundled so the app keeps running without runtime packages.

Rebuild from an empty folder:

```sh
npm i motion@15.0.3 esbuild
echo 'export { animate, stagger, inView } from "motion";' > entry.mjs
npx esbuild entry.mjs --bundle --format=esm --minify --target=es2020 --legal-comments=none --outfile=motion.js
```

Keep the three header lines at the top of the copied file.
