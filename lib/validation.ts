import { z } from "zod";
import { splnujeHesloPravidla, TEXT_PRAVIDEL_HESLA } from "@/lib/password-policy";

const emailAktualni = z.string().trim().max(254).email().transform((hodnotaAktualni) => hodnotaAktualni.toLowerCase());
const telefonAktualni = z.string().trim().regex(/^[+0-9 ()-]{8,30}$/);
const noveHeslo = z.string().max(128).refine(splnujeHesloPravidla, TEXT_PRAVIDEL_HESLA);

export const udajeRegistrace = z.object({
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  email: emailAktualni,
  phone: telefonAktualni,
  password: noveHeslo,
  notifyNewOffers: z.boolean().optional().default(false)
});

export const udajePrihlaseni = z.object({
  email: emailAktualni,
  password: z.string().min(1).max(128)
});

export const zadostONoveHeslo = z.object({ email: emailAktualni });

export const udajeNovehoHesla = z.object({
  token: z.string().min(32).max(128),
  password: noveHeslo
});

export const udajeOvereniEmailu = z.object({ token: z.string().min(32).max(128) });

export const udajeZmenyEmailu = z.object({ email: emailAktualni, password: z.string().min(1).max(128) });

export const udajeZmenyHesla = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: noveHeslo
});

export const udajeSmazaniUctu = z.object({ password: z.string().min(1).max(128) });

export const udajeKontaktniPoptavky = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailAktualni,
  phone: z.string().trim().max(30).optional().default(""),
  service: z.string().trim().max(100).optional().default(""),
  area: z.string().trim().max(120).optional().default(""),
  obstacles: z.string().trim().max(500).optional().default(""),
  access: z.string().trim().max(500).optional().default(""),
  requestedTerm: z.string().trim().max(120).optional().default(""),
  quantity: z.string().trim().max(160).optional().default(""),
  deliveryLocation: z.string().trim().max(160).optional().default(""),
  customAnswers: z.record(z.string(), z.union([z.string().trim().max(500), z.boolean()])).optional().default({}),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(200).optional().default("")
});

export const udajeRezervace = z.object({
  offerId: z.string().trim().min(1).max(64),
  addressId: z.string().trim().max(64).optional(),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  extraKm: z.preprocess((hodnotaAktualni) => hodnotaAktualni === "" || hodnotaAktualni == null ? 0 : Number(hodnotaAktualni), z.number().int().min(0).max(20000)),
  deliveryAddress: z.string().trim().max(180).optional().default(""),
  message: z.string().trim().max(1000).optional().default("")
});

export const udajeProfilu = z.object({
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  phone: telefonAktualni
});

export const udajeAdresy = z.object({
  label: z.string().trim().min(2).max(40),
  street: z.string().trim().min(3).max(100),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(4).max(12),
  isDefault: z.boolean().optional().default(false)
});

export const udajeNastaveniOznameni = z.object({ notifyNewOffers: z.boolean() });

export const udajeNabidky = z.object({
  title: z.string().trim().min(2).max(90),
  category: z.string().trim().min(2).max(50),
  type: z.enum(["rental", "delivery", "work"]),
  pricingMode: z.enum(["fixed", "negotiated"]),
  description: z.string().trim().min(10).max(1600),
  priceNote: z.string().trim().max(120).optional().default(""),
  isTrailer: z.enum(["true", "false"]).transform((hodnotaAktualni) => hodnotaAktualni === "true"),
  extraKmRateCzk: z.preprocess((hodnotaAktualni) => hodnotaAktualni === "" || hodnotaAktualni == null ? 5 : Number(hodnotaAktualni), z.number().int().min(0).max(1000000)),
  weekdayPriceCzk: z.preprocess((hodnotaAktualni) => hodnotaAktualni === "" || hodnotaAktualni == null ? null : Number(hodnotaAktualni), z.number().int().min(0).max(10000000).nullable()),
  weekendPriceCzk: z.preprocess((hodnotaAktualni) => hodnotaAktualni === "" || hodnotaAktualni == null ? null : Number(hodnotaAktualni), z.number().int().min(0).max(10000000).nullable()),
  holidayPriceCzk: z.preprocess((hodnotaAktualni) => hodnotaAktualni === "" || hodnotaAktualni == null ? null : Number(hodnotaAktualni), z.number().int().min(0).max(10000000).nullable()),
  isPublished: z.enum(["true", "false"]).transform((hodnotaAktualni) => hodnotaAktualni === "true")
});

export const udajeZmenyStavuRezervace = z.object({
  status: z.enum(["pending", "confirmed", "declined", "completed"]),
  adminNote: z.string().trim().max(1200).optional().default("")
});

export const udajePlatby = z.object({
  totalCzk: z.number().int().safe().min(1).max(3660000000),
  amountCzk: z.number().int().safe().min(1).max(3660000000),
  method: z.enum(["cash", "transfer", "card", "other"]),
  reference: z.string().trim().max(120).optional().default("")
});
