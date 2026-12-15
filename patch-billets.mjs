import fs from "fs";

const f = "client/src/components/Participate.tsx";
let s = fs.readFileSync(f, "utf8");

// 1) Restauration du billet au chargement
s = s.replace(
  'const [ticketCode, setTicketCode] = useState("");',
  'const [ticketCode, setTicketCode] = useState<string>(() => localStorage.getItem("envol2027_ticket") || "");'
);
s = s.replace(
  'const [billetLocal, setBilletLocal] = useState<any>(null);',
  'const [billetLocal, setBilletLocal] = useState<any>(() => { try { const s = localStorage.getItem("envol2027_ticket_data"); return s ? JSON.parse(s) : null; } catch { return null; } });'
);

// 2) Telechargement compatible mobile
const newFn = `  const downloadTicket = async () => {
    if (!ticketRef.current) return;

    const canvas = await html2canvas(ticketRef.current, {
      backgroundColor: "#0A1931",
      scale: 2,
    });

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const filename = \`ENVOL2027-\${ticketCode}.png\`;
      const file = new File([blob], filename, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Mon billet ENVOL 2027" });
          return;
        } catch {}
      }

      const url = URL.createObjectURL(blob);

      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        window.open(url, "_blank");
        return;
      }

      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };`;

s = s.replace(
  /const downloadTicket = async \(\) => \{[\s\S]*?link\.click\(\);\s*\};/,
  newFn
);

fs.writeFileSync(f, s);
console.log("Modifications appliquees.");
