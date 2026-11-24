import readline from "node:readline/promises";
import { v2 as cloudinary } from "cloudinary";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const cloudName = (await rl.question("Cloud name : ")).trim();
const apiKey = (await rl.question("API key : ")).trim();
const apiSecret = (await rl.question("API secret : ")).trim();
rl.close();

cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

for (let i = 1; i <= 5; i++) {
  try {
    const result = await cloudinary.uploader.upload(`hero-nouvelles/hero-${i}.jpg`, {
      folder: "envol2027/hero",
      public_id: `hero-nouveau-${i}`,
      overwrite: true,
      resource_type: "image"
    });
    console.log(`OK hero-${i} : ${result.secure_url}`);
  } catch (error) {
    console.error(`ERREUR hero-${i} : ${error.message}`);
    process.exit(1);
  }
}
