import React, { useCallback, useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  FileCheck2,
  LogOut,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

/*********************************
 *  BRANDING / THEME (safe, small)
 *********************************/

type DomainId = "cyber" | "tax" | "core" | "procure" | "reg";
type SessionStatus = "upcoming" | "completed" | "cancelled";

type BrandColors = { primary: string; accent: string };
type Brand = { name: string; tagline: string; colors: BrandColors; logoDataUrl: string | null };

const LS_BRAND = "odx_brand_v8";

const DEFAULT_BRAND: Brand = {
  name: "Sahakar Sarathi",
  tagline: "साथ जुड़ें, साथ बढ़ें",
  colors: { primary: "#2F6F3F", accent: "#F28C28" },
  logoDataUrl: null,
};

const SLOT_DURATION_MINUTES = 30;
const PACKAGE_HOURS = [1, 4, 10, 20] as const;

const LS_USER = "odx_user_v8";
const LS_USERS = "odx_users_v8";
const LS_PURCHASES = "odx_purchases_v8";
const LS_SESSIONS = "odx_sessions_v8";
const LS_EXPERTS = "odx_experts_v8";
const LS_EXPERT_SLOTS = "odx_explicit_windows_v8";
const LS_FEEDBACK = "odx_feedback_v8";
const LS_PKG_MULT = "odx_pkg_mult_v3";

type BaseUser = {
  id: string;
  username: string;
  password: string;
  name: string;
  email: string;
  active: boolean;
};

type ClientUser = BaseUser & { role: "client" };
type ExpertUser = BaseUser & { role: "expert"; expertId: string };
type AdminUser = BaseUser & { role: "admin" };
type AnyUser = ClientUser | ExpertUser | AdminUser;

type Expert = {
  id: string;
  name: string;
  domain: DomainId;
  description: string;
  experience: string;
  rating: number;
  rate: number;
  dayStart: string;
  dayEnd: string;
  workdays: number[];
};

type Purchase = {
  id: string;
  userId: string;
  expertId: string;
  packageHours: number;
  hoursRemaining: number;
  amount: number;
  createdAt: string;
  screening: string[];
  validated: boolean;
  acknowledgedAt: string | null;
};

type Session = {
  id: string;
  userId: string;
  expertId: string;
  purchaseId: string;
  date: string;
  startMin: number;
  endMin: number;
  link: string;
  status: SessionStatus;
  createdAt: string;
  cancelledBy?: string;
  cancelReason?: string;
  cancelledAt?: string;
  completedAt?: string;
  completedPlace?: string;
  completedTopic?: string;
  completedDuration?: number;
};

type FeedbackRecord = {
  id: string;
  userId: string;
  expertId: string;
  purchaseId: string;
  rating: number;
  text: string;
  createdAt: string;
};

type AvailabilityWindow = { start: number; end: number };

type ExpertAvailability = {
  expertId: string;
  date: string;
  windows: AvailabilityWindow[];
};

type PackageMultiplierMap = Record<string, number>;

const DOMAINS: { id: DomainId; label: string; icon: LucideIcon }[] = [
  { id: "cyber", label: "Cybersecurity", icon: Shield },
  { id: "tax", label: "Tax/Finance", icon: Wallet },
  { id: "core", label: "Core Banking System", icon: Banknote },
  { id: "procure", label: "Procurement", icon: FileCheck2 },
  { id: "reg", label: "Regulatory Compliance", icon: ShieldAlert },
];

const DEFAULT_PKG_MULT: PackageMultiplierMap = { 1: 1, 4: 1, 10: 0.9, 20: 0.85 };

const MOCK_USERS: AnyUser[] = [
  { id: "u1", username: "ravi", password: "ravi123", name: "Ravi Kumar", email: "ravi@example.com", role: "client", active: true },
  { id: "u2", username: "anita", password: "anita123", name: "Anita Verma", email: "anita@example.com", role: "client", active: true },
  { id: "u3", username: "sara", password: "sara123", name: "Sara Khan", email: "sara@example.com", role: "client", active: true },
  { id: "admin", username: "admin", password: "admin123", name: "Super Admin", email: "admin@example.com", role: "admin", active: true },
  { id: "ex1", username: "nikhil", password: "nikhil123", name: "Nikhil Sharma", email: "nikhil@secure.co", role: "expert", expertId: "e1", active: true },
  { id: "ex2", username: "priya", password: "priya123", name: "Priya Iyer", email: "priya@defend.in", role: "expert", expertId: "e2", active: true },
];

const MOCK_EXPERTS: Expert[] = [
  {
    id: "e1",
    name: "Nikhil Sharma",
    domain: "cyber",
    description: "Helps small businesses secure phones, laptops, and Wi‑Fi.",
    experience: "8 years • Ex‑BCG Platinion",
    rating: 4.7,
    rate: 1500,
    dayStart: "09:00",
    dayEnd: "17:00",
    workdays: [1, 2, 3, 4, 5],
  },
  {
    id: "e2",
    name: "Priya Iyer",
    domain: "tax",
    description: "Tax filing and GST guidance for SMEs.",
    experience: "10 years • Chartered Accountant",
    rating: 4.8,
    rate: 1200,
    dayStart: "10:00",
    dayEnd: "18:00",
    workdays: [1, 2, 3, 4, 5],
  },
  {
    id: "e3",
    name: "Amit Das",
    domain: "core",
    description: "Core banking setup and CBS vendor selection.",
    experience: "9 years • Ex‑Oracle Flexcube",
    rating: 4.6,
    rate: 2000,
    dayStart: "11:00",
    dayEnd: "19:00",
    workdays: [1, 2, 3, 4, 5],
  },
  {
    id: "e4",
    name: "Sneha Joshi",
    domain: "procure",
    description: "Vendor comparison and basic contract review.",
    experience: "7 years • CIPS Level 4",
    rating: 4.4,
    rate: 900,
    dayStart: "09:00",
    dayEnd: "17:00",
    workdays: [1, 2, 3, 4, 5],
  },
  {
    id: "e5",
    name: "Farah Ali",
    domain: "reg",
    description: "RBI, SEBI and local licence support.",
    experience: "12 years • Compliance Officer",
    rating: 4.9,
    rate: 1800,
    dayStart: "10:00",
    dayEnd: "18:00",
    workdays: [1, 2, 3, 4, 5],
  },
];

function minutesToTimeStr(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function timeStrToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

function ymd(value: Date | string) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function rupee(value: number | string) {
  return `₹${Number(value ?? 0).toLocaleString("en-IN")}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

function sessionTimestamp(session: Session) {
  const [year, month, day] = session.date.split("-").map(Number);
  return new Date(year, month - 1, day, Math.floor(session.startMin / 60), session.startMin % 60).getTime();
}

function sessionIsUpcoming(session: Session) {
  return sessionTimestamp(session) > Date.now();
}

function safeParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.error("Failed to parse localStorage value", error);
    return fallback;
  }
}

function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  return safeParse(raw, fallback);
}

function saveToStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function clearOdXStorage() {
  if (typeof window === "undefined") return;
  Object.keys(window.localStorage).forEach((key) => {
    if (key.startsWith("odx_")) {
      window.localStorage.removeItem(key);
    }
  });
}

function computeSlotsForDate(
  expert: Expert,
  dateISO: string,
  sessions: Session[],
  explicitWindows: ExpertAvailability[],
) {
  const todaysSessions = sessions.filter((session) => session.expertId === expert.id && session.date === dateISO && session.status !== "cancelled");
  const override = explicitWindows.find((entry) => entry.expertId === expert.id && entry.date === dateISO);

  let windows = override?.windows ?? [];

  if (windows.length === 0) {
    const dayOfWeek = new Date(dateISO).getDay();
    if (!expert.workdays.includes(dayOfWeek)) {
      return [] as AvailabilityWindow[];
    }
    windows = [
      {
        start: timeStrToMinutes(expert.dayStart),
        end: timeStrToMinutes(expert.dayEnd),
      },
    ];
  }

  const slots: AvailabilityWindow[] = [];

  windows.forEach((window) => {
    for (let minute = window.start; minute + SLOT_DURATION_MINUTES <= window.end; minute += SLOT_DURATION_MINUTES) {
      const clash = todaysSessions.some((session) => overlaps(minute, minute + SLOT_DURATION_MINUTES, session.startMin, session.endMin));
      if (!clash) {
        slots.push({ start: minute, end: minute + SLOT_DURATION_MINUTES });
      }
    }
  });

  return slots.sort((a, b) => a.start - b.start);
}

type SessionGroup = {
  expertId: string;
  purchaseId: string;
  date: string;
  startMin: number;
  endMin: number;
  link: string;
  groupIds: string[];
};

function groupConsecutiveSessionsSamePurchase(list: Session[]) {
  const sorted = [...list]
    .filter((session) => session.status !== "cancelled")
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.expertId !== b.expertId) return a.expertId.localeCompare(b.expertId);
      if (a.purchaseId !== b.purchaseId) return a.purchaseId.localeCompare(b.purchaseId);
      return a.startMin - b.startMin;
    });

  const groups: SessionGroup[] = [];
  let current: SessionGroup | null = null;

  for (const session of sorted) {
    if (!current) {
      current = {
        expertId: session.expertId,
        purchaseId: session.purchaseId,
        date: session.date,
        startMin: session.startMin,
        endMin: session.endMin,
        link: session.link,
        groupIds: [session.id],
      };
      continue;
    }

    const isSameGroup =
      current.expertId === session.expertId &&
      current.purchaseId === session.purchaseId &&
      current.date === session.date &&
      current.endMin === session.startMin;

    if (isSameGroup) {
      current.endMin = session.endMin;
      current.groupIds.push(session.id);
    } else {
      groups.push(current);
      current = {
        expertId: session.expertId,
        purchaseId: session.purchaseId,
        date: session.date,
        startMin: session.startMin,
        endMin: session.endMin,
        link: session.link,
        groupIds: [session.id],
      };
    }
  }

  if (current) {
    groups.push(current);
  }

  return groups;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function createMeetingLink() {
  return `https://meet.example.com/${uuidv4().slice(0, 8)}`;
}
function BrandStyles({ brand }: { brand: Brand }) {
  const css = `:root{--brand-primary:${brand.colors.primary};--brand-accent:${brand.colors.accent}}`;
  return <style>{css}</style>;
}

type BrandButtonProps = React.ComponentProps<typeof Button>;

const BrandButton = React.forwardRef<HTMLButtonElement, BrandButtonProps>(({ className = "", style = {}, children, ...props }, ref) => (
  <Button
    ref={ref}
    className={`text-white ${className}`}
    style={{ backgroundColor: "var(--brand-primary)", borderColor: "var(--brand-primary)", ...style }}
    {...props}
  >
    {children}
  </Button>
));
BrandButton.displayName = "BrandButton";

function BrandHeader({
  brand,
  userName,
  onLogout,
  onReset,
}: {
  brand: Brand;
  userName?: string;
  onLogout?: () => void;
  onReset?: () => void;
}) {
  return (
    <header className="max-w-6xl mx-auto p-4 md:p-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {brand.logoDataUrl ? (
          <img src={brand.logoDataUrl} alt={brand.name} className="h-10 w-10 rounded-md object-contain" />
        ) : (
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white font-semibold" style={{ backgroundColor: "var(--brand-primary)" }}>
            {getInitials(brand.name)}
          </div>
        )}
        <div>
          <div className="text-xl md:text-2xl font-semibold" style={{ color: "var(--brand-primary)" }}>
            {brand.name}
          </div>
          <div className="text-xs text-muted-foreground">{brand.tagline || "Friendly expert advisory, on demand"}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {userName && (
          <div className="text-sm">
            Hello, <b>{userName}</b>
          </div>
        )}
        {onReset ? (
          <Button variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        ) : null}
        {onLogout ? (
          <Button variant="outline" size="sm" onClick={onLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        ) : null}
      </div>
    </header>
  );
}

type SidebarItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
};

