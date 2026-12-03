import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrCode({ url }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(url, { width: 480, margin: 2 })
      .then((data) => alive && setSrc(data))
      .catch(() => alive && setSrc(""));
    return () => {
      alive = false;
    };
  }, [url]);

  if (!src) return null;

  return (
    <div className="qr-box">
      <img src={src} alt="QR code for your portfolio link" />
      <div>
        <strong>QR code</strong>
        <p>Scan it to open your portfolio. Handy for printed resumes and business cards.</p>
        <a className="ghost qr-dl" href={src} download="portfolio-qr.png">
          Download PNG
        </a>
      </div>
    </div>
  );
}