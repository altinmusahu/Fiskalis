/**
 * The company that operates Fiskalis, as entered in the Swiss commercial register.
 * Source: https://www.zefix.ch/en/search/entity/list/firm/1619876
 */
export const COMPANY = {
  name: "FRON Sàrl",
  street: "Route du Tronchet 2",
  postalCode: "1870",
  town: "Monthey",
  /** Swiss business identification number (UID / IDE / IDI). */
  uid: "CHE-233.601.153",
  /** Support and privacy contact (not from the register). */
  email: "info@fiskalis.ch",
} as const;

/** "Route du Tronchet 2, 1870 Monthey" — append the country in the reader's language. */
export const COMPANY_ADDRESS = `${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.town}`;
