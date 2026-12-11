p = "EspaceOuvrier.tsx"
s = open(p).read()

start = s.index('<section className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5">')
end = s.index('</section>', start) + len('</section>')
block = s[start:end]

block = block.replace(
    'className="mb-8 rounded-2xl border border-white/20 bg-white/10 p-5"',
    'className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow"'
)
block = block.replace('text-white/70', 'text-gray-600')
block = block.replace('bg-white/10 text-white', 'bg-gray-100 text-gray-700')
block = block.replace('border-white/20 bg-white/5', 'border-gray-200 bg-gray-50')
block = block.replace('text-amber-400', 'text-blue-600')

s = s[:start] + block + s[end:]
open(p, "w").write(s)
print("OK")
