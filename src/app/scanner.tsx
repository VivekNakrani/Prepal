import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Search, X } from "lucide-react";
import type { Product } from "./store";

export function gtin(text: string) {
  const raw = text.trim();
  const match = raw.match(
    /^(?:https?:\/\/[^\s]+?\/01\/|\(01\))?(\d{8}|\d{12,14})(?:[/?#].*)?$/,
  );
  if (!match) return null;
  const digits = match[1];
  const sum = [...digits]
    .reverse()
    .reduce((s, c, i) => s + Number(c) * (i % 2 === 1 ? 3 : 1), 0);
  if (sum % 10 !== 0 || /^0+$/.test(digits)) return null;
  return digits.length === 14 && digits.startsWith("0")
    ? digits.slice(1)
    : digits;
}
export type Scan = { product: Product; amount?: number; unit?: string };
export function Scanner({
  accept,
  close,
}: {
  accept: (scan: Scan) => void;
  close: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState(false);
  const [input, change] = useState("");
  const [message, tell] = useState("");
  const [code, lookup] = useState("");
  const [unknown, manual] = useState("");
  const [busy, setBusy] = useState(false);
  function read(text: string) {
    const barcode = gtin(text);
    setCamera(false);
    if (!barcode) {
      tell(
        "Use the number under the barcode or a QR code with a GS1 product ID.",
      );
      return;
    }
    change(barcode);
    manual("");
    tell("Looking up " + barcode + "…");
    setBusy(true);
    lookup(barcode);
  }
  const onResult = useRef(accept);
  useEffect(() => {
    onResult.current = accept;
  }, [accept]);
  useEffect(() => {
    if (!code) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    (async () => {
      try {
        const fields =
          "product_name,product_name_en,product_name_de,nutriments,quantity,product_quantity,product_quantity_unit,brands";
        const response = await fetch(
          "https://world.openfoodfacts.org/api/v3/product/" +
            code +
            "?fields=" +
            fields,
          { signal: controller.signal },
        );
        if (!response.ok) throw Error();
        const item = (await response.json()).product;
        const name =
          item?.product_name_en || item?.product_name || item?.product_name_de;
        if (!name || !active) throw Error();
        const label: Record<string, number> = {};
        for (const [field, title] of Object.entries({
          "energy-kcal": "kcal",
          proteins: "Protein",
          carbohydrates: "Carbs",
          sugars: "Sugar",
          fat: "Fat",
          fiber: "Fibre",
          salt: "Salt",
        })) {
          const value = item.nutriments?.[field + "_100g"];
          if (typeof value === "number" && value >= 0) label[title] = value;
        }
        const unit = item.product_quantity_unit?.toLowerCase();
        const basis =
          unit === "ml" || unit === "l"
            ? "ml"
            : unit === "g" || unit === "kg"
              ? "g"
              : undefined;
        const amount = Number(item.product_quantity);
        onResult.current({
          product: { barcode: code, name, brand: item.brands, basis, label },
          amount: amount > 0 ? amount : undefined,
          unit: basis,
        });
      } catch {
        if (active) {
          tell(
            "No product details available. Check the code or enter the item yourself.",
          );
          manual(code);
        }
      } finally {
        clearTimeout(timeout);
        if (active) {
          setBusy(false);
          lookup("");
        }
      }
    })();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [code]);
  useEffect(() => {
    if (!camera) return;
    let stopped = false;
    let stream: MediaStream | undefined,
      controls: { stop: () => void } | undefined;
    function stop() {
      controls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
    }
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (stopped) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (stopped) {
          stop();
          return;
        }
        controls = await new BrowserMultiFormatReader().decodeFromStream(
          stream,
          video.current!,
          (result) => {
            if (result && !stopped) {
              stopped = true;
              read(result.getText());
              stop();
            }
          },
        );
        if (stopped) stop();
      } catch {
        if (!stopped) {
          tell(
            "Camera unavailable. Allow camera access on HTTPS or localhost, or use a photo.",
          );
          setCamera(false);
        }
      }
    })();
    return () => {
      stopped = true;
      stop();
    };
  }, [camera]);
  async function photo(file: File) {
    setCamera(false);
    setBusy(true);
    tell("Reading photo…");
    const url = URL.createObjectURL(file);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const result = await new BrowserMultiFormatReader().decodeFromImageUrl(
        url,
      );
      setBusy(false);
      read(result.getText());
    } catch {
      tell(
        "Couldn’t read this photo. Try a close-up with all the bars visible.",
      );
      setBusy(false);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <div className="panel padded stack scanner">
      <div className="between">
        <h3>Scan a product</h3>
        <button className="icon" aria-label="Close scanner" onClick={close}>
          <X />
        </button>
      </div>
      <small>
        Images stay on your device. We send the barcode number to Open Food
        Facts. QR codes must contain a product ID.
      </small>
      {camera && <video autoPlay muted playsInline ref={video} />}
      <div className="scanButtons">
        <button
          className="sub"
          disabled={busy}
          onClick={() => {
            tell("");
            setCamera(!camera);
          }}
        >
          <Camera />
          {camera ? "Stop camera" : "Use camera"}
        </button>
        <label className="sub photo">
          <ImagePlus />
          Photo
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) photo(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          read(input);
        }}
        className="scanButtons"
      >
        <input
          aria-label="Barcode number"
          inputMode="numeric"
          placeholder="Barcode number"
          required
          disabled={busy}
          value={input}
          onChange={(e) => {
            change(e.target.value);
            manual("");
          }}
        />
        <button
          className="primary"
          aria-label="Look up product"
          disabled={busy}
        >
          <Search />
        </button>
      </form>
      {message && <small role="status">{message}</small>}
      {unknown && (
        <button
          className="sub"
          onClick={() => accept({ product: { barcode: unknown, name: "" } })}
        >
          Add this code manually
        </button>
      )}
    </div>
  );
}
export function ProductDetails({ product: p }: { product: Product }) {
  return (
    <div className="productInfo">
      <b>
        {p.name} {p.brand && " · " + p.brand}
      </b>
      {p.label && Object.keys(p.label).length > 0 && (
        <small>
          Per 100 {p.basis ?? "g or ml"} ·{" "}
          {Object.entries(p.label)
            .map(([name, value]) =>
              name === "kcal"
                ? Math.round(value) + " kcal"
                : name + " " + Number(value.toFixed(2)) + " g",
            )
            .join(" · ")}
        </small>
      )}
      <small>
        Check the pack label ·{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href={"https://world.openfoodfacts.org/product/" + p.barcode}
        >
          Open Food Facts · {p.barcode} ↗
        </a>
      </small>
    </div>
  );
}