function Sidebar({ items, active, onChange }: { items: SidebarItem[]; active: string; onChange: (id: string) => void }) {
  return (
    <nav className="sticky top-4">
      <div className="text-xs font-semibold mb-2" style={{ color: "var(--brand-primary)" }}>
        Navigation
      </div>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Button key={item.id} variant={active === item.id ? "default" : "ghost"} className="w-full justify-start" onClick={() => onChange(item.id)}>
              {Icon ? <Icon className="h-4 w-4 mr-2" /> : null}
              {item.label}
            </Button>
          );
        })}
      </div>
    </nav>
  );
}

function Stars({ value = 0, count }: { value?: number; count?: number }) {
  const full = Math.floor(value);
  const half = value - full >= 0.5;

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, index) => {
        const className = index < full ? "fill-current" : half && index === full ? "fill-current opacity-60" : "opacity-30";
        return <Star key={index} className={`h-4 w-4 ${className}`} style={{ color: "var(--brand-primary)" }} />;
      })}
      <span className="text-xs text-muted-foreground">
        {value.toFixed(1)}
        {typeof count === "number" ? ` (${count})` : ""}
      </span>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: "var(--brand-accent)", color: "white" }}>
      {getInitials(name)}
    </div>
  );
}

function usePersistentState<T>(key: string, fallback: T) {
  const [state, setState] = useState<T>(() => loadFromStorage<T>(key, fallback));

  useEffect(() => {
    saveToStorage(key, state);
  }, [key, state]);

  return [state, setState] as const;
}

