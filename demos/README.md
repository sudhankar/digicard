# DIGICARD Demo folders

हर demo के लिए category के अंदर अलग folder रखें:

```text
demos/
  salon/
    salon1/
      index.html
      demo.json
      css/
      js/
      assets/
      components/
    salon2/
      index.html
      demo.json
      css/
      js/
      assets/
```

- `demo.json` में unique `id`, `name`, existing `category`, `description`, `productCategory`, valid `productCode`, `url` और OG fields रखें।
- `demoCode` खाली छोड़ें; `node tools/build-site.js` इसे category prefix से generate करेगा। GitHub Actions generated code को `demo.json` में save करती है।
- `productCode` मौजूदा `data/products.json` record से match होना चाहिए। उस product से जुड़ी कीमत `data/pricing.json` से inherit होगी।
- Demo-specific अलग price के लिए optional `priceOverride`, `packageNameOverride`, `validityOverride` दें।
- CSS/JS/images/components को उसी demo folder में रखें और relative paths (`./css/style.css`) इस्तेमाल करें।
- Category ID पहले से `data/demo-categories.json` में होना चाहिए। नई category के लिए वहाँ entry और 3-letter `codePrefix` जोड़ें।
