const https = require('https');
const fs = require('fs');
const specs = JSON.parse(fs.readFileSync('D:/Claude Cowork/Project VA site/debug/bogo-recovered.json', 'utf8'));

function get(spec) {
  return new Promise((resolve) => {
    https.get(`https://sales.jetdigitalpro.com/${spec.slug}/?aff_id=jdelacey`, { headers: { 'user-agent': 'Mozilla/5.0' } }, (res) => {
      let text = '';
      res.on('data', (chunk) => { text += chunk; });
      res.on('end', () => {
        resolve({
          id: spec.id,
          slug: spec.slug,
          http: res.statusCode,
          bytes: text.length,
          title: (text.match(/<title>([^<]+)/) || [])[1] || '',
          titleOk: text.includes(spec.title),
          priceData: text.includes(`"price":"${spec.price}.00"`)
            && text.includes(`<em>$${spec.price}</em>`),
          affiliateForm: text.includes(`action="https://sales.jetdigitalpro.com/${spec.slug}/?aff_id=jdelacey"`)
            || text.includes(`action="https://sales.jetdigitalpro.com/${spec.slug}/?aff_id=jdelacey&amp;`),
          staleCopy: /BFCM|Wholesale Trial/.test(text),
        });
      });
    }).on('error', (error) => resolve({ slug: spec.slug, error: error.message }));
  });
}

(async () => {
  const results = [];
  for (const spec of specs) results.push(await get(spec));
  console.log(JSON.stringify(results, null, 2));
  const passed = results.filter((r) => r.http === 200 && r.bytes > 10000 && r.titleOk && r.priceData && !r.staleCopy);
  console.log(`PUBLIC_PASS ${passed.length}/${results.length}`);
  fs.writeFileSync('D:/Claude Cowork/Project VA site/debug/bogo-public-verified.json', JSON.stringify(results, null, 2));
  process.exit(passed.length === results.length ? 0 : 2);
})();
