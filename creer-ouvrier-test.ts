import * as storageModule from "./server/storage";
import { hashPassword } from "./server/routes";

const storage: any = (storageModule as any).storage ?? (storageModule as any).default ?? storageModule;

const w = storage.createWorker({
  nom: "Test Protocole",
  whatsapp: "+243970000001",
  departement: "Protocole",
});

storage.setWorkerPassword(w.id, hashPassword("test1234"));
console.log("Ouvrier de test cree avec l'id :", w.id);
