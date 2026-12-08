// Jula's browser verification covers the entire category on the recorded date.
export function mergeJula(catalog, manual, now = Date.now()) {
  const fresh = rows => rows.filter(p => p.store === 'Jula' &&
    Number.isFinite(Date.parse(p.checked)) && now - Date.parse(p.checked) < 7 * 86400000);
  const observed = fresh(manual);
  const automatic = fresh(catalog);
  const newest = rows => rows.reduce((date, p) => p.checked > date ? p.checked : date, '');
  const date = newest(observed);
  const selected = date && date >= newest(automatic) ? observed : automatic;
  return [...catalog.filter(p => p.store !== 'Jula'), ...selected.filter(p => p.checked === newest(selected))];
}
