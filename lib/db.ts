import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

declare global {
  var spojeniDatabazeMsRent: Pool | undefined;
  var databazeMsRentPripravena: Promise<void> | undefined;
}

export type HodnotaSql = string | number | boolean | null | Date;
export type VykonavatelSqlDotazu = {
  spustitDotaz(sql: string, values?: HodnotaSql[]): Promise<[RowDataPacket[] | ResultSetHeader, unknown]>;
};

const nazvyDatabazi: Record<string, string> = {
  users: "uzivatele",
  sessions: "prihlaseni",
  password_reset_tokens: "tokeny_obnovy_hesla",
  email_verification_tokens: "tokeny_overeni_emailu",
  offer_categories: "kategorie_nabidek",
  offers: "nabidky",
  closed_dates: "dny_mimo_provoz",
  reservations: "rezervace",
  user_addresses: "adresy_uzivatelu",
  purchases: "objednavky",
  payments: "platby",
  contact_messages: "kontaktni_zpravy",
  contact_services: "kontaktni_sluzby",
  contact_service_questions: "otazky_kontaktnich_sluzeb",
  offer_notifications: "upozorneni_nabidek",
  rate_limits: "limity_pokusu",
  name: "cele_jmeno",
  first_name: "jmeno",
  last_name: "prijmeni",
  email_verified_at: "email_overeno_at",
  deleted_at: "smazano_at",
  phone: "telefon",
  password_hash: "hash_hesla",
  role: "role_uctu",
  notify_new_offers: "upozornit_na_nove_nabidky",
  notify_new_offers_at: "upozorneni_na_nove_nabidky_od",
  unsubscribe_token: "token_odhlaseni",
  created_at: "vytvoreno_at",
  updated_at: "upraveno_at",
  token_hash: "otisk_tokenu",
  user_id: "uzivatel_id",
  expires_at: "platnost_do",
  slug: "url_nazev",
  title: "nazev",
  category: "kategorie",
  type: "typ_nabidky",
  pricing_mode: "cenovy_rezim",
  description: "popis",
  price_note: "poznamka_k_cene",
  free_delivery_district: "okres_dopravy_zdarma",
  extra_km_rate_czk: "cena_km_navic_kc",
  weekday_price_czk: "cena_pracovni_den_kc",
  weekend_price_czk: "cena_vikend_kc",
  holiday_price_czk: "cena_svatecni_den_kc",
  is_trailer: "je_vozik",
  gallery_paths: "galerie_fotek_json",
  image_path: "cesta_k_obrazku",
  is_published: "zverejneno",
  closed_on: "datum",
  note: "poznamka",
  offer_id: "nabidka_id",
  offer_title: "nazev_nabidky",
  starts_on: "datum_od",
  ends_on: "datum_do",
  extra_km: "km_navic",
  delivery_address: "adresa_dodani",
  message: "zprava",
  admin_note: "poznamka_spravce",
  status: "stav",
  label: "oznaceni",
  street: "ulice",
  city: "mesto",
  postal_code: "psc",
  is_default: "vychozi_adresa",
  reservation_id: "rezervace_id",
  reference: "cislo_reference",
  total_czk: "celkem_kc",
  purchase_id: "objednavka_id",
  amount_czk: "castka_kc",
  method: "zpusob_platby",
  paid_at: "zaplaceno_at",
  service: "sluzba",
  service_name: "nazev_sluzby",
  service_type: "typ_sluzby",
  service_id: "sluzba_id",
  question_label: "otazka",
  question_type: "typ_otazky",
  required: "povinna",
  options_json: "moznosti_json",
  active: "aktivni",
  sort_order: "poradi",
  attempts: "pocet_pokusu",
  last_error: "posledni_chyba",
  sent_at: "odeslano_at",
  bucket_key: "klic_omezeni",
  count: "pocet",
  window_started_at: "zacatek_okna_ms",
  customers: "zakaznici",
  users_created_idx: "uzivatele_vytvoreno_idx",
  sessions_user_id_idx: "prihlaseni_uzivatel_idx",
  sessions_expiry_idx: "prihlaseni_platnost_idx",
  sessions_user_fk: "prihlaseni_uzivatel_cizi_klic",
  password_reset_user_idx: "tokeny_obnovy_uzivatele_platnost_idx",
  password_reset_user_fk: "tokeny_obnovy_uzivatele_cizi_klic",
  email_verification_user_idx: "tokeny_overeni_uzivatele_platnost_idx",
  email_verification_user_fk: "tokeny_overeni_uzivatele_cizi_klic",
  offers_published_idx: "nabidky_zverejneno_vytvoreno_idx",
  closed_dates_date_idx: "dny_mimo_provoz_datum_idx",
  reservations_user_dates_idx: "rezervace_uzivatel_vytvoreno_idx",
  reservations_offer_dates_idx: "rezervace_nabidka_datum_stav_idx",
  reservations_created_idx: "rezervace_vytvoreno_idx",
  reservations_user_fk: "rezervace_uzivatel_cizi_klic",
  reservations_offer_fk: "rezervace_nabidka_cizi_klic",
  user_addresses_owner_idx: "adresy_uzivatelu_vlastnik_idx",
  user_addresses_user_fk: "adresy_uzivatelu_uzivatel_cizi_klic",
  purchases_owner_idx: "objednavky_uzivatel_vytvoreno_idx",
  purchases_user_fk: "objednavky_uzivatel_cizi_klic",
  purchases_reservation_fk: "objednavky_rezervace_cizi_klic",
  payments_order_idx: "platby_objednavka_zaplaceno_idx",
  payments_purchase_fk: "platby_objednavka_cizi_klic",
  contacts_created_idx: "kontaktni_zpravy_vytvoreno_idx",
  contact_service_questions_service_idx: "otazky_kontaktnich_sluzeb_poradi_idx",
  contact_service_questions_service_fk: "otazky_kontaktnich_sluzeb_sluzba_fk",
  offer_notification_once: "upozorneni_nabidky_uzivatel_jednou",
  notifications_status_idx: "upozorneni_nabidek_stav_idx",
  offer_notifications_offer_fk: "upozorneni_nabidky_nabidka_cizi_klic",
  offer_notifications_user_fk: "upozorneni_nabidky_uzivatel_cizi_klic"
};

