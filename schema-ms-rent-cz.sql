SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS uzivatele (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS prihlaseni (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX prihlaseni_uzivatel_idx (uzivatel_id),
    INDEX prihlaseni_platnost_idx (platnost_do),
    CONSTRAINT prihlaseni_uzivatel_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tokeny_obnovy_hesla (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX tokeny_obnovy_uzivatele_platnost_idx (uzivatel_id, platnost_do),
    CONSTRAINT tokeny_obnovy_uzivatele_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tokeny_overeni_emailu (
    otisk_tokenu VARCHAR(64) PRIMARY KEY,
    uzivatel_id VARCHAR(36) NOT NULL,
    email VARCHAR(254) NOT NULL,
    platnost_do VARCHAR(40) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX tokeny_overeni_uzivatele_platnost_idx (uzivatel_id, platnost_do),
    CONSTRAINT tokeny_overeni_uzivatele_cizi_klic FOREIGN KEY (uzivatel_id) REFERENCES uzivatele(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS nabidky (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kategorie_nabidek (
    id VARCHAR(36) PRIMARY KEY,
    kategorie VARCHAR(50) NOT NULL UNIQUE,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kategorie_nabidek_vytvoreno_idx (vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dny_mimo_provoz (
    id VARCHAR(36) PRIMARY KEY,
    datum CHAR(10) NOT NULL UNIQUE,
    poznamka VARCHAR(120) NOT NULL DEFAULT '',
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX dny_mimo_provoz_datum_idx (datum)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rezervace (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS adresy_uzivatelu (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS objednavky (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS platby (
    id VARCHAR(36) PRIMARY KEY,
    objednavka_id VARCHAR(36) NOT NULL,
    castka_kc BIGINT NOT NULL,
    zpusob_platby ENUM('hotove', 'prevodem', 'kartou', 'jiny') NOT NULL,
    cislo_reference VARCHAR(120) NOT NULL DEFAULT '',
    zaplaceno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX platby_objednavka_zaplaceno_idx (objednavka_id, zaplaceno_at),
    CONSTRAINT platby_objednavka_cizi_klic FOREIGN KEY (objednavka_id) REFERENCES objednavky(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kontaktni_zpravy (
    id VARCHAR(36) PRIMARY KEY,
    cele_jmeno VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL,
    telefon VARCHAR(30) NOT NULL DEFAULT '',
    sluzba VARCHAR(100) NOT NULL DEFAULT '',
    zprava VARCHAR(2000) NOT NULL,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kontaktni_zpravy_vytvoreno_idx (vytvoreno_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kontaktni_sluzby (
    id VARCHAR(36) PRIMARY KEY,
    nazev_sluzby VARCHAR(100) NOT NULL UNIQUE,
    typ_sluzby ENUM('pronajem', 'dovoz', 'prace', 'obecne') NOT NULL DEFAULT 'obecne',
    aktivni TINYINT(1) NOT NULL DEFAULT 1,
    poradi SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    vytvoreno_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX kontaktni_sluzby_zobrazeni_idx (aktivni, poradi, nazev_sluzby)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otazky_kontaktnich_sluzeb (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO kontaktni_sluzby (id, nazev_sluzby, typ_sluzby, aktivni, poradi) VALUES
  (UUID(), 'Půjčení techniky', 'pronajem', 1, 1),
  (UUID(), 'Dovoz materiálu', 'dovoz', 1, 2),
  (UUID(), 'Bagrování', 'prace', 1, 3),
  (UUID(), 'Sekání trávy', 'prace', 1, 4),
  (UUID(), 'Jiný požadavek', 'obecne', 1, 5);

CREATE TABLE IF NOT EXISTS upozorneni_nabidek (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS zaznamy_souhlasu_cookies (
    otisk_navstevnika CHAR(64) PRIMARY KEY,
    analytika_povolena TINYINT(1) NOT NULL DEFAULT 0,
    verze_souhlasu VARCHAR(24) NOT NULL,
    souhlas_udel_at DATETIME NULL,
    souhlas_odvolan_at DATETIME NULL,
    rozhodnuto_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX souhlasy_cookies_rozhodnuto_idx (rozhodnuto_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS limity_pokusu (
    klic_omezeni VARCHAR(191) PRIMARY KEY,
    pocet INT NOT NULL,
    zacatek_okna_ms BIGINT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

