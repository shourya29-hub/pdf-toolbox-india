# PDF Toolbox India

A local-first, open-source PDF workshop for students, print preparation and everyday paperwork. No account or upload is needed. Processing happens in your web browser; the included HTTP server merely serves static files on your loopback interface.

## Start

Install Node.js 18 or newer, then:

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173 in your browser. Initial dependency installation needs network access; after installation, processing and serving the app work offline. Set the PORT environment variable if 4173 is occupied. To host as a static site, run `npm run build` and serve the `dist/` directory; the bundled pdf-lib dependency is copied locally at build time. Do not add external scripts or file-upload endpoints.

## What works

- **Merge** at least two PDFs, in the file order displayed (use arrow controls to reorder).
- **Extract / split** to a new PDF using a page specification like `1,3-5`; page numbers are one-based, repeated pages are deduplicated, and specified order is retained. Repeat with different ranges to split a document into several parts.
- **Crop** visible margins in millimetres. Choose affected pages or leave the range empty for all pages.
- **Print layout** centers every source page within the selected margins on A4 or US Letter paper, in portrait or landscape; preserves aspect ratio.

Select PDF files from your device, choose the operation, and download the new PDF. The app never overwrites source files. It uses a local copy of [pdf-lib](https://pdf-lib.js.org/) under its MIT license.

## Limits

- Maximum combined input size: 50 MiB; browser/device memory may impose a lower practical limit.
- Encrypted/password-protected PDFs are unsupported. This is not a PDF repair tool.
- Crop and print layout reject rotated pages instead of guessing their visual orientation.
- Crop changes the PDF's displayed crop box, not underlying data; do **not** use it to redact sensitive content.
- Complex PDF features such as forms, signatures, bookmarks, accessibility structure, links and annotations may change or disappear, particularly in generated print-layout documents. Verify print output visually. No OCR or image enhancement is included.
- No tracking or analytics; files exist in browser memory until processing is finished. Input and generated PDFs aren't saved by the server. The app has a restrictive content security policy and loads no third-party network resources at runtime. Use a trusted local/static deployment.

## Development

```sh
npm test
npm run build
```

Tests use generated PDF fixtures only and check actual page counts, geometry, ranges and errors. Bug reports and improvements are welcome. Please use synthetic PDFs in bug reports to avoid sharing confidential content.

## License

MIT. pdf-lib retains its own MIT license, copied into the built application.