const nazvyAplikace = Object.fromEntries(Object.entries(nazvyDatabazi).map(([nazevAplikace, nazevDatabaze]) => [nazevDatabaze, nazevAplikace]));

const vyctoveHodnotyDatabaze: Record<string, Record<string, Record<string, string>>> = {
  users: { role: { customer: "zakaznik", admin: "spravce" } },
  offers: {
    type: { rental: "pronajem", delivery: "dovoz", work: "prace" },
    pricing_mode: { fixed: "pevna", negotiated: "dohodou" }
  },
  reservations: { status: { pending: "ceka_na_schvaleni", confirmed: "potvrzena", declined: "odmitnuta", completed: "dokoncena" } },
  purchases: { status: { open: "otevrena", paid: "zaplacena", cancelled: "zrusena" } },
  payments: { method: { cash: "hotove", transfer: "prevodem", card: "kartou", other: "jiny" } },
  contact_services: { service_type: { rental: "pronajem", delivery: "dovoz", work: "prace", general: "obecne" } },
  contact_service_questions: { question_type: { text: "kratky_text", textarea: "dlouhy_text", number: "cislo", date: "datum", select: "vyber", checkbox: "zaskrtavaci" } },
  offer_notifications: { status: { pending: "ceka_na_odeslani", sent: "odeslano", failed: "chyba", cancelled: "zruseno" } }
};

const vyctoveHodnotyAplikace = new Map<string, string>();
for (const fields of Object.values(vyctoveHodnotyDatabaze)) {
  for (const values of Object.values(fields)) {
    for (const [hodnotaAplikace, hodnotaDatabaze] of Object.entries(values)) vyctoveHodnotyAplikace.set(hodnotaDatabaze, hodnotaAplikace);
  }
}

