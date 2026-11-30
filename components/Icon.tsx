import {
  Clock3,
  Construction,
  House,
  Mail,
  MessageCircle,
  MapPin,
  Moon,
  Phone,
  Sun,
  Truck,
  Wrench,
  type LucideIcon
} from "lucide-react";

type NazevIkony = "trailer" | "truck" | "excavator" | "pin" | "house" | "clock" | "phone" | "mail" | "message" | "sun" | "moon";

type VlastnostiIkony = {
  name: NazevIkony;
  size?: number;
};

const icons: Record<NazevIkony, LucideIcon> = {
  trailer: Wrench,
  truck: Truck,
  excavator: Construction,
  pin: MapPin,
  house: House,
  clock: Clock3,
  phone: Phone,
  mail: Mail,
  message: MessageCircle,
  sun: Sun,
  moon: Moon
};

export default function Ikona({ name: jmenoAktualni, size = 18 }: VlastnostiIkony) {
  const Component = icons[jmenoAktualni];
  return <Component size={size} strokeWidth={1.8} aria-hidden="true" focusable="false" />;
}
