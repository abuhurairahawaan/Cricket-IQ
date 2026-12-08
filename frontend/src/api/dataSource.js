// Remembers which data source the app is using right now.
// "csv"     = the original dataset (this is ALWAYS the default)
// "scraped" = data scraped from Wikipedia
let current = "csv";

export function getDataSource() {
  return current;
}

export function setDataSourceValue(value) {
  current = value === "scraped" ? "scraped" : "csv";
}