function kontextVyctu(sql: string, offset: number) {
  const before = sql.slice(0, offset);
  const poleAktualni = before.match(/(?:([a-z_]+)\.)?(role|status|method|pricing_mode|service_type|question_type)\s*(?:=|!=|<>|WHEN)\s*$/i) ||
    before.match(/(?:([a-z_]+)\.)?(role|status|method|pricing_mode|service_type|question_type)\s+IN\s*\([^)]*$/i);
  if (poleAktualni) {
    const table = poleAktualni[1] || [...before.matchAll(/\b(?:FROM|JOIN|UPDATE|INTO)\s+([a-z_]+)/gi)].at(-1)?.[1];
    if (table) return { table: nazvyAplikace[table] || table, field: poleAktualni[2].toLowerCase() };
  }

  const insert = sql.match(/\bINSERT(?:\s+IGNORE)?\s+INTO\s+([a-z_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
  if (insert) {
    const zacatekHodnot = insert.index! + insert[0].indexOf(insert[3]);
    if (offset >= zacatekHodnot && offset < zacatekHodnot + insert[3].length) {
      const indexHodnoty = insert[3].slice(0, offset - zacatekHodnot).split(",").length - 1;
      const column = insert[2].split(",")[indexHodnoty]?.trim().replace(/`/g, "");
      const table = nazvyAplikace[insert[1]] || insert[1];
      if (column && vyctoveHodnotyDatabaze[table]?.[column]) return { table, field: column };
    }
  }
  return null;
}

function prelozitDotazDoDatabaze(sql: string) {
  return sql.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|[A-Za-z_][A-Za-z0-9_]*/g, (tokenAktualni, offset: number) => {
    if (tokenAktualni.startsWith("'")) {
      const context = kontextVyctu(sql, offset);
      const translated = context ? vyctoveHodnotyDatabaze[context.table]?.[context.field]?.[tokenAktualni.slice(1, -1)] : undefined;
      return translated ? `'${translated}'` : tokenAktualni;
    }
    if (tokenAktualni.startsWith('"') || tokenAktualni.startsWith("`")) return tokenAktualni;
    if (tokenAktualni.toLowerCase() === "count" && /^\s*\(/.test(sql.slice(offset + tokenAktualni.length))) return tokenAktualni;
    return nazvyDatabazi[tokenAktualni.toLowerCase()] || tokenAktualni;
  });
}

function prelozitHodnotyDoDatabaze(sql: string, values: HodnotaSql[]) {
  const mapped = [...values];
  const nahraditNaPozici = (index: number, table: string, poleAktualni: string) => {
    const enums = vyctoveHodnotyDatabaze[table]?.[poleAktualni];
    const hodnotaAktualni = mapped[index];
    if (enums && typeof hodnotaAktualni === "string" && enums[hodnotaAktualni]) mapped[index] = enums[hodnotaAktualni];
  };

  const vyrazyParametru = [
    /(?:([a-z_]+)\.)?(role|status|method|pricing_mode|service_type|question_type)\s*(?:=|!=|<>)\s*\?/gi,
    /(?:([a-z_]+)\.)?(role|status|method|pricing_mode|service_type|question_type)\s+IN\s*\(([^)]*)\)/gi
  ];
  for (const expression of vyrazyParametru) for (const match of sql.matchAll(expression)) {
    const table = match[1] || [...sql.slice(0, match.index).matchAll(/\b(?:FROM|JOIN|UPDATE|INTO)\s+([a-z_]+)/gi)].at(-1)?.[1];
    if (!table) continue;
    const logickaTabulka = nazvyAplikace[table] || table;
    const indexPrvnihoParametru = (sql.slice(0, match.index).match(/\?/g) || []).length;
    const pocetParametru = match[3] === undefined ? 1 : (match[3].match(/\?/g) || []).length;
    for (let index = 0; index < pocetParametru; index++) {
      nahraditNaPozici(indexPrvnihoParametru + index, logickaTabulka, match[2].toLowerCase());
    }
  }

  const insert = sql.match(/\bINSERT(?:\s+IGNORE)?\s+INTO\s+([a-z_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
  if (insert) {
    const table = nazvyAplikace[insert[1]] || insert[1];
    const columns = insert[2].split(",").map((column) => column.trim());
    const hodnotyPred = sql.slice(0, insert.index! + insert[0].indexOf(insert[3]));
    const posunParametru = (hodnotyPred.match(/\?/g) || []).length;
    columns.forEach((column, index) => {
      const vyrazHodnoty = insert[3].split(",")[index]?.trim();
      if (vyrazHodnoty === "?") nahraditNaPozici(posunParametru + index, table, column);
    });
  }
  return mapped;
}

function prelozitRadkyDoAplikace(vysledekAktualni: RowDataPacket[] | ResultSetHeader) {
  if (!Array.isArray(vysledekAktualni)) return vysledekAktualni;
  return vysledekAktualni.map((radekAktualni) => {
    const restored: Record<string, unknown> = {};
    for (const [klicAktualni, hodnotaAktualni] of Object.entries(radekAktualni)) {
      const klicAplikace = nazvyAplikace[klicAktualni] || klicAktualni;
      const jeVyctovePole = klicAplikace === "role" || klicAplikace === "status" || klicAplikace === "purchaseStatus" || klicAplikace === "method" || klicAplikace === "type" || klicAplikace === "pricingMode" || klicAplikace === "serviceType" || klicAplikace === "questionType";
      restored[klicAplikace] = jeVyctovePole && typeof hodnotaAktualni === "string" ? vyctoveHodnotyAplikace.get(hodnotaAktualni) || hodnotaAktualni : hodnotaAktualni;
    }
    return restored as RowDataPacket;
  });
}

function ziskatSpojeniSDatabazi() {
  if (globalThis.spojeniDatabazeMsRent) return globalThis.spojeniDatabazeMsRent;
  const host = process.env.DB_HOST;
  const database = process.env.DB_NAME;
  const uzivatelAktualni = process.env.DB_USER;
  const hesloAktualni = process.env.DB_PASSWORD;
  const port = Number(process.env.DB_PORT || "3306");
  if (!host || !database || !uzivatelAktualni || !hesloAktualni || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Chybí připojení k databázi. Doplňte DB_HOST, DB_NAME, DB_USER a DB_PASSWORD do .env.local.");
  }

  const ssl = process.env.DB_SSL === "false" ? undefined : {
    rejectUnauthorized: true,
    minVersion: "TLSv1.2" as const,
    ...(process.env.DB_SSL_SERVERNAME ? { servername: process.env.DB_SSL_SERVERNAME } : {})
  };
  globalThis.spojeniDatabazeMsRent = mysql.createPool({
    host,
    port,
    database,
    user: uzivatelAktualni,
    password: hesloAktualni,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 64,
    ssl,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true
  });
  return globalThis.spojeniDatabazeMsRent;
}

const schema = [
  `CREATE TABLE IF NOT EXISTS uzivatele (
    id VARCHAR(36) PRIMARY KEY,
    cele_jmeno VARCHAR(101) NOT NULL,
    jmeno VARCHAR(50) NOT NULL DEFAULT '',
    prijmeni VARCHAR(50) NOT NULL DEFAULT '',
    email VARCHAR(254) NOT NULL UNIQUE,
    email_overeno_at DATETIME NULL,
    smazano_at DATETIME NULL,
    telefon VARCHAR(30) NOT NULL DEFAULT '',
    hash_hesla VARCHAR(255) NOT NULL,
    role_uctu ENUM('zakaznik', 'spravce') NOT NULL DEFAULT 'zakaznik',
    upozornit_na_nove_nabidky TINYINT(1) NOT NULL DEFAULT 0,
    upozorneni_na_nove_nabidky_od DATETIME NULL,
    token_odhlaseni VARCHAR(64) NOT NULL UNIQUE,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX uzivatele_vytvoreno_idx (vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS prihlaseni (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX prihlaseni_uzivatel_idx (uzivatel_id),
    INDEX prihlaseni_platnost_idx (platnost_do),
    CONSTRAINT prihlaseni_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS tokeny_obnovy_hesla (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX tokeny_obnovy_uzivatele_platnost_idx (uzivatel_id, platnost_do),
    CONSTRAINT tokeny_obnovy_uzivatele_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS tokeny_overeni_emailu (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    email VARCHAR(254) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX tokeny_overeni_uzivatele_platnost_idx (uzivatel_id, platnost_do),
    CONSTRAINT tokeny_overeni_uzivatele_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS nabidky (
    id VARCHAR(36) PRIMARY KEY,
    url_nazev VARCHAR(120) NOT NULL UNIQUE,
    nazev VARCHAR(90) NOT NULL,
    kategorie VARCHAR(50) NOT NULL,
    typ_nabidky ENUM('pronajem', 'dovoz', 'prace') NOT NULL DEFAULT 'pronajem',
    cenovy_rezim ENUM('pevna', 'dohodou') NOT NULL DEFAULT 'pevna',
    popis TEXT NOT NULL,
    poznamka_k_cene VARCHAR(120) NOT NULL DEFAULT '',
    okres_dopravy_zdarma VARCHAR(100) NOT NULL DEFAULT 'Děčín',
    cena_km_navic_kc INT UNSIGNED NOT NULL DEFAULT 5,
    cena_pracovni_den_kc INT NULL,
    cena_vikend_kc INT NULL,
    cena_svatecni_den_kc INT NULL,
    je_vozik TINYINT(1) NOT NULL DEFAULT 0,
    galerie_fotek_json LONGTEXT NULL,
    cesta_k_obrazku VARCHAR(255) NOT NULL,
    zverejneno TINYINT(1) NOT NULL DEFAULT 0,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    upraveno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX nabidky_zverejneno_vytvoreno_idx (zverejneno, vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kategorie_nabidek (
    id VARCHAR(36) PRIMARY KEY,
    kategorie VARCHAR(50) NOT NULL UNIQUE,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kategorie_nabidek_vytvoreno_idx (vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS dny_mimo_provoz (
    id VARCHAR(36) PRIMARY KEY,
    datum CHAR(10) NOT NULL UNIQUE,
    poznamka VARCHAR(120) NOT NULL DEFAULT '',
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX dny_mimo_provoz_datum_idx (datum)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS rezervace (
    id VARCHAR(36) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    nabidka_id VARCHAR(36) NULL,
    nazev_nabidky VARCHAR(90) NOT NULL,
    datum_od CHAR(10) NOT NULL,
    datum_do CHAR(10) NOT NULL,
    km_navic INT UNSIGNED NOT NULL DEFAULT 0,
    adresa_dodani VARCHAR(180) NOT NULL DEFAULT '',
    zprava VARCHAR(1000) NOT NULL DEFAULT '',
    poznamka_spravce VARCHAR(1200) NOT NULL DEFAULT '',
    stav ENUM('ceka_na_schvaleni', 'potvrzena', 'odmitnuta', 'dokoncena') NOT NULL DEFAULT 'ceka_na_schvaleni',
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    upraveno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX rezervace_uzivatel_vytvoreno_idx (uzivatel_id, vytvoreno_at),
    INDEX rezervace_nabidka_datum_stav_idx (nabidka_id, datum_od, datum_do, stav),
    INDEX rezervace_vytvoreno_idx (vytvoreno_at),
    CONSTRAINT rezervace_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE,
    CONSTRAINT rezervace_nabidka_cizi_klic FOREIGN KEY (nabidka_id) REFERENCES nabidky(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS adresy_uzivatelu (
    id VARCHAR(36) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    oznaceni VARCHAR(40) NOT NULL,
    ulice VARCHAR(100) NOT NULL,
    mesto VARCHAR(80) NOT NULL,
    psc VARCHAR(12) NOT NULL,
    vychozi_adresa TINYINT(1) NOT NULL DEFAULT 0,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX adresy_uzivatelu_vlastnik_idx (uzivatel_id, vychozi_adresa, vytvoreno_at),
    CONSTRAINT adresy_uzivatelu_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS objednavky (
    id VARCHAR(36) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    rezervace_id VARCHAR(36) NULL UNIQUE,
    cislo_reference VARCHAR(24) NOT NULL UNIQUE,
    nazev_nabidky VARCHAR(90) NOT NULL,
    celkem_kc BIGINT NULL,
    stav ENUM('otevrena', 'zaplacena', 'zrusena') NOT NULL DEFAULT 'otevrena',
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    upraveno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX objednavky_uzivatel_vytvoreno_idx (uzivatel_id, vytvoreno_at),
    CONSTRAINT objednavky_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE,
    CONSTRAINT objednavky_rezervace_cizi_klic FOREIGN KEY (rezervace_id) REFERENCES rezervace(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS platby (
    id VARCHAR(36) PRIMARY KEY,
    objednavka_id VARCHAR(36) NOT NULL,
    castka_kc BIGINT NOT NULL,
    zpusob_platby ENUM('hotove', 'prevodem', 'kartou', 'jiny') NOT NULL,
    cislo_reference VARCHAR(120) NOT NULL DEFAULT '',
    zaplaceno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX platby_objednavka_zaplaceno_idx (objednavka_id, zaplaceno_at),
    CONSTRAINT platby_objednavka_cizi_klic FOREIGN KEY (objednavka_id) REFERENCES objednavky(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kontaktni_zpravy (
    id VARCHAR(36) PRIMARY KEY,
    cele_jmeno VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL,
    telefon VARCHAR(30) NOT NULL DEFAULT '',
    sluzba VARCHAR(100) NOT NULL DEFAULT '',
    zprava VARCHAR(2000) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kontaktni_zpravy_vytvoreno_idx (vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kontaktni_sluzby (
    id VARCHAR(36) PRIMARY KEY,
    nazev_sluzby VARCHAR(100) NOT NULL UNIQUE,
    typ_sluzby ENUM('pronajem', 'dovoz', 'prace', 'obecne') NOT NULL DEFAULT 'obecne',
    aktivni TINYINT(1) NOT NULL DEFAULT 1,
    poradi SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kontaktni_sluzby_zobrazeni_idx (aktivni, poradi, nazev_sluzby)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS otazky_kontaktnich_sluzeb (
    id VARCHAR(36) PRIMARY KEY,
    sluzba_id VARCHAR(36) NOT NULL,
    otazka VARCHAR(120) NOT NULL,
    typ_otazky ENUM('kratky_text', 'dlouhy_text', 'cislo', 'datum', 'vyber', 'zaskrtavaci') NOT NULL,
    povinna TINYINT(1) NOT NULL DEFAULT 0,
    moznosti_json LONGTEXT NOT NULL,
    poradi SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX otazky_kontaktnich_sluzeb_poradi_idx (sluzba_id, poradi),
    CONSTRAINT otazky_kontaktnich_sluzeb_sluzba_fk FOREIGN KEY (sluzba_id) REFERENCES kontaktni_sluzby(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS upozorneni_nabidek (
    id VARCHAR(36) PRIMARY KEY,
    nabidka_id VARCHAR(36) NOT NULL,
    uzivatel_id VARCHAR(36) NOT NULL,
    stav ENUM('ceka_na_odeslani', 'odeslano', 'chyba', 'zruseno') NOT NULL DEFAULT 'ceka_na_odeslani',
    pocet_pokusu INT NOT NULL DEFAULT 0,
    posledni_chyba VARCHAR(300) NOT NULL DEFAULT '',
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    odeslano_at DATETIME NULL,
    UNIQUE KEY upozorneni_nabidky_uzivatel_jednou (nabidka_id, uzivatel_id),
    INDEX upozorneni_nabidek_stav_idx (stav),
    CONSTRAINT upozorneni_nabidky_nabidka_cizi_klic FOREIGN KEY (nabidka_id) REFERENCES nabidky(id) ON DELETE CASCADE,
    CONSTRAINT upozorneni_nabidky_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zaznamy_souhlasu_cookies (
    otisk_navstevnika CHAR(64) PRIMARY KEY,
    analytika_povolena TINYINT(1) NOT NULL DEFAULT 0,
    verze_souhlasu VARCHAR(24) NOT NULL,
    souhlas_udel_at DATETIME NULL,
    souhlas_odvolan_at DATETIME NULL,
    rozhodnuto_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX souhlasy_cookies_rozhodnuto_idx (rozhodnuto_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS limity_pokusu (
    klic_omezeni VARCHAR(191) PRIMARY KEY,
    pocet INT NOT NULL,
    zacatek_okna_ms BIGINT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

async function zajistitSloupecDatabaze(pool: Pool, table: string, column: string, definition: string) {
  const [radkyAktualni] = await pool.execute<RowDataPacket[]>(
    "SELECT COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [table]
  );
  if ((radkyAktualni as { columnName: string }[]).some((radekAktualni) => radekAktualni.columnName === column)) return;
  try {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  } catch (chybaAktualni) {
    if ((chybaAktualni as { code?: string }).code !== "ER_DUP_FIELDNAME") throw chybaAktualni;
  }
}

async function pripravitDatabazi() {
  if (!globalThis.databazeMsRentPripravena) {
    globalThis.databazeMsRentPripravena = (async () => {
      const pool = ziskatSpojeniSDatabazi();
      const [predchoziTabulkaSluzeb] = await pool.execute<RowDataPacket[]>(
        "SELECT COUNT(*) AS pocet FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
        ["kontaktni_sluzby"]
      );
      const novaTabulkaSluzeb = Number((predchoziTabulkaSluzeb as { pocet: number }[])[0]?.pocet || 0) === 0;
      for (const statement of schema) await pool.query(statement);
      if (novaTabulkaSluzeb) {
        const vychoziSluzby = [
          ["Půjčení techniky", "pronajem", 1],
          ["Dovoz materiálu", "dovoz", 2],
          ["Bagrování", "prace", 3],
          ["Sekání trávy", "prace", 4],
          ["Jiný požadavek", "obecne", 5]
        ] as const;
        for (const [nazev, typ, poradi] of vychoziSluzby) {
          await pool.execute("INSERT IGNORE INTO kontaktni_sluzby (id, nazev_sluzby, typ_sluzby, aktivni, poradi) VALUES (UUID(), ?, ?, 1, ?)", [nazev, typ, poradi]);
        }
      }
      await pool.query(
        "INSERT IGNORE INTO kategorie_nabidek (id, kategorie) SELECT UUID(), kategorie FROM nabidky GROUP BY kategorie"
      );
      await pool.query("ALTER TABLE nabidky MODIFY COLUMN typ_nabidky ENUM('pronajem', 'dovoz', 'prace') NOT NULL DEFAULT 'pronajem'");
      await zajistitSloupecDatabaze(pool, "nabidky", "je_vozik", "TINYINT(1) NOT NULL DEFAULT 0");
      await zajistitSloupecDatabaze(pool, "nabidky", "galerie_fotek_json", "LONGTEXT NULL");
      await zajistitSloupecDatabaze(pool, "nabidky", "cenovy_rezim", "ENUM('pevna', 'dohodou') NOT NULL DEFAULT 'pevna'");
      await zajistitSloupecDatabaze(pool, "nabidky", "okres_dopravy_zdarma", "VARCHAR(100) NOT NULL DEFAULT 'Děčín'");
      await zajistitSloupecDatabaze(pool, "nabidky", "cena_km_navic_kc", "INT UNSIGNED NOT NULL DEFAULT 5");
      await zajistitSloupecDatabaze(pool, "rezervace", "km_navic", "INT UNSIGNED NOT NULL DEFAULT 0");
      const now = new Date().toISOString();
      await pool.execute(prelozitDotazDoDatabaze("DELETE FROM password_reset_tokens WHERE expires_at <= ?"), [now]);
      await pool.execute(prelozitDotazDoDatabaze("DELETE FROM email_verification_tokens WHERE expires_at <= ?"), [now]);
      await pool.execute(prelozitDotazDoDatabaze("DELETE FROM rate_limits WHERE window_started_at < ?"), [Date.now() - 24 * 60 * 60 * 1000]);
    })();
  }
  await globalThis.databazeMsRentPripravena;
}

export async function nacistRadky<T = RowDataPacket>(sql: string, values: HodnotaSql[] = []) {
  await pripravitDatabazi();
  const [radkyAktualni] = await ziskatSpojeniSDatabazi().execute(prelozitDotazDoDatabaze(sql), prelozitHodnotyDoDatabaze(sql, values) as never[]);
  return prelozitRadkyDoAplikace(radkyAktualni as RowDataPacket[] | ResultSetHeader) as unknown as T[];
}

export async function nacistRadek<T = RowDataPacket>(sql: string, values: HodnotaSql[] = []) {
  const radkyAktualni = await nacistRadky<T>(sql, values);
  return radkyAktualni[0];
}

export async function spustitDotaz(sql: string, values: HodnotaSql[] = []) {
  await pripravitDatabazi();
  const [vysledekAktualni] = await ziskatSpojeniSDatabazi().execute(prelozitDotazDoDatabaze(sql), prelozitHodnotyDoDatabaze(sql, values) as never[]);
  return vysledekAktualni as ResultSetHeader;
}

export async function vTransakci<T>(work: (connection: VykonavatelSqlDotazu) => Promise<T>): Promise<T> {
  await pripravitDatabazi();
  const connection = await ziskatSpojeniSDatabazi().getConnection();
  await connection.beginTransaction();
  try {
    const vykonavatelTransakce: VykonavatelSqlDotazu = {
      async spustitDotaz(sql, values = []) {
        const [radkyAktualni, fields] = await connection.execute(prelozitDotazDoDatabaze(sql), prelozitHodnotyDoDatabaze(sql, values) as never[]);
        return [prelozitRadkyDoAplikace(radkyAktualni as RowDataPacket[] | ResultSetHeader), fields];
      }
    };
    const vysledekAktualni = await work(vykonavatelTransakce);
    await connection.commit();
    return vysledekAktualni;
  } catch (chybaAktualni) {
    await connection.rollback();
    throw chybaAktualni;
  } finally {
    connection.release();
  }
}
