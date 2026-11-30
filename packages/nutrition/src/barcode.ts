export function normalizeBarcode(value: string): string {
  const barcode = value.replace(/\D/g, "");
  if (barcode.length < 8 || barcode.length > 14) throw new Error("Invalid barcode");
  return barcode;
}

export function barcodeMatchKey(barcode: string): string {
  return /^(?:\d{8}|\d{12,14})$/.test(barcode) ? barcode.padStart(14, "0") : barcode;
}
