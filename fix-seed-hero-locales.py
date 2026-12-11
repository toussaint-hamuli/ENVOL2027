p = "server/seed.ts"
s = open(p).read()
remplacements = {
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114729/envol2027/hero/hero-nouveau-1.jpg": "images/hero1.webp",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114730/envol2027/hero/hero-nouveau-2.jpg": "images/hero2.webp",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114732/envol2027/hero/hero-nouveau-3.jpg": "images/hero3.webp",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114733/envol2027/hero/hero-nouveau-4.jpg": "images/hero4.webp",
  "https://res.cloudinary.com/evc9ur0g/image/upload/v1795114734/envol2027/hero/hero-nouveau-5.jpg": "images/hero5.webp",
}
for ancien, nouveau in remplacements.items():
    s = s.replace(ancien, nouveau)
open(p, "w").write(s)
print("SEED HERO LOCAL OK")
