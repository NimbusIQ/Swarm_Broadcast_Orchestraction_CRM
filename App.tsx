
import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import { 
  ArtStyle, 
  ManifestResult, 
  manifestDimension, 
  generateSpeech,
  analyzeInsuranceClaim,
  nimbusOrchestrator,
  generateApexOps,
  ClaimLineItem,
  MaterialOrder,
  AgentRole
} from './geminiService';
import { Loader } from '@googlemaps/js-api-loader';

const GOOGLE_MAPS_API_KEY = "AIzaSyDzmSHds_56_oeLYEbXpfgGSzkX_502axI";
const loader = new Loader({
    apiKey: GOOGLE_MAPS_API_KEY,
    version: "beta",
    libraries: ["places", "marker", "geocoding", "geometry", "streetView"],
});

const LEADS_DATABASE = [
  { name: "Jane Homeowner", email: "jane@example.com", phone: "+14695551234", city: "McKinney", status: "Hail - Forensic Audit", size: 35, type: "Residential" },
  { name: "Oswald, Brock & Kendra", email: "BROSWALD@ASU.EDU", phone: "7026042800", city: "Prosper", status: "New Storm Event", size: 32, type: "Residential" },
  { name: "Cesaretti, Carley", email: "carley.cesaretti@gmail.com", phone: "7149163652", city: "McKinney", status: "Under Review", size: 45, type: "Residential" },
  { name: "Sun, Fucheng", email: "FUCHENGSUN@YAHOO.COM", phone: "2143352289", city: "McKinney", status: "Denied - Rebuttal", size: 28, type: "Commercial" }
];

const AGENT_REGISTRY: { id: AgentRole, label: string, icon: string, color: string }[] = [
  { id: 'PRIME', label: 'Prime MCP', icon: '🧠', color: '#4285F4' },
  { id: 'SKYE', label: 'Skye Intake', icon: '📞', color: '#FF69B4' },
  { id: 'CLAIMCORE', label: 'ClaimCore', icon: '🛡️', color: '#FFD700' },
  { id: 'APEX', label: 'Apex Ops', icon: '🏗️', color: '#34A853' },
  { id: 'LEDGER', label: 'Ledger Finance', icon: '💰', color: '#A855F7' },
  { id: 'SIGNAL', label: 'Signal Rep', icon: '📡', color: '#F97316' }
];

