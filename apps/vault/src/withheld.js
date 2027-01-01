// Pictures and files from the old team wiki that are never shown: they carry a real firm's name, staff or clients' details,
// or are out of date. The pages no longer link to them; this also stops the links in older versions of a page.
const WITHHELD = new Set(`
055b1642634e0cff 09aa1ebcdc9c36a2 10d50fc67895322e 146ca121ad377b84 166c02b4d96c7307 1777c4a5198b819c
17caffcf58b327b4 1ba5a818e1db564a 254b7848b961be8a 265a3a27e40e92e6 33eb24148d09d4af 36be731a87ea9ce3
3ab1c65b7f9e3be8 465c113b5c1fb974 4c130cb83517d895 4df164dd120134fe 4eecf7adc3282f80 52ffa0b314250c58
54d0391804dc3c5b 5bb2f30c1b55a41c 6114f95ad3c5e110 624348c87ec9dfe5 652dd3a3b690f34e 65a68c1b16d6cf2a
709e1c2319e22cf0 75e8275cce1ec7e2 76a0b482dad70b7b 7b1ffaf62083e80e 7d1ca0c81991d08d 7fb12bba2f3439f6
81e1825e5c817eeb 88a3fcb076885306 896a98d56bcdd141 8a56222ca4b57271 8be5f4fbf7988277 90e0907c0c523af6
947b85fd169fc401 9654f137e84a467a 99038caa5f00d48d 9ba70fb2812bb493 a3b3d58fe329a107 a72ca17948f86835
acb917f966aab385 b1006b05447871d3 c16bd2aec761624a c613e8d5da5f8496 c741a0bdc606efee c7c0107f7c3e7a57
d1f6012ef54b347a d7f6c8d46a7043ed e28d6ae684ca7bd1 e3abd893d9b25c8b e5dd402937834c40 e82bab807e3095f3
ea41b39b1837a21c eb1f5ec30560fe74 eb21b0f277fba8bc eda7405ecf13ee39 fcee20f13e5ceb33 fea16000779985a0
`.trim().split(/\s+/));
export const withheld = (hash) => WITHHELD.has(String(hash));
