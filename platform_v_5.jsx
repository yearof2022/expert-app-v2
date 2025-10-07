import React, { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { motion } from "framer-motion";
import { Star, LogOut, RotateCcw, Search, Shield, Wallet, Banknote, FileCheck2, ShieldAlert } from "lucide-react";

// ---- shadcn/ui (assumed available in your project) ----
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

/*********************************
 *  BRANDING / THEME (safe, small)
 *********************************/
const LS_BRAND = "odx_brand_v8"; // {name, tagline, colors:{primary, accent}, logoDataUrl}
const DEFAULT_BRAND = {
  name: "Sahakar Sarathi",
  tagline: "साथ जुड़ें, साथ बढ़ें",
  colors: { primary: "#2F6F3F", accent: "#F28C28" },
  logoDataUrl: null as string | null,
};

function BrandStyles({ brand }: { brand: typeof DEFAULT_BRAND }) {
  const css = `:root{--brand-primary:${brand.colors.primary};--brand-accent:${brand.colors.accent}}`;
  return <style>{css}</style>;
}

function BrandButton(props: any) {
  const { className = "", style = {}, children, ...rest } = props;
  return (
    <Button
      className={`text-white ${className}`}
      style={{ backgroundColor: "var(--brand-primary)", borderColor: "var(--brand-primary)", ...style }}
      {...rest}
    >
      {children}
    </Button>
  );
}

function BrandHeader({ brand, userName, onLogout, onReset }: { brand: typeof DEFAULT_BRAND; userName?: string; onLogout?: () => void; onReset?: () => void; }){
  return (
    <header className="max-w-6xl mx-auto p-4 md:p-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {brand.logoDataUrl ? (
          <img src={brand.logoDataUrl} alt={brand.name} className="h-10 w-10 rounded-md object-contain" />
        ) : (
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white font-semibold" style={{ backgroundColor: "var(--brand-primary)" }}>
            {brand.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <div className="text-xl md:text-2xl font-semibold" style={{ color: "var(--brand-primary)" }}>{brand.name}</div>
          <div className="text-xs text-muted-foreground">{brand.tagline || "Friendly expert advisory, on demand"}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {userName && <div className="text-sm">Hello, <b>{userName}</b></div>}
        {onReset && (<Button variant="outline" size="sm" onClick={onReset}><RotateCcw className="h-4 w-4 mr-2"/>Reset</Button>)}
        {onLogout && (<Button variant="outline" size="sm" onClick={onLogout}><LogOut className="h-4 w-4 mr-2"/>Logout</Button>)}
      </div>
    </header>
  );
}

/***********************
 * CONSTANTS & HELPERS  *
 ***********************/
const DOMAINS = [
  { id: "cyber", label: "Cybersecurity", icon: Shield },
  { id: "tax", label: "Tax/Finance", icon: Wallet },
  { id: "core", label: "Core Banking System", icon: Banknote },
  { id: "procure", label: "Procurement", icon: FileCheck2 },
  { id: "reg", label: "Regulatory Compliance", icon: ShieldAlert },
];

const SLOT_MIN = 30; // 30‑minute slots
const PACKAGE_HOURS = [1, 4, 10, 20];

const LS_USER = "odx_user_v8";
const LS_USERS = "odx_users_v8";
const LS_PURCHASES = "odx_purchases_v8"; // {validated:boolean, screening:string[]}
const LS_SESSIONS = "odx_sessions_v8";
const LS_EXPERTS = "odx_experts_v8";
const LS_EXPERT_SLOTS = "odx_explicit_windows_v8"; // expert availability windows
const LS_FEEDBACK = "odx_feedback_v8";
const LS_PKG_MULT = "odx_pkg_mult_v3"; // {1:1,4:1,10:0.9,20:0.85}

function timeStrToMinutes(t: string){ const [h,m] = t.split(":").map(Number); return h*60 + m; }
function minutesToTimeStr(mins: number){ const h = Math.floor(mins/60); const m = mins%60; return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`; }
function ymd(d: Date | string){ const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; }
function rupee(n: number | string){ return `₹${Number(n||0).toLocaleString('en-IN')}`; }
function overlaps(aStart:number,aEnd:number,bStart:number,bEnd:number){ return Math.max(aStart,bStart) < Math.min(aEnd,bEnd); }
function saveLS<T>(k: string,v: T){ localStorage.setItem(k, JSON.stringify(v)); }
function loadLS<T>(k: string,fb: T): T{ try{ const v = JSON.parse(localStorage.getItem(k) as string); return (v ?? fb) as T; } catch { return fb; } }

/***************
 * MOCK DATA   *
 ***************/
const MOCK_USERS = [
  { id: "u1", username: "ravi", password: "ravi123", name: "Ravi Kumar", email: "ravi@example.com", role: "client", active: true },
  { id: "u2", username: "anita", password: "anita123", name: "Anita Verma", email: "anita@example.com", role: "client", active: true },
  { id: "u3", username: "sara", password: "sara123", name: "Sara Khan", email: "sara@example.com", role: "client", active: true },
  { id: "admin", username: "admin", password: "admin123", name: "Super Admin", email: "admin@example.com", role: "admin", active: true },
  { id: "ex1", username: "nikhil", password: "nikhil123", name: "Nikhil Sharma", email: "nikhil@secure.co", role: "expert", expertId: "e1", active: true },
  { id: "ex2", username: "priya", password: "priya123", name: "Priya Iyer", email: "priya@defend.in", role: "expert", expertId: "e2", active: true },
];

const MOCK_EXPERTS = [
  { id: "e1", name: "Nikhil Sharma", domain: "cyber", description: "Helps small businesses secure phones, laptops, and Wi‑Fi.", experience: "8 years • Ex‑BCG Platinion", rating: 4.7, rate: 1500, dayStart: "09:00", dayEnd: "17:00", workdays: [1,2,3,4,5] },
  { id: "e2", name: "Priya Iyer", domain: "tax", description: "Tax filing and GST guidance for SMEs.", experience: "10 years • Chartered Accountant", rating: 4.8, rate: 1200, dayStart: "10:00", dayEnd: "18:00", workdays: [1,2,3,4,5] },
  { id: "e3", name: "Amit Das", domain: "core", description: "Core banking setup and CBS vendor selection.", experience: "9 years • Ex‑Oracle Flexcube", rating: 4.6, rate: 2000, dayStart: "11:00", dayEnd: "19:00", workdays: [1,2,3,4,5] },
  { id: "e4", name: "Sneha Joshi", domain: "procure", description: "Vendor comparison and basic contract review.", experience: "7 years • CIPS Level 4", rating: 4.4, rate: 900, dayStart: "09:00", dayEnd: "17:00", workdays: [1,2,3,4,5] },
  { id: "e5", name: "Farah Ali", domain: "reg", description: "RBI, SEBI and local licence support.", experience: "12 years • Compliance Officer", rating: 4.9, rate: 1800, dayStart: "10:00", dayEnd: "18:00", workdays: [1,2,3,4,5] },
];

const DEFAULT_PKG_MULT: Record<string, number> = { 1: 1.0, 4: 1.0, 10: 0.9, 20: 0.85 };

/*************************
 * SLOT/SESSION UTILITIES *
 *************************/
function computeSlotsForDate(
  expert: any,
  dateISO: string,
  sessions: any[],
  explicitWindows: { expertId: string; date: string; windows: { start:number; end:number }[]; }[]
){
  const todays = sessions.filter(s=> s.expertId===expert.id && s.date===dateISO && s.status!=="cancelled");
  const rec = (explicitWindows||[]).find(r=> r.expertId===expert.id && r.date===dateISO);
  let baseWindows = rec ? (rec.windows || []) : [];

  if (!baseWindows || baseWindows.length===0){
    const dow = new Date(dateISO).getDay();
    if(!(expert.workdays||[]).includes(dow)) return [];
    baseWindows = [{ start: timeStrToMinutes(expert.dayStart), end: timeStrToMinutes(expert.dayEnd) }];
  }

  const out: {start:number; end:number}[] = [];
  for (const w of baseWindows){
    for(let t=w.start; t + SLOT_MIN <= w.end; t += SLOT_MIN){
      const clash = todays.some(x=> overlaps(t, t+SLOT_MIN, x.startMin, x.endMin));
      if(!clash) out.push({ start: t, end: t+SLOT_MIN });
    }
  }
  out.sort((a,b)=> a.start-b.start);
  return out;
}

function dateTimeMin(s:any){ const [y,mo,d] = s.date.split("-").map(Number); return new Date(y, mo-1, d, Math.floor(s.startMin/60), s.startMin%60).getTime(); }
function sessionIsUpcoming(s:any){ return dateTimeMin(s) > Date.now(); }

// Group consecutive 30‑min sessions (same purchase, same date, same expert)
function groupConsecutiveSessionsSamePurchase(list:any[]){
  const sorted = [...(list||[])].sort((a,b)=>{
    if(a.date!==b.date) return a.date.localeCompare(b.date);
    if(a.expertId!==b.expertId) return a.expertId.localeCompare(b.expertId);
    if(a.purchaseId!==b.purchaseId) return a.purchaseId.localeCompare(b.purchaseId);
    return a.startMin - b.startMin;
  });
  const groups:any[] = [];
  let g:any = null;
  for(const s of sorted){
    if(s.status==='cancelled') continue;
    if(!g){ g = { expertId: s.expertId, purchaseId: s.purchaseId, date: s.date, startMin: s.startMin, endMin: s.endMin, link: s.link, groupIds: [s.id] }; continue; }
    if(g.expertId===s.expertId && g.purchaseId===s.purchaseId && g.date===s.date && g.endMin===s.startMin){ g.endMin = s.endMin; g.groupIds.push(s.id); }
    else { groups.push(g); g = { expertId: s.expertId, purchaseId: s.purchaseId, date: s.date, startMin: s.startMin, endMin: s.endMin, link: s.link, groupIds: [s.id] }; }
  }
  if(g) groups.push(g);
  return groups;
}

/****************
 * UI WIDGETS   *
 ****************/
function Stars({ value = 0, count }:{ value?: number; count?: number }){
  const full = Math.floor(value||0);
  const half = (value||0) - full >= 0.5;
  return (
    <div className="flex items-center gap-1">
      {Array.from({length:5}, (_,i)=> (
        <Star key={i} className={`h-4 w-4 ${i < full ? 'fill-current' : half && i===full ? 'fill-current opacity-60' : 'opacity-30'}`} style={{ color: 'var(--brand-primary)' }} />
      ))}
      <span className="text-xs text-muted-foreground">{(value||0).toFixed(1)}{typeof count==='number'?` (${count})`:''}</span>
    </div>
  );
}

function Avatar({ name }:{ name: string }){
  const initials = (name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  return <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: 'var(--brand-accent)', color: 'white' }}>{initials}</div>;
}

/****************
 * SIDEBAR (ONE)
 * — Define ONCE to avoid "Identifier 'Sidebar' declared" errors
 ****************/
function Sidebar({ items, active, onChange }:{ items:{id:string;label:string;icon?:any}[]; active:string; onChange:(id:string)=>void; }){
  return (
    <nav className="sticky top-4">
      <div className="text-xs font-semibold mb-2" style={{ color: 'var(--brand-primary)' }}>Navigation</div>
      <div className="space-y-1">
        {items.map(it=> (
          <Button key={it.id} variant={active===it.id? 'default':'ghost'} className="w-full justify-start" onClick={()=> onChange(it.id)}>
            {it.icon ? <it.icon className="h-4 w-4 mr-2"/> : null}
            {it.label}
          </Button>
        ))}
      </div>
    </nav>
  );
}

/****************
 * LOGIN SCREEN *
 ****************/
function Login({ onLogin }:{ onLogin:(u:any)=>void }){
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  function submit(){
    const users = loadLS(LS_USERS, MOCK_USERS);
    const user = users.find((u:any)=> u.username===username && u.password===password && u.active!==false);
    if(user) onLogin(user); else toast.error("Wrong username/password or user inactive");
  }
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl" style={{ color: 'var(--brand-primary)' }}>On‑Demand Experts</CardTitle>
          <CardDescription>Simple help for your business</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2"><Label>Username</Label><Input value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g., ravi" /></div>
          <div className="grid gap-2"><Label>Password</Label>
            <div className="flex gap-2">
              <Input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••" />
              <Button type="button" variant="outline" onClick={()=>setShow(s=>!s)}>{show?"Hide":"Show"}</Button>
            </div>
          </div>
          <BrandButton className="w-full text-base" onClick={submit}>Continue</BrandButton>
          <div className="text-xs text-muted-foreground">Clients: <b>ravi/ravi123</b>, <b>anita/anita123</b>, <b>sara/sara123</b> • Experts: <b>nikhil/nikhil123</b>, <b>priya/priya123</b> • Admin: <b>admin/admin123</b></div>
        </CardContent>
      </Card>
    </div>
  );
}

/****************
 * EXPERT CARD  *
 ****************/
function ExpertCard({ expert, onBook, ratingValue, ratingCount }:{ expert:any; onBook:(ex:any)=>void; ratingValue?:number; ratingCount?:number; }){
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={expert.name} />
            <div>
              <CardTitle className="text-lg leading-tight">{expert.name}</CardTitle>
              <CardDescription className="text-xs">{DOMAINS.find(d=>d.id===expert.domain)?.label}</CardDescription>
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
          <BrandButton onClick={()=>onBook(expert)} className="text-base">Book consultation</BrandButton>
        </div>
      </CardContent>
    </Card>
  );
}

/***************
 * MAIN  APP    *
 ***************/
export default function App(){
  const [brand, setBrand] = useState(()=> loadLS(LS_BRAND, DEFAULT_BRAND));
  useEffect(()=> saveLS(LS_BRAND, brand), [brand]);

  const [users, setUsers] = useState(()=> loadLS(LS_USERS, MOCK_USERS));
  useEffect(()=> saveLS(LS_USERS, users), [users]);

  const [user, setUser] = useState<any>(()=> loadLS(LS_USER, null));
  useEffect(()=> saveLS(LS_USER, user), [user]);

  const [experts, setExperts] = useState(()=> loadLS(LS_EXPERTS, MOCK_EXPERTS));
  useEffect(()=> saveLS(LS_EXPERTS, experts), [experts]);

  const [pkgMult, setPkgMult] = useState<Record<string,number>>(()=> loadLS(LS_PKG_MULT, DEFAULT_PKG_MULT));
  useEffect(()=> saveLS(LS_PKG_MULT, pkgMult), [pkgMult]);

  const [purchases, setPurchases] = useState<any[]>(()=> loadLS(LS_PURCHASES, []));
  const [sessions, setSessions] = useState<any[]>(()=> loadLS(LS_SESSIONS, []));
  const [expSlots, setExpSlots] = useState<any[]>(()=> loadLS(LS_EXPERT_SLOTS, []));
  const [feedback, setFeedback] = useState<any[]>(()=> loadLS(LS_FEEDBACK, []));
  useEffect(()=> saveLS(LS_PURCHASES, purchases), [purchases]);
  useEffect(()=> saveLS(LS_SESSIONS, sessions), [sessions]);
  useEffect(()=> saveLS(LS_EXPERT_SLOTS, expSlots), [expSlots]);
  useEffect(()=> saveLS(LS_FEEDBACK, feedback), [feedback]);

  function resetAll(){ try{ Object.keys(localStorage).forEach(k=> { if(k.startsWith("odx_")) localStorage.removeItem(k); }); }catch{} window.location.reload(); }

  if(!user) return (<><BrandStyles brand={brand} /><Login onLogin={setUser} /></>);

  if(user.role === "expert"){
    return (<>
      <BrandStyles brand={brand} />
      <ExpertDashboard brand={brand} user={user} onLogout={()=>setUser(null)} sessions={sessions} setSessions={setSessions} purchases={purchases} setPurchases={setPurchases} expSlots={expSlots} setExpSlots={setExpSlots} experts={experts} users={users} />
    </>);
  }

  if(user.role === "admin"){
    return (<>
      <BrandStyles brand={brand} />
      <AdminDashboard brand={brand} user={user} onLogout={()=>setUser(null)} experts={experts} setExperts={setExperts} pkgMult={pkgMult} setPkgMult={setPkgMult} users={users} />
    </>);
  }

  return (<>
    <BrandStyles brand={brand} />
    <ClientHome brand={brand} user={user} onLogout={()=>setUser(null)} experts={experts} purchases={purchases} setPurchases={setPurchases} sessions={sessions} setSessions={setSessions} pkgMult={pkgMult} expSlots={expSlots} feedback={feedback} setFeedback={setFeedback} />
  </>);
}

/****************
 * CLIENT HOME  *
 ****************/
function ClientHome({ brand, user, onLogout, experts, purchases, setPurchases, sessions, setSessions, pkgMult, expSlots, feedback, setFeedback }:{ brand:any; user:any; onLogout:()=>void; experts:any[]; purchases:any[]; setPurchases:(x:any)=>void; sessions:any[]; setSessions:(x:any)=>void; pkgMult:Record<string,number>; expSlots:any[]; feedback:any[]; setFeedback:(x:any)=>void; }){
  const [activeTab, setActiveTab] = useState("browse");
  const [domainFilter, setDomainFilter] = useState("cyber");
  const [search, setSearch] = useState("");

  // dialogs
  const [pickPkgOpen, setPickPkgOpen] = useState(false);
  const [screeningOpen, setScreeningOpen] = useState(false);
  const [confirmBuyOpen, setConfirmBuyOpen] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<any>(null);
  const [selectedHours, setSelectedHours] = useState<number>(1);
  const [acceptTermsBuy, setAcceptTermsBuy] = useState(false);
  const [screeningQs, setScreeningQs] = useState<string[]>([""]); // up to 5

  const [chooseDateOpen, setChooseDateOpen] = useState(false);
  const [confirmSlotOpen, setConfirmSlotOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState(ymd(new Date()));
  const [selectedSlots, setSelectedSlots] = useState<{start:number;end:number}[]>([]);
  const [acceptTermsSlot, setAcceptTermsSlot] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<any>(null);
  const [completePlace, setCompletePlace] = useState("");
  const [completeTopic, setCompleteTopic] = useState("");

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbTarget, setFbTarget] = useState<any>(null);
  const [fbRating, setFbRating] = useState(0);
  const [fbText, setFbText] = useState("");

  const visibleExperts = useMemo(()=>{
    const q = search.toLowerCase();
    return experts.filter(e=> e.domain===domainFilter && (!q || e.name.toLowerCase().includes(q)));
  }, [experts, domainFilter, search]);

  function aggRatingForExpert(expertId:string){
    const list = feedback.filter(f=> f.expertId===expertId);
    if(list.length===0) return null;
    const avg = list.reduce((s:number,r:any)=> s + Number(r.rating||0), 0) / list.length;
    return { value: avg, count: list.length };
  }

  const myPurchases = purchases.filter(p=> p.userId===user.id);
  const mySessions = sessions.filter(s=> s.userId===user.id);

  // auto update status
  useEffect(()=>{
    const updated = sessions.map(s=>{
      if(s.status==='cancelled' || s.status==='completed') return s;
      const status = sessionIsUpcoming(s) ? 'upcoming' : 'completed';
      return s.status===status ? s : { ...s, status };
    });
    if(JSON.stringify(updated)!==JSON.stringify(sessions)) setSessions(updated);
  }, [sessions, setSessions]);

  // feedback prompt when package used and all sessions finished
  useEffect(()=>{
    for(const p of myPurchases){
      const fbExists = feedback.some(f=> f.purchaseId===p.id && f.userId===user.id);
      if(p.hoursRemaining===0 && !fbExists){
        const sess = sessions.filter(s=> s.purchaseId===p.id);
        if(sess.length>0 && sess.every(s=> !sessionIsUpcoming(s))){
          setFbTarget({ expertId: p.expertId, purchaseId: p.id });
          setFbRating(0); setFbText(""); setFeedbackOpen(true);
          break;
        }
      }
    }
  }, [myPurchases, sessions]);

  function packagePrice(expertRate:number, hours:number){ const mult = Number(pkgMult[hours] ?? pkgMult[String(hours)] ?? 1); return Math.round(expertRate * hours * mult); }

  // purchase flow
  function openBook(ex:any){ setSelectedExpert(ex); setSelectedHours(1); setAcceptTermsBuy(false); setScreeningQs([""]); setPickPkgOpen(true); }
  function continueToScreening(){ setPickPkgOpen(false); setScreeningOpen(true); }
  function continueToConfirm(){ setScreeningOpen(false); setConfirmBuyOpen(true); }
  function confirmPurchase(){
    if(!acceptTermsBuy) return toast.error("Please accept the terms and conditions");
    const amount = packagePrice(selectedExpert.rate, selectedHours);
    const qs = screeningQs.map(s=> s.trim()).filter(Boolean).slice(0,5);
    const rec = { id: uuidv4(), userId: user.id, expertId: selectedExpert.id, packageHours: selectedHours, hoursRemaining: selectedHours, amount, createdAt: new Date().toISOString(), screening: qs, validated: false, acknowledgedAt: null };
    setPurchases((prev:any)=> [rec, ...prev]); setConfirmBuyOpen(false); setActiveTab("schedule"); toast.success("Purchase created. Waiting for expert acknowledgement before scheduling.");
  }

  // scheduling
  function openSchedule(purchase:any){ if(!purchase.validated){ toast.error("Awaiting expert acknowledgement"); return; } setSelectedPurchase(purchase); setScheduleDate(ymd(new Date())); setSelectedSlots([]); setAcceptTermsSlot(false); setChooseDateOpen(true); }
  function confirmSlot(){
    if(!acceptTermsSlot) return toast.error("Please accept the terms and conditions");
    if(!selectedPurchase || selectedSlots.length===0) return;
    const today = ymd(new Date());
    const nowMin = new Date().getHours()*60 + new Date().getMinutes();
    const expert = experts.find(e=> e.id===selectedPurchase.expertId);
    const avail = computeSlotsForDate(expert, scheduleDate, sessions, expSlots);
    const valid = selectedSlots.filter(s=>{
      if(scheduleDate < today) return false;
      if(scheduleDate===today && s.start <= nowMin) return false;
      return !!avail.find(a=> a.start===s.start && a.end===s.end);
    });
    if(valid.length===0) return toast.error("Selected slots are no longer available");
    const deduction = (SLOT_MIN/60) * valid.length;
    if(deduction > selectedPurchase.hoursRemaining + 1e-6) return toast.error("Not enough hours left for all slots");

    setPurchases((prev:any)=> prev.map((p:any)=> p.id===selectedPurchase.id ? { ...p, hoursRemaining: Number(Math.max(0, p.hoursRemaining - deduction).toFixed(2)) } : p));
    const created = valid.sort((a,b)=> a.start-b.start).map(v=> ({ id: uuidv4(), userId: user.id, expertId: selectedPurchase.expertId, purchaseId: selectedPurchase.id, date: scheduleDate, startMin: v.start, endMin: v.end, link: `https://meet.example.com/${uuidv4().slice(0,8)}`, status: "upcoming", createdAt: new Date().toISOString() }));
    setSessions((prev:any)=> [...created, ...prev]);
    setConfirmSlotOpen(false); setChooseDateOpen(false);
    const ex = experts.find(e=> e.id===selectedPurchase.expertId);
    toast.success(`Booked ${valid.length} slot${valid.length>1?'s':''} with ${ex.name}`);
  }

  // cancel / complete
  function canCancel(s:any){ return (dateTimeMin(s) - Date.now()) >= 24*60*60*1000; }
  function startCancel(s:any){ setCancelTarget(s); setCancelReason(""); setCancelOpen(true); }
  function startCancelGroup(g:any){ const first = sessions.find(x=> x.id===g.groupIds[0]); setCancelTarget({ ...(first||{}), groupIds: g.groupIds, startMin: g.startMin, endMin: g.endMin }); setCancelReason(""); setCancelOpen(true); }
  function confirmCancel(){
    if(!cancelTarget) return; if(!cancelReason.trim()) return toast.error("Please provide a cancellation reason");
    const ids = cancelTarget.groupIds ? cancelTarget.groupIds : [cancelTarget.id];
    const allOk = ids.every((id:string)=>{ const s = sessions.find(x=>x.id===id); return s && canCancel(s!); });
    if(!allOk){ setCancelOpen(false); return toast.error('You can cancel only up to 24 hours before start'); }
    setSessions((prev:any)=> prev.map((x:any)=> ids.includes(x.id) ? { ...x, status:'cancelled', cancelReason: cancelReason.trim(), cancelledBy: user.id, cancelledAt: new Date().toISOString() } : x));
    // refund minutes back to purchase
    const sample = sessions.find(x=>x.id===ids[0]);
    const totalMins = ids.reduce((sum:number,id:string)=>{ const s = sessions.find(x=>x.id===id); return sum + (s ? (s.endMin - s.startMin) : 0); }, 0);
    setPurchases((prev:any)=> prev.map((p:any)=> p.id===sample.purchaseId ? { ...p, hoursRemaining: Number(Math.min(p.packageHours, (p.hoursRemaining + totalMins/60)).toFixed(2)) } : p));
    setCancelOpen(false); toast.success(`Cancelled ${ids.length} slot${ids.length>1?'s':''}`);
  }

  function startComplete(s:any){ setCompleteTarget(s); setCompletePlace(""); setCompleteTopic(""); setCompleteOpen(true); }
  function startCompleteGroup(g:any){ const first = sessions.find(x=> x.id===g.groupIds[0]); setCompleteTarget({ ...first, groupIds: g.groupIds, startMin: g.startMin, endMin: g.endMin }); setCompletePlace(""); setCompleteTopic(""); setCompleteOpen(true); }
  function confirmComplete(){
    if(!completeTarget) return; if(!completePlace.trim() || !completeTopic.trim()) return toast.error('Please fill the place and topic');
    const ids = completeTarget.groupIds ? completeTarget.groupIds : [completeTarget.id];
    setSessions((prev:any)=> prev.map((x:any)=> ids.includes(x.id) ? { ...x, status:'completed', completedAt: new Date().toISOString(), completedPlace: completePlace.trim(), completedDuration: (x.endMin - x.startMin), completedTopic: completeTopic.trim() } : x));
    setCompleteOpen(false); toast.success(`Marked ${ids.length} session${ids.length>1?'s':''} complete`);
  }

  function hasFeedbackForPurchase(purchaseId:string){ return feedback.some(f=> f.purchaseId===purchaseId && f.userId===user.id); }
  function openFeedbackForPurchase(p:any){ setFbTarget({ expertId: p.expertId, purchaseId: p.id }); setFbRating(0); setFbText(""); setFeedbackOpen(true); }
  function submitFeedback(){ if(!fbTarget) return; if(!fbRating) return toast.error('Please select a star rating'); setFeedback((prev:any)=> [{ id: uuidv4(), userId: user.id, expertId: fbTarget.expertId, purchaseId: fbTarget.purchaseId, rating: fbRating, text: fbText.trim(), createdAt: new Date().toISOString() }, ...prev]); setFeedbackOpen(false); toast.success('Thanks for your feedback!'); }

  function pkgRateLabel(ex:any, h:number){ return `${h} hr${h>1?"s":""} • ${rupee(packagePrice(ex.rate, h))}`; }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <BrandHeader brand={brand} userName={user.name} onLogout={onLogout} onReset={()=>{ try{ Object.keys(localStorage).forEach(k=> k.startsWith('odx_') && localStorage.removeItem(k)); }catch{} window.location.reload(); }} />

      <main className="max-w-6xl mx-auto p-4 md:p-6">
        <div className="md:flex md:gap-4">
          <aside className="md:w-60 mb-4 md:mb-0">
            <Sidebar items={[{id:'browse',label:'Find Experts'},{id:'schedule',label:'Schedule a Session'},{id:'mysessions',label:'My Sessions'},{id:'profile',label:'My Profile'}]} active={activeTab} onChange={setActiveTab} />
          </aside>
          <div className="flex-1">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="hidden">
                <TabsTrigger value="browse">Find Experts</TabsTrigger>
                <TabsTrigger value="schedule">Schedule a Session</TabsTrigger>
                <TabsTrigger value="mysessions">My Sessions</TabsTrigger>
                <TabsTrigger value="profile">My Profile</TabsTrigger>
              </TabsList>

              {/* BROWSE */}
              <TabsContent value="browse" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Choose a domain</CardTitle>
                    <CardDescription>Pick a field and then select an expert</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-4">
                    <div className="md:col-span-3 grid gap-3">
                      <div className="flex flex-wrap gap-2">
                        {DOMAINS.map(d=> (
                          <Button key={d.id} variant={d.id===domainFilter?"default":"outline"} className="rounded-full" onClick={()=>setDomainFilter(d.id)}>{d.label}</Button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search expert name" value={search} onChange={e=>setSearch(e.target.value)} />
                      </div>
                    </div>
                    <div className="text-sm bg-muted/50 rounded-xl p-3">
                      <div className="font-medium mb-1">How it works</div>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Choose an expert</li>
                        <li>Select hours (1, 4, 10, 20)</li>
                        <li>Add screening questions (optional, up to 5)</li>
                        <li>Confirm purchase</li>
                        <li>Use <b>Schedule a Session</b> to book 30‑min slots (multi‑select)</li>
                      </ol>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2">
                  {visibleExperts.map(ex=> (
                    <motion.div key={ex.id} initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}>
                      <ExpertCard expert={ex} onBook={openBook} ratingValue={(aggRatingForExpert(ex.id)?.value)||ex.rating} ratingCount={(aggRatingForExpert(ex.id)?.count)||0} />
                    </motion.div>
                  ))}
                  {visibleExperts.length===0 && <Card><CardContent className="p-6 text-sm text-muted-foreground">No experts found.</CardContent></Card>}
                </div>
              </TabsContent>

              {/* SCHEDULE */}
              <TabsContent value="schedule" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Your packages</CardTitle>
                    <CardDescription>Book slots from purchased hours (expert must acknowledge screening first)</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {myPurchases.length===0 && <div className="text-sm text-muted-foreground">No packages yet. Go to <b>Find Experts</b> to purchase hours.</div>}
                    {myPurchases.map(p=>{
                      const expert = experts.find(e=> e.id===p.expertId)!;
                      const allSess = sessions.filter(s=> s.purchaseId===p.id);
                      const allCompleted = allSess.length===0 ? true : allSess.every(s=> !sessionIsUpcoming(s));
                      const canSchedule = p.hoursRemaining>0 && p.validated===true;
                      return (
                        <div key={p.id} className="flex items-center justify-between gap-3 border rounded-xl p-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={expert.name} />
                            <div className="font-medium">{expert.name} <span className="text-xs text-muted-foreground">• Package: {p.packageHours} hrs • Left: <b>{p.hoursRemaining}</b> hrs {p.validated? '' : '• awaiting expert acknowledgement'}</span></div>
                          </div>
                          {canSchedule ? (
                            <BrandButton onClick={()=>openSchedule(p)}>Book slots</BrandButton>
                          ) : p.hoursRemaining>0 && !p.validated ? (
                            <Button variant="outline" disabled>Awaiting expert acknowledgement</Button>
                          ) : hasFeedbackForPurchase(p.id) ? (
                            <Button variant="outline" disabled>Feedback sent</Button>
                          ) : allCompleted && p.hoursRemaining===0 ? (
                            <BrandButton onClick={()=> openFeedbackForPurchase(p)}>Leave feedback</BrandButton>
                          ) : (
                            <Button variant="outline" disabled>Await completion</Button>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* MY SESSIONS */}
              <TabsContent value="mysessions" className="mt-4 space-y-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Upcoming sessions</CardTitle>
                    <CardDescription>Join or cancel (≥24h prior). Consecutive slots are grouped as one entry.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {(() => {
                      const list = mySessions.filter(s=> sessionIsUpcoming(s) && s.status!=="cancelled");
                      if(list.length===0) return <div className="text-sm text-muted-foreground">No upcoming sessions.</div>;
                      const groups = groupConsecutiveSessionsSamePurchase(list);
                      return groups.map(g=>{
                        const ex = experts.find(e=> e.id===g.expertId)!;
                        const p = purchases.find(x=> x.id===g.purchaseId);
                        const when = `${g.date} • ${minutesToTimeStr(g.startMin)}-${minutesToTimeStr(g.endMin)}`;
                        const allCancelable = (g.groupIds||[]).every((id:string)=> { const s = sessions.find(x=> x.id===id); return s && (dateTimeMin(s) - Date.now() >= 24*60*60*1000); });
                        const firstLink = sessions.find(x=> x.id===g.groupIds[0])?.link;
                        return (
                          <div key={g.groupIds.join('-')} className="flex items-center justify-between gap-3 border rounded-xl p-3">
                            <div className="flex items-center gap-3">
                              <Avatar name={ex.name} />
                              <div>
                                <div className="font-medium">{ex.name}</div>
                                <div className="text-xs text-muted-foreground">{when} • Package: {p?.packageHours} hrs</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <a href={firstLink} target="_blank" rel="noreferrer"><BrandButton>Join meeting</BrandButton></a>
                              <Button variant="secondary" onClick={()=> startCompleteGroup(g)}>Mark complete</Button>
                              <Button variant="destructive" disabled={!allCancelable} onClick={()=> startCancelGroup(g)}>Cancel</Button>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Past sessions</CardTitle>
                    <CardDescription>Completed or cancelled sessions</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {(() => {
                      const list = mySessions.filter(s=> !sessionIsUpcoming(s) || s.status!=="upcoming");
                      if(list.length===0) return <div className="text-sm text-muted-foreground">No past sessions.</div>;
                      return list.sort((a,b)=> dateTimeMin(b)-dateTimeMin(a)).map(s=>{
                        const ex = experts.find(e=> e.id===s.expertId)!;
                        return (
                          <div key={s.id} className={`border rounded-xl p-3 ${s.status==='cancelled'?'bg-red-50':''}`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <Avatar name={ex.name} />
                                <div>
                                  <div className="font-medium">{ex.name}</div>
                                  <div className="text-xs text-muted-foreground">{s.date} • {minutesToTimeStr(s.startMin)}-{minutesToTimeStr(s.endMin)} • {s.status}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* PROFILE */}
              <TabsContent value="profile" className="mt-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>My Profile</CardTitle>
                    <CardDescription>Basic details and billing summary</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-2 text-sm">
                    <div><b>Name:</b> {user.name}</div>
                    <div><b>Email:</b> {user.email || '—'}</div>
                    <hr className="my-2"/>
                    {(() => {
                      const myP = purchases.filter(p=> p.userId===user.id);
                      const total = myP.reduce((s,p)=> s + (p.amount||0), 0);
                      const usedHrs = myP.reduce((s,p)=> s + ((p.packageHours||0) - (p.hoursRemaining||0)), 0);
                      return (
                        <div className="text-sm">Total purchased: <b>{rupee(total)}</b> • Hours used: <b>{usedHrs}</b> hrs • Hours remaining: <b>{myP.reduce((s,p)=> s + (p.hoursRemaining||0),0)}</b> hrs</div>
                      );
                    })()}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* DIALOGS: Purchase flow */}
      <Dialog open={pickPkgOpen} onOpenChange={setPickPkgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Choose package</DialogTitle>
            <DialogDescription>Pick number of hours for {selectedExpert?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {PACKAGE_HOURS.map(h=> (
              <Button key={h} variant={selectedHours===h? 'default':'outline'} onClick={()=> setSelectedHours(h)}>
                {h} hr{h>1?'s':''} • {selectedExpert ? rupee((selectedExpert.rate||0) * (pkgMult[h]||1) * h) : '—'}
              </Button>
            ))}
          </d