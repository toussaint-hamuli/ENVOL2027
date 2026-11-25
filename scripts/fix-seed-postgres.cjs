const fs = require('fs');
let seed = fs.readFileSync('server/seed.ts', 'utf8');

const heroRegex = /^([ \t]*)\[\n([ \t]*"https:\/\/res\.cloudinary[^\n]*)$/m;
if (!heroRegex.test(seed)) {
  throw new Error('Bloc heroSlides introuvable dans seed.ts');
}
seed = seed.replace(heroRegex, '$1const heroSlides = [\n$2');

const suggestionsRegex = /sugg\.forEach\(\(\[c, cat, likes\]\) => \{\s*const sg = storage\.createSuggestion\(c, cat\);\s*storage\.setSuggestionStatus\(sg\.id, "approved"\);\s*storage\.likeSuggestion\(sg\.id, likes\);\s*\}\);/;
if (!suggestionsRegex.test(seed)) {
  throw new Error('Bloc suggestions introuvable dans seed.ts');
}
seed = seed.replace(suggestionsRegex, `for (const [c, cat, likes] of sugg) {
  const sg = await storage.createSuggestion(c, cat);
  await storage.setSuggestionStatus(sg.id, "approved");
  await storage.likeSuggestion(sg.id, likes);
}`);

const entriesRegex = /const approvedSuggestions = await storage\.listSuggestions\("approved"\);\s*for \(const \[i, sg\] of approvedSuggestions\.entries\(\)\) \{\s*await storage\.setCreatedAt\(sg\.id, now - offsets\[i % offsets\.length\] \* 3600 \* 1000\);\s*\}/;
if (!entriesRegex.test(seed)) {
  throw new Error('Boucle entries introuvable dans seed.ts');
}
seed = seed.replace(entriesRegex, `const approvedSuggestions = await storage.listSuggestions("approved");
for (let i = 0; i < approvedSuggestions.length; i++) {
  const sg = approvedSuggestions[i];
  await storage.setCreatedAt(sg.id, now - offsets[i % offsets.length] * 3600 * 1000);
}`);

fs.writeFileSync('server/seed.ts', seed);
console.log('seed.ts corrige.');
