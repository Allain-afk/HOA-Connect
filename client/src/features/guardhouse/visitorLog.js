export const PURPOSE_LABEL = {
  delivery: "Delivery",
  meeting: "Meeting",
  guest: "Guest",
  service: "Service",
  other: "Other",
};

export const purposeLabel = (purpose) => PURPOSE_LABEL[purpose] ?? purpose;

export const RECORDED_VIA_LABEL = {
  "qr-self-checkin": "QR self check-in",
  "guard-manual": "Manual (guard)",
};

export const recordedViaLabel = (value) => RECORDED_VIA_LABEL[value] ?? value ?? "—";

export const formatLogTime = (iso) => new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });

export const formatLogDate = (iso) =>
  new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

export const formatLogDateTime = (iso) => new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

// Visitor-typed text ends up in spreadsheets: a leading = + - @ would run as a formula.
export function csvCell(value) {
  if (value == null) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function visitorCsv(rows) {
  const header = ["entered_at", "visitor_name", "purpose", "unit_number", "vehicle_plate", "phone", "status", "pass_label", "log_id"];
  const lines = rows.map((row) =>
    [
      row.entered_at,
      row.visitor_name,
      row.purpose,
      row.unit_number,
      row.vehicle_plate,
      row.phone,
      row.pass_status_at_entry,
      row.visitor_passes?.label,
      row.id,
    ]
      .map(csvCell)
      .join(",")
  );
  return [header.join(","), ...lines].join("\n");
}
