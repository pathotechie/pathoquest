// Parse CSV text (RFC 4180 style) into rows of strings. Blank rows are dropped.
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const endRow = () => { row.push(field); rows.push(row); row = []; field = ''; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; endRow(); }
    else field += ch;
  }
  if (field || row.length) endRow();
  return rows.filter(r => r.some(f => f.trim() !== ''));
}
