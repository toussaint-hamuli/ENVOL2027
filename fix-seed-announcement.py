p = "server/seed.ts"
s = open(p).read()

ancien = 'await storage.createAnnouncement({ ...a, published: true });'
nouveau = 'await storage.createAnnouncement({ ...a, published: true, registrationOpen: false, isPaid: false, price: "0", paymentInstructions: "" });'

if ancien in s:
    s = s.replace(ancien, nouveau, 1)
    open(p, "w").write(s)
    print("SEED ANNOUNCEMENT OK")
else:
    print("DEJA MODIFIE OU INTROUVABLE")
