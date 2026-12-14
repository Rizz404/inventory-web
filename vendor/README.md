# Vendored packages

| File | Source | Verification |
|---|---|---|
| `xlsx-0.20.3.tgz` | https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz (SheetJS Community Edition, Apache-2.0) | `dist/xlsx.full.min.js` MD5 `6b3130af1ceadf07caa0ec08af7addff` matches the value published in the SheetJS docs; tarball SHA-256 `8dc73fc3b00203e72d176e85b50938627c7b086e607c682e8d3c22c02bb99fe8` |

The public npm registry stops at `xlsx@0.18.5`, which has known advisories, and npm 12 refuses remote tarball URLs by default, so the tarball is kept here and installed with `file:vendor/…`. To upgrade, download the new tarball from the SheetJS CDN, verify it the same way, replace the file and run `npm i --save file:vendor/xlsx-<version>.tgz`.