function Login({ onLogin }: { onLogin: (user: AnyUser) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  const handleSubmit = useCallback(() => {
    const users = loadFromStorage<AnyUser[]>(LS_USERS, MOCK_USERS);
    const user = users.find((candidate) => candidate.username === username && candidate.password === password && candidate.active !== false);
    if (user) {
      onLogin(user);
    } else {
      toast.error("Wrong username/password or user inactive");
    }
  }, [onLogin, password, username]);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl" style={{ color: "var(--brand-primary)" }}>
            On‑Demand Experts
          </CardTitle>
          <CardDescription>Simple help for your business</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Username</Label>
            <Input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="e.g., ravi" />
          </div>
          <div className="grid gap-2">
            <Label>Password</Label>
            <div className="flex gap-2">
              <Input type={show ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••" />
              <Button type="button" variant="outline" onClick={() => setShow((prev) => !prev)}>
                {show ? "Hide" : "Show"}
              </Button>
            </div>
          </div>
          <BrandButton className="w-full text-base" onClick={handleSubmit}>
            Continue
          </BrandButton>
          <div className="text-xs text-muted-foreground">
            Clients: <b>ravi/ravi123</b>, <b>anita/anita123</b>, <b>sara/sara123</b> • Experts: <b>nikhil/nikhil123</b>, <b>priya/priya123</b> • Admin: <b>admin/admin123</b>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

type ExpertCardProps = {
  expert: Expert;
  onBook: (expert: Expert) => void;
  ratingValue?: number;
  ratingCount?: number;
};

function ExpertCard({ expert, onBook, ratingValue, ratingCount }: ExpertCardProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={expert.name} />
            <div>
              <CardTitle className="text-lg leading-tight">{expert.name}</CardTitle>
              <CardDescription className="text-xs">{DOMAINS.find((domain) => domain.id === expert.domain)?.label}</CardDescription>
            </div>
          </div>
          <Stars value={ratingValue ?? expert.rating} count={ratingCount} />
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="text-sm">{expert.description}</div>
        <div className="text-xs text-muted-foreground">{expert.experience}</div>
        <div className="flex items-center justify-between mt-1">
          <div className="text-sm font-medium">{rupee(expert.rate)} / hour</div>
          <BrandButton onClick={() => onBook(expert)} className="text-base">
            Book consultation
          </BrandButton>
        </div>
      </CardContent>
    </Card>
  );
}

type PersistentState<T> = [T, React.Dispatch<React.SetStateAction<T>>];

type AppState = {
  brand: PersistentState<Brand>;
  users: PersistentState<AnyUser[]>;
  activeUser: PersistentState<AnyUser | null>;
  experts: PersistentState<Expert[]>;
  pkgMultiplier: PersistentState<PackageMultiplierMap>;
  purchases: PersistentState<Purchase[]>;
  sessions: PersistentState<Session[]>;
  expertSlots: PersistentState<ExpertAvailability[]>;
  feedback: PersistentState<FeedbackRecord[]>;
};

export default function App() {
  const brandState = usePersistentState<Brand>(LS_BRAND, DEFAULT_BRAND);
  const usersState = usePersistentState<AnyUser[]>(LS_USERS, MOCK_USERS);
  const activeUserState = usePersistentState<AnyUser | null>(LS_USER, null);
  const expertsState = usePersistentState<Expert[]>(LS_EXPERTS, MOCK_EXPERTS);
  const pkgMultiplierState = usePersistentState<PackageMultiplierMap>(LS_PKG_MULT, DEFAULT_PKG_MULT);
  const purchasesState = usePersistentState<Purchase[]>(LS_PURCHASES, []);
  const sessionsState = usePersistentState<Session[]>(LS_SESSIONS, []);
  const expertSlotsState = usePersistentState<ExpertAvailability[]>(LS_EXPERT_SLOTS, []);
  const feedbackState = usePersistentState<FeedbackRecord[]>(LS_FEEDBACK, []);

  const state: AppState = {
    brand: brandState,
    users: usersState,
    activeUser: activeUserState,
    experts: expertsState,
    pkgMultiplier: pkgMultiplierState,
    purchases: purchasesState,
    sessions: sessionsState,
    expertSlots: expertSlotsState,
    feedback: feedbackState,
  };

  const [brand, setBrand] = state.brand;
  const [user, setUser] = state.activeUser;

  const handleReset = useCallback(() => {
    clearOdXStorage();
    window.location.reload();
  }, []);

  if (!user) {
    return (
      <>
        <BrandStyles brand={brand} />
        <Login onLogin={setUser} />
      </>
    );
  }

  if (user.role === "expert") {
    return (
      <>
        <BrandStyles brand={brand} />
        <ExpertDashboard
          brand={brand}
          user={user as ExpertUser}
          onLogout={() => setUser(null)}
          onReset={handleReset}
          purchasesState={state.purchases}
          sessionsState={state.sessions}
          expertSlotsState={state.expertSlots}
          expertsState={state.experts}
          users={state.users[0]}
        />
      </>
    );
  }

  if (user.role === "admin") {
    return (
      <>
        <BrandStyles brand={brand} />
        <AdminDashboard
          brand={brand}
          user={user as AdminUser}
          onLogout={() => setUser(null)}
          onReset={handleReset}
          expertsState={state.experts}
          pkgMultiplierState={state.pkgMultiplier}
          usersState={state.users}
          onUpdateBrand={setBrand}
        />
      </>
    );
  }

  return (
    <>
      <BrandStyles brand={brand} />
      <ClientHome
        brand={brand}
        user={user as ClientUser}
        onLogout={() => setUser(null)}
        onReset={handleReset}
        expertsState={state.experts}
        purchasesState={state.purchases}
        sessionsState={state.sessions}
        pkgMultiplierState={state.pkgMultiplier}
        expertSlots={state.expertSlots[0]}
        feedbackState={state.feedback}
      />
    </>
  );
}

type ClientHomeProps = {
  brand: Brand;
  user: ClientUser;
  onLogout: () => void;
  onReset: () => void;
  expertsState: PersistentState<Expert[]>;
  purchasesState: PersistentState<Purchase[]>;
  sessionsState: PersistentState<Session[]>;
  pkgMultiplierState: PersistentState<PackageMultiplierMap>;
  expertSlots: ExpertAvailability[];
  feedbackState: PersistentState<FeedbackRecord[]>;
};

type SlotSelection = AvailabilityWindow;

type ClientTab = "browse" | "schedule" | "mysessions" | "profile";

function ClientHome({
  brand,
  user,
  onLogout,
  onReset,
  expertsState,
  purchasesState,
  sessionsState,
  pkgMultiplierState,
  expertSlots,
  feedbackState,
}: ClientHomeProps) {
  const [experts] = expertsState;
  const [purchases, setPurchases] = purchasesState;
  const [sessions, setSessions] = sessionsState;
  const [pkgMult] = pkgMultiplierState;
  const [feedback, setFeedback] = feedbackState;

  const [activeTab, setActiveTab] = useState<ClientTab>("browse");
  const [domainFilter, setDomainFilter] = useState<DomainId>("cyber");
  const [searchTerm, setSearchTerm] = useState("");

  const [pickPkgOpen, setPickPkgOpen] = useState(false);
  const [screeningOpen, setScreeningOpen] = useState(false);
  const [confirmBuyOpen, setConfirmBuyOpen] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null);
  const [selectedHours, setSelectedHours] = useState<number>(1);
  const [acceptTermsBuy, setAcceptTermsBuy] = useState(false);
  const [screeningQuestions, setScreeningQuestions] = useState<string[]>([""]);

  const [chooseDateOpen, setChooseDateOpen] = useState(false);
  const [confirmSlotOpen, setConfirmSlotOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [scheduleDate, setScheduleDate] = useState(() => ymd(new Date()));
  const [selectedSlots, setSelectedSlots] = useState<SlotSelection[]>([]);
  const [acceptTermsSlot, setAcceptTermsSlot] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Session | SessionGroup | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<Session | SessionGroup | null>(null);
  const [completePlace, setCompletePlace] = useState("");
  const [completeTopic, setCompleteTopic] = useState("");

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<{ expertId: string; purchaseId: string } | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");

  const visibleExperts = useMemo(() => {
    const searchLower = searchTerm.trim().toLowerCase();
    return experts.filter((expert) => expert.domain === domainFilter && (!searchLower || expert.name.toLowerCase().includes(searchLower)));
  }, [domainFilter, experts, searchTerm]);

  const myPurchases = useMemo(() => purchases.filter((purchase) => purchase.userId === user.id), [purchases, user.id]);
  const mySessions = useMemo(() => sessions.filter((session) => session.userId === user.id), [sessions, user.id]);

  const aggregatedRatings = useMemo(() => {
    return feedback.reduce<Record<string, { value: number; count: number }>>((acc, record) => {
      acc[record.expertId] = acc[record.expertId] || { value: 0, count: 0 };
      acc[record.expertId].value += record.rating;
      acc[record.expertId].count += 1;
      return acc;
    }, {});
  }, [feedback]);

  useEffect(() => {
    const updated = sessions.map((session) => {
      if (session.status === "cancelled" || session.status === "completed") return session;
      const nextStatus: SessionStatus = sessionIsUpcoming(session) ? "upcoming" : "completed";
      return nextStatus === session.status ? session : { ...session, status: nextStatus };
    });

    if (JSON.stringify(updated) !== JSON.stringify(sessions)) {
      setSessions(updated);
    }
  }, [sessions, setSessions]);

  useEffect(() => {
    for (const purchase of myPurchases) {
      const alreadyShared = feedback.some((record) => record.purchaseId === purchase.id && record.userId === user.id);
      if (purchase.hoursRemaining === 0 && !alreadyShared) {
        const sessionsForPurchase = sessions.filter((session) => session.purchaseId === purchase.id);
        if (sessionsForPurchase.length > 0 && sessionsForPurchase.every((session) => !sessionIsUpcoming(session))) {
          setFeedbackTarget({ expertId: purchase.expertId, purchaseId: purchase.id });
          setFeedbackRating(0);
          setFeedbackText("");
          setFeedbackOpen(true);
          break;
        }
      }
    }
  }, [feedback, myPurchases, sessions, user.id]);

  const packagePrice = useCallback(
    (rate: number, hours: number) => {
      const multiplier = Number(pkgMult[hours] ?? pkgMult[String(hours)] ?? 1);
      return Math.round(rate * hours * multiplier);
    },
    [pkgMult],
  );

  const handleOpenBook = useCallback((expert: Expert) => {
    setSelectedExpert(expert);
    setSelectedHours(1);
    setAcceptTermsBuy(false);
    setScreeningQuestions([""]);
    setPickPkgOpen(true);
  }, []);

  const handleContinueToScreening = useCallback(() => {
    setPickPkgOpen(false);
    setScreeningOpen(true);
  }, []);

  const handleContinueToConfirm = useCallback(() => {
    setScreeningOpen(false);
    setConfirmBuyOpen(true);
  }, []);
  const handleConfirmPurchase = useCallback(() => {
    if (!selectedExpert) return;
    if (!acceptTermsBuy) {
      toast.error("Please accept the terms and conditions");
      return;
    }
    const amount = packagePrice(selectedExpert.rate, selectedHours);
    const screening = screeningQuestions.map((question) => question.trim()).filter(Boolean).slice(0, 5);
    const purchase: Purchase = {
      id: uuidv4(),
      userId: user.id,
      expertId: selectedExpert.id,
      packageHours: selectedHours,
      hoursRemaining: selectedHours,
      amount,
      createdAt: new Date().toISOString(),
      screening,
      validated: false,
      acknowledgedAt: null,
    };

    setPurchases((previous) => [purchase, ...previous]);
    setConfirmBuyOpen(false);
    setActiveTab("schedule");
    toast.success("Purchase created. Waiting for expert acknowledgement before scheduling.");
  }, [acceptTermsBuy, packagePrice, screeningQuestions, selectedExpert, selectedHours, setPurchases, user.id]);

  const handleOpenSchedule = useCallback(
    (purchase: Purchase) => {
      if (!purchase.validated) {
        toast.error("Awaiting expert acknowledgement");
        return;
      }
      setSelectedPurchase(purchase);
      setScheduleDate(ymd(new Date()));
      setSelectedSlots([]);
      setAcceptTermsSlot(false);
      setChooseDateOpen(true);
    },
    [],
  );

  const availableSlots = useMemo(() => {
    if (!selectedPurchase) return [] as AvailabilityWindow[];
    const expert = experts.find((item) => item.id === selectedPurchase.expertId);
    if (!expert) return [] as AvailabilityWindow[];
    return computeSlotsForDate(expert, scheduleDate, sessions, expertSlots);
  }, [experts, expertSlots, scheduleDate, selectedPurchase, sessions]);

  const toggleSlotSelection = useCallback(
    (slot: AvailabilityWindow) => {
      setSelectedSlots((current) => {
        const exists = current.some((existing) => existing.start === slot.start && existing.end === slot.end);
        if (exists) {
          return current.filter((existing) => !(existing.start === slot.start && existing.end === slot.end));
        }
        return [...current, slot];
      });
    },
    [],
  );

  const handleConfirmSlots = useCallback(() => {
    if (!selectedPurchase) return;
    if (!acceptTermsSlot) {
      toast.error("Please accept the terms and conditions");
      return;
    }

    if (selectedSlots.length === 0) {
      toast.error("Select at least one slot");
      return;
    }

    const today = ymd(new Date());
    const now = new Date();
    const todayMinutes = now.getHours() * 60 + now.getMinutes();

    const validSlots = selectedSlots
      .map((slot) => availableSlots.find((available) => available.start === slot.start && available.end === slot.end))
      .filter((slot): slot is AvailabilityWindow => Boolean(slot))
      .filter((slot) => {
        if (scheduleDate < today) return false;
        if (scheduleDate === today && slot.start <= todayMinutes) return false;
        return true;
      });

    if (validSlots.length === 0) {
      toast.error("Selected slots are no longer available");
      return;
    }

    const deduction = (SLOT_DURATION_MINUTES / 60) * validSlots.length;

    if (deduction > selectedPurchase.hoursRemaining + 1e-6) {
      toast.error("Not enough hours left for all slots");
      return;
    }

    const updatedPurchaseHours = Math.max(0, selectedPurchase.hoursRemaining - deduction);

    setPurchases((previous) =>
      previous.map((purchase) =>
        purchase.id === selectedPurchase.id
          ? { ...purchase, hoursRemaining: Number(updatedPurchaseHours.toFixed(2)) }
          : purchase,
      ),
    );

    const newSessions: Session[] = validSlots
      .sort((a, b) => a.start - b.start)
      .map((slot) => ({
        id: uuidv4(),
        userId: user.id,
        expertId: selectedPurchase.expertId,
        purchaseId: selectedPurchase.id,
        date: scheduleDate,
        startMin: slot.start,
        endMin: slot.end,
        link: createMeetingLink(),
        status: "upcoming",
        createdAt: new Date().toISOString(),
      }));

    setSessions((previous) => [...newSessions, ...previous]);
    setConfirmSlotOpen(false);
    setChooseDateOpen(false);
    setSelectedSlots([]);

    const expert = experts.find((item) => item.id === selectedPurchase.expertId);
    if (expert) {
      toast.success(`Booked ${validSlots.length} slot${validSlots.length > 1 ? "s" : ""} with ${expert.name}`);
    }
  }, [acceptTermsSlot, availableSlots, experts, scheduleDate, selectedPurchase, selectedSlots, setPurchases, setSessions, user.id]);

  const canCancel = useCallback((session: Session) => sessionTimestamp(session) - Date.now() >= 24 * 60 * 60 * 1000, []);

  const handleStartCancelSession = useCallback((session: Session) => {
    setCancelTarget(session);
    setCancelReason("");
    setCancelOpen(true);
  }, []);

  const handleStartCancelGroup = useCallback(
    (group: SessionGroup) => {
      const first = sessions.find((candidate) => candidate.id === group.groupIds[0]);
      if (!first) return;
      setCancelTarget({ ...group, ...first });
      setCancelReason("");
      setCancelOpen(true);
    },
    [sessions],
  );

  const handleConfirmCancel = useCallback(() => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      toast.error("Please provide a cancellation reason");
      return;
    }

    const ids = "groupIds" in cancelTarget ? cancelTarget.groupIds : [cancelTarget.id];
    const allCancelable = ids.every((id) => {
      const session = sessions.find((candidate) => candidate.id === id);
      return session ? canCancel(session) : false;
    });

    if (!allCancelable) {
      toast.error("You can cancel only up to 24 hours before start");
      setCancelOpen(false);
      return;
    }

    setSessions((previous) =>
      previous.map((session) =>
        ids.includes(session.id)
          ? {
              ...session,
              status: "cancelled",
              cancelReason: cancelReason.trim(),
              cancelledBy: user.id,
              cancelledAt: new Date().toISOString(),
            }
          : session,
      ),
    );

    const reference = sessions.find((session) => session.id === ids[0]);
    if (reference) {
      const totalMinutes = ids.reduce((sum, id) => {
        const session = sessions.find((candidate) => candidate.id === id);
        return sum + (session ? session.endMin - session.startMin : 0);
      }, 0);
      setPurchases((previous) =>
        previous.map((purchase) =>
          purchase.id === reference.purchaseId
            ? {
                ...purchase,
                hoursRemaining: Number(Math.min(purchase.packageHours, purchase.hoursRemaining + totalMinutes / 60).toFixed(2)),
              }
            : purchase,
        ),
      );
    }

    setCancelOpen(false);
    toast.success(`Cancelled ${ids.length} slot${ids.length > 1 ? "s" : ""}`);
  }, [cancelReason, cancelTarget, canCancel, sessions, setPurchases, setSessions, user.id]);

  const handleStartCompleteSession = useCallback((session: Session) => {
    setCompleteTarget(session);
    setCompletePlace("");
    setCompleteTopic("");
    setCompleteOpen(true);
  }, []);

  const handleStartCompleteGroup = useCallback(
    (group: SessionGroup) => {
      const first = sessions.find((candidate) => candidate.id === group.groupIds[0]);
      if (!first) return;
      setCompleteTarget({ ...group, ...first });
      setCompletePlace("");
      setCompleteTopic("");
      setCompleteOpen(true);
    },
    [sessions],
  );

  const handleConfirmComplete = useCallback(() => {
    if (!completeTarget) return;
    if (!completePlace.trim() || !completeTopic.trim()) {
      toast.error("Please fill the place and topic");
      return;
    }

    const ids = "groupIds" in completeTarget ? completeTarget.groupIds : [completeTarget.id];
    setSessions((previous) =>
      previous.map((session) =>
        ids.includes(session.id)
          ? {
              ...session,
              status: "completed",
              completedAt: new Date().toISOString(),
              completedPlace: completePlace.trim(),
              completedTopic: completeTopic.trim(),
              completedDuration: session.endMin - session.startMin,
            }
          : session,
      ),
    );

    setCompleteOpen(false);
    toast.success(`Marked ${ids.length} session${ids.length > 1 ? "s" : ""} complete`);
  }, [completePlace, completeTarget, completeTopic, setSessions]);

  const hasFeedbackForPurchase = useCallback(
    (purchaseId: string) => feedback.some((record) => record.purchaseId === purchaseId && record.userId === user.id),
    [feedback, user.id],
  );

  const openFeedbackForPurchase = useCallback((purchase: Purchase) => {
    setFeedbackTarget({ expertId: purchase.expertId, purchaseId: purchase.id });
    setFeedbackRating(0);
    setFeedbackText("");
    setFeedbackOpen(true);
  }, []);

  const handleSubmitFeedback = useCallback(() => {
    if (!feedbackTarget) return;
    if (!feedbackRating) {
      toast.error("Please select a star rating");
      return;
    }

    const record: FeedbackRecord = {
      id: uuidv4(),
      userId: user.id,
      expertId: feedbackTarget.expertId,
      purchaseId: feedbackTarget.purchaseId,
      rating: feedbackRating,
      text: feedbackText.trim(),
      createdAt: new Date().toISOString(),
    };

    setFeedback((previous) => [record, ...previous]);
    setFeedbackOpen(false);
    toast.success("Thanks for your feedback!");
  }, [feedbackRating, feedbackTarget, feedbackText, setFeedback, user.id]);

  const pkgRateLabel = useCallback(
    (expert: Expert, hours: number) => `${hours} hr${hours > 1 ? "s" : ""} • ${rupee(packagePrice(expert.rate, hours))}`,
    [packagePrice],
  );

  const availableGroups = useMemo(() => groupConsecutiveSessionsSamePurchase(mySessions.filter((session) => sessionIsUpcoming(session) && session.status !== "cancelled")), [mySessions]);
  const pastSessions = useMemo(
    () =>
      mySessions
        .filter((session) => !sessionIsUpcoming(session) || session.status !== "upcoming")
        .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a)),
    [mySessions],
  );

  const renderMeetingLink = (sessionId: string) => {
    const session = sessions.find((candidate) => candidate.id === sessionId);
    if (!session) return null;
    return (
      <a href={session.link} target="_blank" rel="noreferrer">
        <BrandButton>Join meeting</BrandButton>
      </a>
    );
  };

  const totalPurchasedAmount = myPurchases.reduce((sum, purchase) => sum + (purchase.amount || 0), 0);
  const hoursUsed = myPurchases.reduce((sum, purchase) => sum + (purchase.packageHours - purchase.hoursRemaining), 0);
  const hoursRemaining = myPurchases.reduce((sum, purchase) => sum + purchase.hoursRemaining, 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <BrandHeader brand={brand} userName={user.name} onLogout={onLogout} onReset={onReset} />

      <main className="max-w-6xl mx-auto p-4 md:p-6">
        <div className="md:flex md:gap-4">
          <aside className="md:w-60 mb-4 md:mb-0">
            <Sidebar
              items={[
                { id: "browse", label: "Find Experts" },
                { id: "schedule", label: "Schedule a Session" },
                { id: "mysessions", label: "My Sessions" },
                { id: "profile", label: "My Profile" },
              ]}
              active={activeTab}
              onChange={(tab) => setActiveTab(tab as ClientTab)}
            />
          </aside>
          <div className="flex-1">
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ClientTab)}>
              <TabsList className="hidden">
                <TabsTrigger value="browse">Find Experts</TabsTrigger>
                <TabsTrigger value="schedule">Schedule a Session</TabsTrigger>
                <TabsTrigger value="mysessions">My Sessions</TabsTrigger>
                <TabsTrigger value="profile">My Profile</TabsTrigger>
              </TabsList>

              <TabsContent value="browse" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Choose a domain</CardTitle>
                    <CardDescription>Pick a field and then select an expert</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
                    <div className="grid gap-3">
                      <div className="flex flex-wrap gap-2">
                        {DOMAINS.map((domain) => (
                          <Button key={domain.id} variant={domain.id === domainFilter ? "default" : "outline"} className="rounded-full" onClick={() => setDomainFilter(domain.id)}>
                            {domain.label}
                          </Button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search expert name" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
                      </div>
                    </div>
                    <div className="text-sm bg-muted/50 rounded-xl p-3">
                      <div className="font-medium mb-1">How it works</div>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Choose an expert</li>
                        <li>Select hours (1, 4, 10, 20)</li>
                        <li>Add screening questions (optional, up to 5)</li>
                        <li>Confirm purchase</li>
                        <li>
                          Use <b>Schedule a Session</b> to book 30‑min slots (multi-select)
                        </li>
                      </ol>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2">
                  {visibleExperts.map((expert) => {
                    const rating = aggregatedRatings[expert.id];
                    return (
                      <motion.div key={expert.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                        <ExpertCard
                          expert={expert}
                          onBook={handleOpenBook}
                          ratingValue={rating ? rating.value / rating.count : expert.rating}
                          ratingCount={rating?.count}
                        />
                      </motion.div>
                    );
                  })}
                  {visibleExperts.length === 0 ? (
                    <Card>
                      <CardContent className="p-6 text-sm text-muted-foreground">No experts found.</CardContent>
                    </Card>
                  ) : null}
                </div>
              </TabsContent>
              <TabsContent value="schedule" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Your packages</CardTitle>
                    <CardDescription>Book slots from purchased hours (expert must acknowledge screening first)</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {myPurchases.length === 0 ? (
                      <div className="text-sm text-muted-foreground">
                        No packages yet. Go to <b>Find Experts</b> to purchase hours.
                      </div>
                    ) : null}
                    {myPurchases.map((purchase) => {
                      const expert = experts.find((item) => item.id === purchase.expertId);
                      if (!expert) return null;
                      const sessionsForPurchase = sessions.filter((session) => session.purchaseId === purchase.id);
                      const allCompleted = sessionsForPurchase.length === 0 ? true : sessionsForPurchase.every((session) => !sessionIsUpcoming(session));
                      const canSchedule = purchase.hoursRemaining > 0 && purchase.validated === true;
                      return (
                        <div key={purchase.id} className="flex items-center justify-between gap-3 border rounded-xl p-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={expert.name} />
                            <div className="font-medium">
                              {expert.name}{" "}
                              <span className="text-xs text-muted-foreground">
                                • Package: {purchase.packageHours} hrs • Left: <b>{purchase.hoursRemaining}</b> hrs
                                {purchase.validated ? "" : " • awaiting expert acknowledgement"}
                              </span>
                            </div>
                          </div>
                          {canSchedule ? (
                            <BrandButton onClick={() => handleOpenSchedule(purchase)}>Book slots</BrandButton>
                          ) : purchase.hoursRemaining > 0 && !purchase.validated ? (
                            <Button variant="outline" disabled>
                              Awaiting expert acknowledgement
                            </Button>
                          ) : hasFeedbackForPurchase(purchase.id) ? (
                            <Button variant="outline" disabled>
                              Feedback sent
                            </Button>
                          ) : allCompleted && purchase.hoursRemaining === 0 ? (
                            <BrandButton onClick={() => openFeedbackForPurchase(purchase)}>Leave feedback</BrandButton>
                          ) : (
                            <Button variant="outline" disabled>
                              Await completion
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="mysessions" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Upcoming sessions</CardTitle>
                    <CardDescription>Join or cancel (≥24h prior). Consecutive slots are grouped as one entry.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {availableGroups.length === 0 ? (
                      <div className="text-sm text-muted-foreground">No upcoming sessions.</div>
                    ) : (
                      availableGroups.map((group) => {
                        const expert = experts.find((item) => item.id === group.expertId);
                        const purchase = purchases.find((item) => item.id === group.purchaseId);
                        if (!expert || !purchase) return null;
                        const when = `${group.date} • ${minutesToTimeStr(group.startMin)}-${minutesToTimeStr(group.endMin)}`;
                        const allCancelable = group.groupIds.every((id) => {
                          const session = sessions.find((candidate) => candidate.id === id);
                          return session ? canCancel(session) : false;
                        });
                        return (
                          <div key={group.groupIds.join("-")} className="flex items-center justify-between gap-3 border rounded-xl p-3">
                            <div className="flex items-center gap-3">
                              <Avatar name={expert.name} />
                              <div>
                                <div className="font-medium">{expert.name}</div>
                                <div className="text-xs text-muted-foreground">
                                  {when} • Package: {purchase.packageHours} hrs
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {renderMeetingLink(group.groupIds[0])}
                              <Button variant="secondary" onClick={() => handleStartCompleteGroup(group)}>
                                Mark complete
                              </Button>
                              <Button variant="destructive" disabled={!allCancelable} onClick={() => handleStartCancelGroup(group)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Past sessions</CardTitle>
                    <CardDescription>Completed or cancelled sessions</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {pastSessions.length === 0 ? (
                      <div className="text-sm text-muted-foreground">No past sessions.</div>
                    ) : (
                      pastSessions.map((session) => {
                        const expert = experts.find((item) => item.id === session.expertId);
                        if (!expert) return null;
                        return (
                          <div key={session.id} className={`border rounded-xl p-3 ${session.status === "cancelled" ? "bg-red-50" : ""}`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <Avatar name={expert.name} />
                                <div>
                                  <div className="font-medium">{expert.name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {session.date} • {minutesToTimeStr(session.startMin)}-{minutesToTimeStr(session.endMin)} • {session.status}
                                  </div>
                                </div>
                              </div>
                              {session.status !== "cancelled" ? (
                                <Button variant="secondary" onClick={() => handleStartCompleteSession(session)}>
                                  Update details
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="profile" className="mt-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>My Profile</CardTitle>
                    <CardDescription>Basic details and billing summary</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-2 text-sm">
                    <div>
                      <b>Name:</b> {user.name}
                    </div>
                    <div>
                      <b>Email:</b> {user.email || "—"}
                    </div>
                    <hr className="my-2" />
                    <div className="text-sm">
                      Total purchased: <b>{rupee(totalPurchasedAmount)}</b> • Hours used: <b>{hoursUsed}</b> hrs • Hours remaining: <b>{hoursRemaining}</b> hrs
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      <Dialog open={pickPkgOpen} onOpenChange={setPickPkgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Choose package</DialogTitle>
            <DialogDescription>Pick number of hours for {selectedExpert?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {PACKAGE_HOURS.map((hours) => (
              <Button key={hours} variant={selectedHours === hours ? "default" : "outline"} onClick={() => setSelectedHours(hours)}>
                {pkgRateLabel(selectedExpert ?? experts[0], hours)}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <div className="flex items-center justify-between w-full">
              <Button variant="ghost" onClick={() => setPickPkgOpen(false)}>
                Cancel
              </Button>
              <BrandButton onClick={handleContinueToScreening}>Continue</BrandButton>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={screeningOpen} onOpenChange={setScreeningOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Screening questions</DialogTitle>
            <DialogDescription>
              Add up to five optional questions. The expert will review before acknowledging the package.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {screeningQuestions.map((question, index) => (
              <div key={index} className="grid gap-2">
                <Label>Question {index + 1}</Label>
                <Input
                  value={question}
                  onChange={(event) =>
                    setScreeningQuestions((prev) => prev.map((item, idx) => (idx === index ? event.target.value : item)))
                  }
                  placeholder="Describe your challenge"
                />
              </div>
            ))}
            {screeningQuestions.length < 5 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setScreeningQuestions((prev) => [...prev, ""])}
              >
                Add another question
              </Button>
            ) : null}
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setScreeningOpen(false)}>
              Back
            </Button>
            <BrandButton onClick={handleContinueToConfirm}>Continue</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmBuyOpen} onOpenChange={setConfirmBuyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm purchase</DialogTitle>
            <DialogDescription>Review the summary and confirm your order.</DialogDescription>
          </DialogHeader>
          {selectedExpert ? (
            <div className="space-y-3">
              <div className="text-sm">
                <b>Expert:</b> {selectedExpert.name}
              </div>
              <div className="text-sm">
                <b>Package:</b> {selectedHours} hour{selectedHours > 1 ? "s" : ""}
              </div>
              <div className="text-sm">
                <b>Amount:</b> {rupee(packagePrice(selectedExpert.rate, selectedHours))}
              </div>
              {screeningQuestions.filter(Boolean).length > 0 ? (
                <div className="text-sm">
                  <b>Screening questions:</b>
                  <ul className="list-disc list-inside text-muted-foreground">
                    {screeningQuestions.filter(Boolean).map((question, index) => (
                      <li key={index}>{question}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <Switch checked={acceptTermsBuy} onCheckedChange={setAcceptTermsBuy} />
                <span className="text-xs text-muted-foreground">
                  I agree to the terms and conditions.
                </span>
              </div>
            </div>
          ) : null}
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setConfirmBuyOpen(false)}>
              Back
            </Button>
            <BrandButton onClick={handleConfirmPurchase}>Confirm</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={chooseDateOpen} onOpenChange={setChooseDateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pick date & slots</DialogTitle>
            <DialogDescription>Choose a date and select one or more 30-minute slots.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label>Date</Label>
              <Input type="date" value={scheduleDate} min={ymd(new Date())} onChange={(event) => setScheduleDate(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Available slots</Label>
              {availableSlots.length === 0 ? (
                <div className="text-xs text-muted-foreground">No available slots for the selected date.</div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlots.some((selected) => selected.start === slot.start && selected.end === slot.end);
                    return (
                      <Button key={`${slot.start}-${slot.end}`} variant={isSelected ? "default" : "outline"} onClick={() => toggleSlotSelection(slot)}>
                        <Clock className="h-4 w-4 mr-2" />
                        {minutesToTimeStr(slot.start)}-{minutesToTimeStr(slot.end)}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setChooseDateOpen(false)}>
              Cancel
            </Button>
            <BrandButton onClick={() => setConfirmSlotOpen(true)}>Continue</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmSlotOpen} onOpenChange={setConfirmSlotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm slots</DialogTitle>
            <DialogDescription>Confirm the selected slots for booking.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm">
              <b>Date:</b> {scheduleDate}
            </div>
            <div className="text-sm">
              <b>Slots:</b>
              <ul className="list-disc list-inside text-muted-foreground">
                {selectedSlots
                  .sort((a, b) => a.start - b.start)
                  .map((slot) => (
                    <li key={`${slot.start}-${slot.end}`}>
                      {minutesToTimeStr(slot.start)}-{minutesToTimeStr(slot.end)}
                    </li>
                  ))}
              </ul>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={acceptTermsSlot} onCheckedChange={setAcceptTermsSlot} />
              <span className="text-xs text-muted-foreground">
                I confirm these slots match my availability.
              </span>
            </div>
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setConfirmSlotOpen(false)}>
              Back
            </Button>
            <BrandButton onClick={handleConfirmSlots}>Book slots</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel session</DialogTitle>
            <DialogDescription>Provide a reason to notify the expert.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Reason</Label>
            <textarea className="min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>
              Back
            </Button>
            <Button variant="destructive" onClick={handleConfirmCancel}>
              Cancel session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={completeOpen} onOpenChange={setCompleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark session complete</DialogTitle>
            <DialogDescription>Provide completion details for your records.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label>Location / Platform</Label>
              <Input value={completePlace} onChange={(event) => setCompletePlace(event.target.value)} placeholder="e.g., Google Meet" />
            </div>
            <div className="grid gap-2">
              <Label>Topic covered</Label>
              <Input value={completeTopic} onChange={(event) => setCompleteTopic(event.target.value)} placeholder="Summary of the discussion" />
            </div>
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setCompleteOpen(false)}>
              Back
            </Button>
            <BrandButton onClick={handleConfirmComplete}>Mark complete</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share feedback</DialogTitle>
            <DialogDescription>Rate your expert and share any comments.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {Array.from({ length: 5 }, (_, index) => {
                const ratingValue = index + 1;
                return (
                  <button
                    key={ratingValue}
                    type="button"
                    onClick={() => setFeedbackRating(ratingValue)}
                    className={`transition-colors ${ratingValue <= feedbackRating ? "text-yellow-500" : "text-muted-foreground"}`}
                  >
                    <Star className="h-6 w-6" />
                  </button>
                );
              })}
            </div>
            <div className="grid gap-2">
              <Label>Comments</Label>
              <textarea className="min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={feedbackText} onChange={(event) => setFeedbackText(event.target.value)} />
            </div>
          </div>
          <DialogFooter className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => setFeedbackOpen(false)}>
              Later
            </Button>
            <BrandButton onClick={handleSubmitFeedback}>Submit</BrandButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ExpertDashboardProps = {
  brand: Brand;
  user: ExpertUser;
  onLogout: () => void;
  onReset: () => void;
  purchasesState: PersistentState<Purchase[]>;
  sessionsState: PersistentState<Session[]>;
  expertSlotsState: PersistentState<ExpertAvailability[]>;
  expertsState: PersistentState<Expert[]>;
  users: AnyUser[];
};

function ExpertDashboard({
  brand,
  user,
  onLogout,
  onReset,
  purchasesState,
  sessionsState,
  expertSlotsState,
  expertsState,
  users,
}: ExpertDashboardProps) {
  const [purchases, setPurchases] = purchasesState;
  const [sessions, setSessions] = sessionsState;
  const [expertSlots, setExpertSlots] = expertSlotsState;
  const [experts, setExperts] = expertsState;

  const expertProfile = useMemo(() => experts.find((expert) => expert.id === user.expertId), [experts, user.expertId]);

  const clientsById = useMemo(() => {
    const map = new Map<string, AnyUser>();
    users.forEach((candidate) => {
      map.set(candidate.id, candidate);
    });
    return map;
  }, [users]);

  const pendingPurchases = useMemo(
    () => purchases.filter((purchase) => purchase.expertId === user.expertId && purchase.validated === false),
    [purchases, user.expertId],
  );

  const acknowledgedPurchases = useMemo(
    () => purchases.filter((purchase) => purchase.expertId === user.expertId && purchase.validated === true),
    [purchases, user.expertId],
  );

  const mySessions = useMemo(
    () => sessions.filter((session) => session.expertId === user.expertId),
    [sessions, user.expertId],
  );

  const upcomingSessions = useMemo(
    () =>
      mySessions
        .filter((session) => session.status !== "cancelled" && sessionIsUpcoming(session))
        .sort((a, b) => sessionTimestamp(a) - sessionTimestamp(b)),
    [mySessions],
  );

  const pastSessions = useMemo(
    () =>
      mySessions
        .filter((session) => session.status !== "upcoming" || !sessionIsUpcoming(session))
        .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a)),
    [mySessions],
  );

  const [availabilityDate, setAvailabilityDate] = useState(() => ymd(new Date()));
  const [windowStart, setWindowStart] = useState(expertProfile?.dayStart ?? "09:00");
  const [windowEnd, setWindowEnd] = useState(expertProfile?.dayEnd ?? "17:00");

  const availabilityForDate = useMemo(() => {
    return expertSlots.find((entry) => entry.expertId === user.expertId && entry.date === availabilityDate)?.windows ?? [];
  }, [expertSlots, availabilityDate, user.expertId]);

  const handleAcknowledgePurchase = useCallback(
    (purchaseId: string) => {
      setPurchases((previous) =>
        previous.map((purchase) =>
          purchase.id === purchaseId
            ? { ...purchase, validated: true, acknowledgedAt: new Date().toISOString() }
            : purchase,
        ),
      );
      toast.success("Purchase acknowledged");
    },
    [setPurchases],
  );

  const handleAddWindow = useCallback(() => {
    if (!expertProfile) return;
    const startMin = timeStrToMinutes(windowStart);
    const endMin = timeStrToMinutes(windowEnd);
    if (endMin <= startMin) {
      toast.error("End time must be after start time");
      return;
    }

    setExpertSlots((previous) => {
      const withoutCurrent = previous.filter((entry) => !(entry.expertId === user.expertId && entry.date === availabilityDate));
      const current = previous.find((entry) => entry.expertId === user.expertId && entry.date === availabilityDate);
      const updatedWindows = [...(current?.windows ?? []), { start: startMin, end: endMin }].sort((a, b) => a.start - b.start);
      return [...withoutCurrent, { expertId: user.expertId, date: availabilityDate, windows: updatedWindows }];
    });

    toast.success("Availability window added");
  }, [availabilityDate, expertProfile, setExpertSlots, user.expertId, windowEnd, windowStart]);

  const handleRemoveWindow = useCallback(
    (start: number, end: number) => {
      setExpertSlots((previous) =>
        previous
          .map((entry) =>
            entry.expertId === user.expertId && entry.date === availabilityDate
              ? { ...entry, windows: entry.windows.filter((window) => !(window.start === start && window.end === end)) }
              : entry,
          )
          .filter((entry) => entry.windows.length > 0),
      );
    },
    [availabilityDate, setExpertSlots, user.expertId],
  );

  const handleUpdateRate = useCallback(
    (newRate: number) => {
      if (!expertProfile) return;
      setExperts((previous) => previous.map((expert) => (expert.id === expertProfile.id ? { ...expert, rate: newRate } : expert)));
      toast.success("Hourly rate updated");
    },
    [expertProfile, setExperts],
  );

  const handleExpertComplete = useCallback(
    (session: Session) => {
      const topic = window.prompt("Topic covered?", session.completedTopic || "");
      if (!topic) return;
      const place = window.prompt("Location / platform?", session.completedPlace || "");
      if (!place) return;
      setSessions((previous) =>
        previous.map((item) =>
          item.id === session.id
            ? {
                ...item,
                status: "completed",
                completedAt: new Date().toISOString(),
                completedTopic: topic,
                completedPlace: place,
                completedDuration: item.endMin - item.startMin,
              }
            : item,
        ),
      );
      toast.success("Session marked completed");
    },
    [setSessions],
  );

  const handleExpertCancel = useCallback(
    (session: Session) => {
      const reason = window.prompt("Reason for cancellation?", "Expert unavailable");
      if (!reason) return;
      setSessions((previous) =>
        previous.map((item) =>
          item.id === session.id
            ? {
                ...item,
                status: "cancelled",
                cancelReason: reason,
                cancelledBy: user.id,
                cancelledAt: new Date().toISOString(),
              }
            : item,
        ),
      );

      setPurchases((previous) =>
        previous.map((purchase) =>
          purchase.id === session.purchaseId
            ? {
                ...purchase,
                hoursRemaining: Number(
                  Math.min(purchase.packageHours, purchase.hoursRemaining + (session.endMin - session.startMin) / 60).toFixed(2),
                ),
              }
            : purchase,
        ),
      );
      toast.success("Session cancelled and hours refunded");
    },
    [setPurchases, setSessions, user.id],
  );

  if (!expertProfile) {
    return (
      <div className="min-h-screen">
        <BrandHeader brand={brand} userName={user.name} onLogout={onLogout} onReset={onReset} />
        <main className="max-w-4xl mx-auto p-6">
          <Card>
            <CardContent className="p-6">Expert profile not found.</CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <BrandHeader brand={brand} userName={expertProfile.name} onLogout={onLogout} onReset={onReset} />
      <main className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <section className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Pending packages</CardTitle>
              <CardDescription>Review screening questions and acknowledge packages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingPurchases.length === 0 ? (
                <div className="text-sm text-muted-foreground">No packages awaiting acknowledgement.</div>
              ) : (
                pendingPurchases.map((purchase) => {
                  const client = clientsById.get(purchase.userId);
                  return (
                    <div key={purchase.id} className="border rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{client?.name || "Client"}</div>
                          <div className="text-xs text-muted-foreground">
                            {purchase.packageHours} hrs • {rupee(purchase.amount)} • Purchased {new Date(purchase.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <BrandButton size="sm" onClick={() => handleAcknowledgePurchase(purchase.id)}>
                          Acknowledge
                        </BrandButton>
                      </div>
                      {purchase.screening.length > 0 ? (
                        <div className="text-xs text-muted-foreground space-y-1">
                          <div className="font-medium text-foreground">Screening</div>
                          <ul className="list-disc list-inside space-y-1">
                            {purchase.screening.map((question, index) => (
                              <li key={index}>{question}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Availability overrides</CardTitle>
              <CardDescription>Override default working hours for specific dates.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label>Date</Label>
                <Input type="date" value={availabilityDate} min={ymd(new Date())} onChange={(event) => setAvailabilityDate(event.target.value)} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-1">
                  <Label>Start time</Label>
                  <Input type="time" value={windowStart} onChange={(event) => setWindowStart(event.target.value)} />
                </div>
                <div className="grid gap-1">
                  <Label>End time</Label>
                  <Input type="time" value={windowEnd} onChange={(event) => setWindowEnd(event.target.value)} />
                </div>
              </div>
              <BrandButton onClick={handleAddWindow}>Add window</BrandButton>
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground">Windows for {availabilityDate}</div>
                {availabilityForDate.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No overrides added.</div>
                ) : (
                  availabilityForDate.map((window) => (
                    <div key={`${window.start}-${window.end}`} className="flex items-center justify-between text-sm border rounded-lg px-3 py-2">
                      <span>
                        {minutesToTimeStr(window.start)}-{minutesToTimeStr(window.end)}
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => handleRemoveWindow(window.start, window.end)}>
                        Remove
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Upcoming sessions</CardTitle>
              <CardDescription>Join, complete, or cancel sessions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingSessions.length === 0 ? (
                <div className="text-sm text-muted-foreground">No upcoming sessions.</div>
              ) : (
                upcomingSessions.map((session) => {
                  const client = clientsById.get(session.userId);
                  return (
                    <div key={session.id} className="border rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{client?.name || "Client"}</div>
                          <div className="text-xs text-muted-foreground">
                            {session.date} • {minutesToTimeStr(session.startMin)}-{minutesToTimeStr(session.endMin)}
                          </div>
                        </div>
                        <a href={session.link} target="_blank" rel="noreferrer">
                          <BrandButton size="sm">Join</BrandButton>
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => handleExpertComplete(session)}>
                          Complete
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleExpertCancel(session)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Past sessions</CardTitle>
              <CardDescription>Recently completed or cancelled sessions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pastSessions.length === 0 ? (
                <div className="text-sm text-muted-foreground">No past sessions yet.</div>
              ) : (
                pastSessions.slice(0, 6).map((session) => {
                  const client = clientsById.get(session.userId);
                  return (
                    <div key={session.id} className="border rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{client?.name || "Client"}</div>
                          <div className="text-xs text-muted-foreground">
                            {session.date} • {minutesToTimeStr(session.startMin)}-{minutesToTimeStr(session.endMin)} • {session.status}
                          </div>
                        </div>
                        {session.status === "completed" ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-destructive" />}
                      </div>
                      {session.completedTopic ? (
                        <div className="text-xs text-muted-foreground">Topic: {session.completedTopic}</div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Update your key details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Domain</div>
                <div className="text-sm font-medium">{DOMAINS.find((domain) => domain.id === expertProfile.domain)?.label}</div>
              </div>
              <div className="grid gap-2">
                <Label>Hourly rate</Label>
                <Input
                  type="number"
                  min={0}
                  value={expertProfile.rate}
                  onChange={(event) => handleUpdateRate(Number(event.target.value))}
                />
              </div>
              <div className="text-xs text-muted-foreground">
                Default hours: {expertProfile.dayStart} – {expertProfile.dayEnd}
              </div>
              <div className="text-xs text-muted-foreground">Workdays: {expertProfile.workdays.join(", ")}</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Acknowledged packages</CardTitle>
              <CardDescription>Summary of active client packages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {acknowledgedPurchases.length === 0 ? (
                <div className="text-sm text-muted-foreground">No active packages.</div>
              ) : (
                acknowledgedPurchases.map((purchase) => {
                  const client = clientsById.get(purchase.userId);
                  return (
                    <div key={purchase.id} className="border rounded-xl p-3 text-sm">
                      <div className="font-medium">{client?.name || "Client"}</div>
                      <div className="text-xs text-muted-foreground">
                        Package: {purchase.packageHours} hrs • Remaining: {purchase.hoursRemaining} hrs • Purchased {new Date(purchase.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}

type AdminDashboardProps = {
  brand: Brand;
  user: AdminUser;
  onLogout: () => void;
  onReset: () => void;
  expertsState: PersistentState<Expert[]>;
  pkgMultiplierState: PersistentState<PackageMultiplierMap>;
  usersState: PersistentState<AnyUser[]>;
  onUpdateBrand: (brand: Brand) => void;
};

function AdminDashboard({ brand, user, onLogout, onReset, expertsState, pkgMultiplierState, usersState, onUpdateBrand }: AdminDashboardProps) {
  const [experts, setExperts] = expertsState;
  const [pkgMult, setPkgMult] = pkgMultiplierState;
  const [users, setUsers] = usersState;

  const [brandDraft, setBrandDraft] = useState<Brand>(brand);

  useEffect(() => {
    setBrandDraft(brand);
  }, [brand]);

  const handleBrandChange = useCallback(
    (field: keyof Brand | keyof BrandColors, value: string) => {
      if (field === "primary" || field === "accent") {
        setBrandDraft((previous) => ({ ...previous, colors: { ...previous.colors, [field]: value } }));
      } else {
        setBrandDraft((previous) => ({ ...previous, [field as keyof Brand]: value }));
      }
    },
    [],
  );

  const handleSaveBrand = useCallback(() => {
    onUpdateBrand(brandDraft);
    toast.success("Brand updated");
  }, [brandDraft, onUpdateBrand]);

  const handleMultiplierChange = useCallback(
    (hours: number, value: number) => {
      setPkgMult((previous) => ({ ...previous, [hours]: value }));
    },
    [setPkgMult],
  );

  const handleToggleUser = useCallback(
    (userId: string, active: boolean) => {
      setUsers((previous) => previous.map((entry) => (entry.id === userId ? { ...entry, active } : entry)));
    },
    [setUsers],
  );

  const handleExpertField = useCallback(
    (expertId: string, field: keyof Expert, value: string | number) => {
      setExperts((previous) =>
        previous.map((expert) => (expert.id === expertId ? { ...expert, [field]: value } : expert)),
      );
    },
    [setExperts],
  );

  const totalActiveUsers = users.filter((entry) => entry.active).length;
  const expertCount = experts.length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <BrandHeader brand={brand} userName={user.name} onLogout={onLogout} onReset={onReset} />
      <main className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <section className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Brand settings</CardTitle>
              <CardDescription>Update brand name, tagline, and colors.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2">
                <Label>Brand name</Label>
                <Input value={brandDraft.name} onChange={(event) => handleBrandChange("name", event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Tagline</Label>
                <Input value={brandDraft.tagline} onChange={(event) => handleBrandChange("tagline", event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Primary color</Label>
                <Input type="color" value={brandDraft.colors.primary} onChange={(event) => handleBrandChange("primary", event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Accent color</Label>
                <Input type="color" value={brandDraft.colors.accent} onChange={(event) => handleBrandChange("accent", event.target.value)} />
              </div>
              <BrandButton onClick={handleSaveBrand}>Save brand</BrandButton>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Platform snapshot</CardTitle>
              <CardDescription>Quick metrics for your workspace.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Active users</span>
                <span className="font-medium">{totalActiveUsers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Experts listed</span>
                <span className="font-medium">{expertCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Brand primary</span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border" style={{ backgroundColor: brandDraft.colors.primary }} />
                  {brandDraft.colors.primary}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Brand accent</span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border" style={{ backgroundColor: brandDraft.colors.accent }} />
                  {brandDraft.colors.accent}
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Package multipliers</CardTitle>
              <CardDescription>Configure pricing multipliers for larger packages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {PACKAGE_HOURS.map((hours) => (
                <div key={hours} className="flex items-center justify-between gap-3">
                  <div>{hours} hour{hours > 1 ? "s" : ""}</div>
                  <Input
                    type="number"
                    className="w-24"
                    min={0}
                    step={0.05}
                    value={pkgMult[hours] ?? 1}
                    onChange={(event) => handleMultiplierChange(hours, Number(event.target.value))}
                  />
                </div>
              ))}
              <div className="text-xs text-muted-foreground">Values are multiplied with expert rate × hours.</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>User management</CardTitle>
              <CardDescription>Activate or pause user access.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {users.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between border rounded-xl px-3 py-2">
                  <div>
                    <div className="font-medium">{entry.name}</div>
                    <div className="text-xs text-muted-foreground">{entry.role}</div>
                  </div>
                  <Switch checked={entry.active} onCheckedChange={(checked) => handleToggleUser(entry.id, checked)} />
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section>
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Experts</CardTitle>
              <CardDescription>Edit expert availability basics.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {experts.map((expert) => (
                <div key={expert.id} className="border rounded-xl p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{expert.name}</div>
                      <div className="text-xs text-muted-foreground">{DOMAINS.find((domain) => domain.id === expert.domain)?.label}</div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Sparkles className="h-4 w-4" /> Rating {expert.rating}
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="grid gap-1">
                      <Label>Hourly rate</Label>
                      <Input type="number" min={0} value={expert.rate} onChange={(event) => handleExpertField(expert.id, "rate", Number(event.target.value))} />
                    </div>
                    <div className="grid gap-1">
                      <Label>Day start</Label>
                      <Input type="time" value={expert.dayStart} onChange={(event) => handleExpertField(expert.id, "dayStart", event.target.value)} />
                    </div>
                    <div className="grid gap-1">
                      <Label>Day end</Label>
                      <Input type="time" value={expert.dayEnd} onChange={(event) => handleExpertField(expert.id, "dayEnd", event.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}

