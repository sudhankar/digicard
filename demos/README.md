# Add more DIGICARD demo websites

The marketplace reads the generated `data/demos.json` catalogue to render both category selectors, preview cards, pricing references and enquiry selections. Each demo lives in its own folder with an `index.html` and a `demo.json` file.

## Add another Computer Shop design

1. Create a new folder such as `demos/computer-shop/modern/`.
2. Add a complete independent website as `demos/computer-shop/modern/index.html`.
3. Add `demos/computer-shop/modern/demo.json` with a unique `id`, display `name`, `category: "computer-shop"`, description, matching product code/category, and optional `ogImage` / `previewImage` paths.
4. Commit and push the folder. When the included GitHub Actions Pages workflow is enabled, it scans every `demos/**/demo.json` file, regenerates `data/demos.json` and deploys automatically.

For nested pages, use correct relative depths when linking the shared sample assets. For example, from `demos/computer-shop/modern/index.html`, use `../../assets/sample.css` and `../../assets/sample.js`.

If GitHub Pages is still configured as **Deploy from a branch** rather than **GitHub Actions**, run `node tools/build-demo-catalog.js` from the project root after adding a demo and commit the regenerated `data/demos.json` too.

Add a new category slug to `data/demo-categories.json` before assigning it to any demo. Keep its `productCode` and `productCategory` aligned with `data/products.json` / `data/pricing.json`. See the main README for the full `demo.json` example and the client Open Graph visiting-card guide.

Sample form submissions are preview-only; connect genuine owner-approved contact details and an enquiry provider before publishing a customer version.