const App: React.FC = () => {
    const [view, setView] = useState<'broadcast' | 'founder'>('broadcast');
    const [activeAgent, setActiveAgent] = useState<AgentRole>('PRIME');
    const [sourceMode, setSourceMode] = useState<'camera' | 'satellite' | 'streetview' | 'screen'>('camera');
    const [address, setAddress] = useState<string>("McKinney, TX");
    const [agentCount, setAgentCount] = useState(6);
    const [activeAgents, setActiveAgents] = useState<{ id: string, status: string, progress: number }[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [manifestResult, setManifestResult] = useState<ManifestResult | null>(null);
    const [chatHistory, setChatHistory] = useState<{role: string, text: string, agent?: string}[]>([]);
    const [chatInput, setChatInput] = useState("");
    const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

    // AI Agents States
    const [engineStatus, setEngineStatus] = useState<'idle' | 'scanning' | 'generating'>('idle');
    const [claimItems, setClaimItems] = useState<ClaimLineItem[]>([]);
    const [apexOrders, setApexOrders] = useState<MaterialOrder[]>([]);
    const [activeLead, setActiveLead] = useState<any>(null);
    const [lastToolCall, setLastToolCall] = useState<string | null>(null);
    const [isCleaning, setIsCleaning] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const mapRef = useRef<HTMLDivElement>(null);
    const panoRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const checkKey = async () => {
            if ((window as any).aistudio) setHasApiKey(await (window as any).aistudio.hasSelectedApiKey());
            else setHasApiKey(true);
        };
        checkKey();
    }, []);

    useEffect(() => {
        if (!hasApiKey || view !== 'broadcast') return;
        if (sourceMode === 'camera' && videoRef.current) {
            navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                .then(s => { if (videoRef.current) videoRef.current.srcObject = s; });
        } else if (sourceMode === 'satellite' || sourceMode === 'streetview') {
            updateMaps();
        }
    }, [sourceMode, hasApiKey, view]);

    const updateMaps = async () => {
        const { Geocoder } = await (loader as any).importLibrary('geocoding');
        const geocoder = new Geocoder();
        const { results } = await geocoder.geocode({ address });
        if (results && results[0]) {
            const pos = results[0].geometry.location;
            if (sourceMode === 'satellite' && mapRef.current) {
                const { Map } = await (loader as any).importLibrary('maps');
                new Map(mapRef.current, { center: pos, zoom: 19, mapTypeId: 'satellite', disableDefaultUI: true });
            } else if (sourceMode === 'streetview' && panoRef.current) {
                const { StreetViewPanorama } = await (loader as any).importLibrary('streetView');
                new StreetViewPanorama(panoRef.current, { position: pos, pov: { heading: 34, pitch: 10 }, disableDefaultUI: true });
            }
        }
    };

    const simulateSwarm = async (duration = 1500) => {
        const agents = AGENT_REGISTRY.slice(0, agentCount).map(a => ({ id: a.id, status: 'Initializing...', progress: 0 }));
        setActiveAgents(agents);
        for (let i = 0; i <= 10; i++) {
            await new Promise(r => setTimeout(r, duration / 10));
            setActiveAgents(prev => prev.map(a => ({ ...a, progress: Math.min(100, a.progress + 15), status: i < 5 ? 'Syncing...' : 'Live' })));
        }
    };

    const runMatrixClean = async () => {
        setIsCleaning(true);
        setEngineStatus('scanning');
        await new Promise(r => setTimeout(r, 2000));
        setChatHistory([]);
        setClaimItems([]);
        setApexOrders([]);
        setIsCleaning(false);
        setEngineStatus('idle');
    };

    const triggerClaimCore = async (lead: any) => {
        setActiveLead(lead);
        setEngineStatus('scanning');
        setApexOrders([]);
        await simulateSwarm(1200);
        setEngineStatus('generating');
        const results = await analyzeInsuranceClaim(lead, setLastToolCall);
        setClaimItems(results);
        setEngineStatus('idle');
        setActiveAgents([]);
    };

    const triggerApexOps = async () => {
        if (!activeLead) return;
        setEngineStatus('scanning');
        await simulateSwarm(1000);
        setEngineStatus('generating');
        const orders = await generateApexOps(activeLead.size, "High Complexity");
        setApexOrders(orders);
        setEngineStatus('idle');
        setActiveAgents([]);
    };

    const sendDirective = async () => {
        if (!chatInput) return;
        const msg = chatInput;
        setChatHistory(p => [...p, { role: 'user', text: msg }]);
        setChatInput("");
        setIsLoading(true);
        await simulateSwarm();
        const res = await nimbusOrchestrator(msg, activeAgent, { lead: activeLead, leadMatrix: LEADS_DATABASE });
        if (res.text) {
            setChatHistory(p => [...p, { role: 'model', text: res.text!, agent: activeAgent }]);
            const audio = await generateSpeech(res.text!);
            if (audio) {
                const ctx = new AudioContext();
                const buf = await ctx.decodeAudioData(new Uint8Array(atob(audio).split("").map(c => c.charCodeAt(0))).buffer);
                const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
            }
        }
        setIsLoading(false);
        setActiveAgents([]);
    };

    const handleManifest = async () => {
        setIsLoading(true);
        const canvas = await html2canvas(document.body);
        const res = await manifestDimension(canvas.toDataURL('image/png'), chatInput);
        setManifestResult(res);
        setIsLoading(false);
    };

    if (hasApiKey === false) return (
        <div className="h-screen bg-black flex flex-col items-center justify-center text-center">
            <h1 className="text-4xl font-black text-white mb-8">NIMBUS IQ LOCKED</h1>
            <p className="text-slate-500 mb-8 max-w-md font-mono text-xs">Awaiting Master Access Protocol for 2026 North Texas Deployment.</p>
            <button onClick={() => (window as any).aistudio.openSelectKey().then(() => setHasApiKey(true))} className="px-12 py-5 nimbus-gradient rounded-3xl font-black uppercase shadow-2xl tracking-[0.2em] active:scale-95 transition-all">Initialize Matrix</button>
        </div>
    );

    return (
        <div className={`flex flex-col h-screen bg-[#06080c] text-white vertex-grid relative overflow-hidden transition-all duration-700 ${isCleaning ? 'strobe-active' : ''}`}>
            {/* 2026 WAR ROOM HEADER */}
            <header className="h-20 flex justify-between items-center px-10 glass-surface border-b border-white/5 z-50">
                <div className="flex items-center gap-8">
                    <div className="w-12 h-12 nimbus-gradient rounded-2xl flex items-center justify-center font-black shadow-[0_0_30px_rgba(66,133,244,0.3)] cursor-pointer hover:scale-110 transition-all">N</div>
                    <nav className="flex gap-10">
                        {['broadcast', 'founder'].map(v => (
                            <button key={v} onClick={() => setView(v as any)} className={`text-[10px] font-black uppercase tracking-[0.4em] transition-all relative ${view === v ? 'text-[#4285F4]' : 'text-slate-500 hover:text-slate-300'}`}>
                                {v}
                                {view === v && <span className="absolute -bottom-2 left-0 w-full h-0.5 bg-[#4285F4] animate-pulse"></span>}
                            </button>
                        ))}
                    </nav>
                </div>
                <div className="flex items-center gap-8">
                    <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 px-5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Swarm Nodes:</span>
                        <input type="number" min="1" max="6" value={agentCount} onChange={e => setAgentCount(parseInt(e.target.value))} className="bg-transparent w-8 text-sm font-black text-[#4285F4] outline-none text-center" />
                    </div>
                    <button onClick={runMatrixClean} className="px-6 py-2.5 border border-[#4285F4]/30 rounded-full text-[9px] font-black uppercase tracking-widest text-[#4285F4] hover:bg-[#4285F4]/10 transition-all active:scale-95">Matrix Clean V2</button>
                </div>
            </header>

            {view === 'broadcast' ? (
                <div className="flex flex-grow overflow-hidden z-10">
                    {/* CRM INTELLIGENCE (LEFT) */}
                    <aside className="w-80 glass-surface border-r border-white/5 p-8 space-y-8 overflow-y-auto custom-scrollbar">
                        <section>
                            <h3 className="text-[11px] font-black text-[#4285F4] uppercase tracking-widest mb-6 flex items-center gap-3">
                                <span className="w-2 h-2 rounded-full bg-[#4285F4] animate-pulse"></span>
                                Strategic Leads
                            </h3>
                            <div className="space-y-4">
                                {LEADS_DATABASE.map((lead, i) => (
                                    <div key={i} onClick={() => triggerClaimCore(lead)} className={`p-5 rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] ${activeLead?.name === lead.name ? 'bg-[#4285F4]/20 border-[#4285F4]' : 'bg-white/5 border-white/5'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-[10px] font-black">{lead.name}</span>
                                            <span className="text-[8px] font-mono text-[#4285F4] uppercase">{lead.type}</span>
                                        </div>
                                        <div className="text-[9px] text-slate-500 font-mono uppercase tracking-tighter">{lead.city} • {lead.size} SQ</div>
                                        <div className="mt-3 flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                            <span className="text-[8px] font-black uppercase text-slate-400">{lead.status}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                        <section>
                            <h3 className="text-[11px] font-black text-slate-400 uppercase mb-6 tracking-widest">Agent Registry</h3>
                            <div className="space-y-3">
                                {AGENT_REGISTRY.map(a => (
                                    <button key={a.id} onClick={() => setActiveAgent(a.id)} className={`w-full flex items-center gap-4 p-4 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all ${activeAgent === a.id ? 'bg-[#4285F4] border-white shadow-[0_0_20px_rgba(66,133,244,0.3)]' : 'bg-transparent border-white/5 text-slate-500 hover:border-white/10'}`}>
                                        <span className="text-lg" style={{ filter: activeAgent === a.id ? 'none' : 'grayscale(1)' }}>{a.icon}</span> 
                                        {a.label}
                                    </button>
                                ))}
                            </div>
                        </section>
                        <div className="p-6 bg-[#4285F4]/5 border border-[#4285F4]/20 rounded-3xl mt-10">
                            <h4 className="text-[10px] font-black text-[#4285F4] uppercase mb-3">Lead Capture (QR)</h4>
                            <div className="w-full aspect-square bg-white p-3 rounded-2xl flex items-center justify-center">
                                {/* Simplified SVG QR for UI mock */}
                                <svg viewBox="0 0 100 100" className="w-full h-full text-black">
                                    <path d="M0 0h30v10H10v20H0V0zm70 0h30v30h-10V10H70V0zM0 70h10v20h20v10H0V70zm100 0H90v20H70v10h30V70zM30 30h40v40H30V30zm10 10v20h20V40H40z" fill="currentColor"/>
                                </svg>
                            </div>
                            <p className="text-[8px] font-mono text-slate-500 mt-4 text-center uppercase tracking-widest">Scan to summon SKYE</p>
                        </div>
                    </aside>

                    {/* WAR ROOM BROADCAST (MIDDLE) */}
                    <main className="flex-grow flex flex-col p-8 relative">
                        <div className="w-full h-full bg-[#030406] rounded-[3rem] border border-white/5 relative overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] nimbus-glow">
                            <div className="absolute inset-0 opacity-40">
                                {sourceMode === 'camera' && <video ref={videoRef} autoPlay className="w-full h-full object-cover grayscale brightness-75" />}
                                {sourceMode === 'satellite' && <div ref={mapRef} className="w-full h-full grayscale hover:grayscale-0 transition-all duration-1000" />}
                                {sourceMode === 'streetview' && <div ref={panoRef} className="w-full h-full grayscale hover:grayscale-0 transition-all duration-1000" />}
                            </div>

                            {/* AGENT SWARM OVERLAY */}
                            {activeAgents.length > 0 && (
                                <div className="absolute inset-0 grid grid-cols-3 gap-6 p-12 z-50 pointer-events-none">
                                    {activeAgents.map(a => (
                                        <div key={a.id} className="glass-surface p-6 rounded-[2rem] h-fit border border-[#4285F4]/20 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                            <div className="flex justify-between items-center mb-4">
                                                <div className="text-[10px] font-black text-[#4285F4] uppercase tracking-widest">{a.id} Active</div>
                                                <div className="text-[9px] font-mono text-slate-500">{Math.round(a.progress)}%</div>
                                            </div>
                                            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                                                <div className="h-full nimbus-gradient transition-all duration-300" style={{ width: `${a.progress}%` }}></div>
                                            </div>
                                            <div className="text-[9px] font-mono mt-3 text-slate-400 uppercase tracking-tighter">{a.status}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* STRATEGY ENGINE (RIGHT OVERLAY) */}
                            <div className={`absolute top-10 right-10 w-[28rem] h-[85%] glass-surface rounded-[3rem] border transition-all duration-500 p-10 flex flex-col z-[80] shadow-2xl ${engineStatus === 'scanning' ? 'border-amber-500/50 scanning-active' : engineStatus === 'generating' ? 'border-[#00D9FF]/50 strobe-active' : 'border-white/5'}`}>
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h4 className="text-sm font-black uppercase tracking-[0.3em] text-[#00D9FF]">Orchestrator V4</h4>
                                        <p className="text-[8px] font-mono text-slate-500 uppercase mt-1">2026 North Texas Deployment</p>
                                    </div>
                                    <div className="flex gap-3">
                                        <button onClick={() => triggerClaimCore(activeLead)} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 transition-all shadow-lg active:scale-90" title="Forensic Claim Audit">🛡️</button>
                                        <button onClick={triggerApexOps} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 transition-all shadow-lg active:scale-90" title="Apex Logistics">🏗️</button>
                                    </div>
                                </div>

                                <div className="flex-grow overflow-y-auto custom-scrollbar space-y-6 pr-2">
                                    {claimItems.length > 0 && (
                                        <div className="p-5 bg-amber-500/10 border border-amber-500/20 rounded-3xl animate-pulse">
                                            <h5 className="text-[10px] font-black text-amber-500 uppercase mb-2">Legislative Alert: SB 458 compliance active</h5>
                                            <p className="text-[9px] font-mono text-amber-500/70 leading-relaxed uppercase">Independent appraisal protocols required for McKinney jurisdiction.</p>
                                        </div>
                                    )}
                                    {claimItems.map((item, i) => (
                                        <div key={i} className="p-6 bg-white/5 rounded-[1.5rem] border border-white/5 hover:border-[#00D9FF]/30 transition-all">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="text-[11px] font-black text-[#00D9FF] uppercase">{item.code}</span>
                                                <span className="text-[9px] font-black text-green-500">{item.marketRate || '$425.00/SQ'}</span>
                                            </div>
                                            <p className="text-[10px] font-mono text-slate-300 leading-relaxed mb-3">{item.description}</p>
                                            <div className="text-[9px] font-mono text-slate-500 uppercase tracking-tighter opacity-70">{item.justification}</div>
                                        </div>
                                    ))}
                                    {apexOrders.map((order, i) => (
                                        <div key={i} className="p-6 bg-white/5 rounded-[1.5rem] border border-white/5">
                                            <div className="flex justify-between items-center text-[11px] font-black uppercase mb-1">
                                                <span>{order.item}</span>
                                                <span className="text-green-500">{order.quantity} {order.unit}</span>
                                            </div>
                                            <div className="text-[9px] font-mono text-slate-500 uppercase">Waste Factor: {order.wasteFactor} (Complex)</div>
                                        </div>
                                    ))}
                                </div>

                                {activeLead && (
                                    <button onClick={handleManifest} className="mt-10 w-full py-5 nimbus-gradient rounded-[1.5rem] text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(66,133,244,0.3)] hover:scale-[1.02] active:scale-95 transition-all">Manifest Mission Brief</button>
                                )}
                            </div>

                            {/* THE FOLD TEXT */}
                            <div className="absolute bottom-12 left-12 p-8 glass-surface rounded-[2.5rem] border border-white/10 max-w-sm backdrop-blur-3xl shadow-2xl">
                                <h1 className="text-2xl font-black uppercase tracking-tighter mb-3 italic">AI-First Lab.</h1>
                                <p className="text-[11px] font-mono text-slate-400 uppercase tracking-widest leading-relaxed">Built for the real world. Preventive intelligence before the storm.</p>
                            </div>
                        </div>

                        <div className="mt-10 flex gap-5 max-w-4xl mx-auto w-full z-50">
                            <div className="flex-grow relative">
                                <input type="text" value={address} onChange={e => setAddress(e.target.value)} onKeyDown={e => e.key === 'Enter' && updateMaps()} placeholder="Strategic Sector Coordinates..." className="w-full glass-surface px-10 py-6 rounded-[2rem] border border-white/5 text-sm font-mono outline-none focus:border-[#4285F4] transition-all" />
                                <span className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono uppercase">GPS: ACTIVE</span>
                            </div>
                            <button onClick={handleManifest} className="px-14 py-6 nimbus-gradient rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all">Broadcast</button>
                        </div>
                    </main>

                    {/* NEURAL INTUITION BRAIN (RIGHT) */}
                    <aside className="w-[30rem] glass-surface border-l border-white/5 p-10 flex flex-col z-50">
                        <div className="flex justify-between items-center mb-12">
                            <h4 className="text-[11px] font-black text-[#4285F4] uppercase tracking-[0.5em] flex items-center gap-4">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#4285F4] animate-pulse"></span>
                                Intuition Brain
                            </h4>
                            <div className="px-3 py-1 bg-[#4285F4]/10 text-[#4285F4] text-[8px] font-black uppercase rounded-full border border-[#4285F4]/20 tracking-widest">
                                {activeAgent} MODE
                            </div>
                        </div>
                        
                        <div className="flex-grow overflow-y-auto custom-scrollbar space-y-8 mb-10 pr-2">
                            {chatHistory.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center opacity-10">
                                    <div className="text-[8rem] font-black italic tracking-tighter">N</div>
                                    <p className="text-[10px] font-mono uppercase tracking-[0.5em] text-center mt-6">Awaiting Strategic Directive</p>
                                </div>
                            )}
                            {chatHistory.map((c, i) => (
                                <div key={i} className={`flex flex-col ${c.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                    <span className="text-[9px] font-black uppercase text-slate-500 mb-2 tracking-widest">{c.role === 'user' ? 'Founder' : `${c.agent} Swarm`}</span>
                                    <div className={`p-6 rounded-[2rem] text-[11px] font-mono leading-relaxed border shadow-xl ${c.role === 'user' ? 'bg-white/5 border-white/5 text-slate-300' : 'bg-[#4285F4]/5 border-[#4285F4]/20 text-white'}`}>
                                        {c.text}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="relative group">
                            <textarea value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendDirective())} placeholder={`Directive for ${activeAgent} swarm...`} className="w-full glass-surface rounded-[2.5rem] p-8 text-[11px] font-mono outline-none border border-white/5 focus:border-[#4285F4] transition-all resize-none shadow-2xl" rows={3} />
                            <button onClick={sendDirective} className="absolute bottom-6 right-6 w-12 h-12 nimbus-gradient rounded-2xl flex items-center justify-center shadow-xl hover:scale-110 active:scale-90 transition-all">
                                <span className="text-xl">➤</span>
                            </button>
                        </div>
                    </aside>
                </div>
            ) : (
                <main className="flex-grow flex flex-col p-24 max-w-[90rem] mx-auto overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-2 gap-32 items-center">
                        <section className="animate-in fade-in slide-in-from-left-8 duration-1000">
                            <h2 className="text-[8rem] font-black italic tracking-tighter mb-12 uppercase leading-[0.85] text-white">The R&D Lab.</h2>
                            <p className="text-2xl font-mono text-[#4285F4] leading-relaxed mb-12 uppercase tracking-tight">Strategic Incident Report • Nov 05, 2025</p>
                            
                            <div className="space-y-12 text-slate-400 font-mono text-xs uppercase tracking-[0.25em] leading-[2.5]">
                                <p>Founder: <span className="text-white">Dustin Moore</span>. Systems Thinker. AI Architect. McKinney, TX.</p>
                                <p>Nimbus IQ is the cognitive exoskeleton for physical infrastructure. We transitioned from roofing to preventative intelligence—building systems that carry a big stick. Our code handles the chaos so you can handle the expansion.</p>
                                <p>ETHOS: Space. Clarity. Zero-redundancy. We active and delete duplicates, triples, and quads to create cognitive space on the CPU and the hard drive. If it doesn't scale, it doesn't stay.</p>
                                
                                <div className="grid grid-cols-2 gap-8 mt-16">
                                    <div className="p-8 border border-white/5 rounded-[2.5rem] bg-white/5 shadow-inner">
                                        <h4 className="text-[#4285F4] mb-6 font-black text-sm">2026 Legal Sync</h4>
                                        <ul className="space-y-4 text-[10px]">
                                            <li>• HB 3344: Licensing Provenance SECURED</li>
                                            <li>• SB 458: Independent Appraisal ACTIVE</li>
                                            <li>• Market Index: $400-$550/SQ LOCKED</li>
                                        </ul>
                                    </div>
                                    <div className="p-8 border border-white/5 rounded-[2.5rem] bg-white/5 shadow-inner">
                                        <h4 className="text-[#4285F4] mb-6 font-black text-sm">Matrix Capacity</h4>
                                        <ul className="space-y-4 text-[10px]">
                                            <li>• Prime Router: v4.2 Deployment</li>
                                            <li>• Node Swarm: 6 Concurrent CEOs</li>
                                            <li>• Latency: &lt;150ms Neural Sync</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-20 flex gap-12">
                                <button className="px-14 py-6 nimbus-gradient rounded-full font-black text-xs uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all">Founder Briefing</button>
                                <button onClick={runMatrixClean} className="px-12 py-6 border border-white/10 rounded-full font-black text-xs uppercase tracking-widest hover:bg-[#4285F4]/10 transition-all">Full Matrix Reset</button>
                            </div>
                        </section>
                        
                        <div className="glass-surface p-16 rounded-[5rem] border border-white/5 flex flex-col justify-center items-center shadow-inner relative overflow-hidden group aspect-square animate-in fade-in slide-in-from-right-8 duration-1000">
                           <div className="absolute inset-0 nimbus-gradient opacity-0 group-hover:opacity-10 transition-all duration-1000"></div>
                           <div className="text-[25rem] font-black opacity-5 group-hover:opacity-10 transition-all italic select-none">N</div>
                           <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <h3 className="text-5xl font-black uppercase tracking-tighter italic text-white drop-shadow-2xl">NIMBUS IQ AI</h3>
                                <p className="text-[12px] font-mono text-slate-500 mt-6 uppercase tracking-[1em] opacity-80">Research & Development • Lab</p>
                           </div>
                           <div className="absolute bottom-12 text-[10px] font-mono text-slate-600 uppercase tracking-widest opacity-40">Property of Dustin Moore • +12145063048</div>
                        </div>
                    </div>
                </main>
            )}

            {/* HIGH-RES STATUS TICKER */}
            <footer className="h-12 glass-surface border-t border-white/10 flex items-center px-12 overflow-hidden relative z-[100]">
                <div className="animate-ticker whitespace-nowrap text-[10px] font-mono uppercase text-[#4285F4] tracking-[0.3em] font-black">
                    NIMBUS WAR ROOM ACTIVE • NEURAL SYNC: 100% • 2026 LEGISLATIVE COMPLIANCE SECURED • HB 3344 PROVENANCE VERIFIED • SB 458 INDEPENDENT APPRAISAL ROUTER ONLINE • NORTH TEXAS MARKET SHINGLE: $400-$550 SQ INDEX LOCKED • DUMP FEE: $300-$600/LOAD • AGENT SWARM: 6 CEO NODES ACTIVE • CPU STATUS: CLEAN • MEMORY: OPTIMIZED • FOLD STATUS: ACTIVE
                </div>
            </footer>
        </div>
    );
};

export default App;
