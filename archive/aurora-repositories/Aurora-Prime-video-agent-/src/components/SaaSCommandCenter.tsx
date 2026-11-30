import React, { useState } from 'react';
import { 
  Building, Check, CheckCircle2, ChevronRight, Copy, CreditCard, Cpu, 
  DollarSign, Key, Layers, Award, Sparkles, TrendingUp, Users, Wallet, X, AlertTriangle, ShieldCheck, Mail, Database, Activity, RefreshCw 
} from 'lucide-react';
import { Project } from '../types';

interface SaaSCommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: 'Free Plan' | 'Pro Director' | 'Studio Enterprise';
  currentCredits: number;
  maxCredits: number;
  billingCycle: 'monthly' | 'annual';
  onUpgradePlan: (plan: 'Free Plan' | 'Pro Director' | 'Studio Enterprise', billingCycle: 'monthly' | 'annual', additionalCredits: number) => void;
  onRefillCredits: (amount: number) => void;
  projectHistoryLength: number;
}

export default function SaaSCommandCenter({
  isOpen,
  onClose,
  currentPlan,
  currentCredits,
  maxCredits,
  billingCycle,
  onUpgradePlan,
  onRefillCredits,
  projectHistoryLength
}: SaaSCommandCenterProps) {
  const [activeTab, setActiveTab] = useState<'billing' | 'usage' | 'team' | 'integrations'>('billing');
  const [localBillingCycle, setLocalBillingCycle] = useState<'monthly' | 'annual'>(billingCycle);
  const [checkoutPlan, setCheckoutPlan] = useState<'Pro Director' | 'Studio Enterprise' | null>(null);
  
  // Checkout Form states
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVC, setCardCVC] = useState('');
  const [cardName, setCardName] = useState('');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  // Invite states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Cinematographer' | 'Director' | 'Producer' | 'Editor'>('Cinematographer');
  const [teamMembers, setTeamMembers] = useState([
    { email: 'josephcrown920@gmail.com', role: 'Executive Producer', status: 'Owner' },
    { email: 'co.director.ai@google.com', role: 'AI Director Co-pilot', status: 'Continuous Active' },
    { email: 'sarah.vfx@cinemalabs.io', role: 'Lead Compositor', status: 'Active Seat' }
  ]);

  // Integration Settings states
  const [customKey, setCustomKey] = useState(localStorage.getItem('saas_custom_gemini_key') || '');
  const [webhookEndpoint, setWebhookEndpoint] = useState(localStorage.getItem('saas_webhook_endpoint') || 'https://api.sequencesaas.io/v1/webhooks/render');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  if (!isOpen) return null;

  // Handle billing toggle cycle
  const pricingOptions = {
    'Free Plan': { monthly: 0, annual: 0, credits: 100 },
    'Pro Director': { monthly: 49, annual: 39, credits: 1000 },
    'Studio Enterprise': { monthly: 199, annual: 159, credits: 5000 }
  };

  const handleStartCheckout = (planName: 'Pro Director' | 'Studio Enterprise') => {
    setCheckoutPlan(planName);
    setCheckoutSuccess(false);
  };

  const handleProcessSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setIsProcessingCheckout(true);
    
    // Simulate premium Stripe processing delays
    setTimeout(() => {
      setIsProcessingCheckout(false);
      setCheckoutSuccess(true);
      setTimeout(() => {
        onUpgradePlan(checkoutPlan, localBillingCycle, pricingOptions[checkoutPlan].credits);
        setCheckoutPlan(null);
        setCheckoutSuccess(false);
      }, 1500);
    }, 1800);
  };

  const handleRefillQuickCredits = (amount: number) => {
    onRefillCredits(amount);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setTeamMembers([
      ...teamMembers,
      { email: inviteEmail.trim(), role: inviteRole, status: 'Pending Invite' }
    ]);
    setInviteEmail('');
  };

  const handleSaveIntegrations = () => {
    setIsSavingSettings(true);
    localStorage.setItem('saas_custom_gemini_key', customKey);
    localStorage.setItem('saas_webhook_endpoint', webhookEndpoint);
    setTimeout(() => {
      setIsSavingSettings(false);
    }, 800);
  };

  const currentPercent = Math.min(100, Math.round((currentCredits / maxCredits) * 100));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" id="saas-modal-backdrop">
      {/* Glossy Backdrop Filter */}
      <div className="absolute inset-0 bg-bg-base/90 backdrop-blur-md" onClick={onClose} />

      {/* Main SaaS Modal Box */}
      <div className="relative w-full max-w-4xl bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden max-h-[90vh] md:max-h-[80vh]" id="saas-modal-container">
        
        {/* Left Interactive Credit Gauge Meter Panel */}
        <div className="w-full md:w-1/3 bg-[var(--surface-color)] border-b md:border-b-0 md:border-r border-[var(--border-color)] p-6 flex flex-col justify-between">
          <div>
            {/* Header Identity */}
            <div className="flex items-center gap-2 mb-6">
              <div className="bg-gradient-to-tr from-brand-primary to-brand-accent p-2 rounded-lg text-[var(--text-color)]">
                <Layers className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-[9px] font-mono text-brand-accent uppercase tracking-widest leading-none font-bold">MANAGEMENT ENGINE</span>
                <h3 className="text-sm font-display font-semibold text-ui-text tracking-wide">SEQUENCE SAAS</h3>
              </div>
            </div>

            {/* Current Active Plan Card */}
            <div className="bg-gradient-to-b from-white/5 to-white/[1%] rounded-xl p-4 border border-ui-border mb-5 select-none hover:border-ui-border transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono text-ui-text/80 uppercase tracking-wider">Current Tier</span>
                <span className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                  currentPlan === 'Studio Enterprise'
                    ? 'bg-purple-950/50 text-purple-400 border border-purple-500/20'
                    : currentPlan === 'Pro Director'
                    ? 'bg-brand-accent/15 text-brand-accent border border-brand-accent/20'
                    : 'bg-bg-surface text-ui-text/90'
                }`}>
                  {currentPlan}
                </span>
              </div>
              <h4 className="text-ui-text font-display font-bold text-lg mb-1">
                {currentPlan === 'Studio Enterprise' ? 'Unlimited Studios' : currentPlan === 'Pro Director' ? 'Pro Filmmaker' : 'Sandbox Demo'}
              </h4>
              <p className="text-[10px] text-ui-text/80 font-sans leading-relaxed">
                {currentPlan === 'Studio Enterprise' ? 'Fully equipped for multi-user continuous Veo rendering' : currentPlan === 'Pro Director' ? 'Ideal for creative directors with advanced camera rigs' : 'Temporary quota limits applied.'}
              </p>
            </div>

            {/* Dynamic Credit Util Card */}
            <div className="bg-[var(--surface-color)] rounded-xl p-4 border border-ui-border">
              <div className="flex items-center justify-between font-mono text-[10px] text-ui-text/60 mb-2 select-none">
                <span>AVAILABLE TOKENS</span>
                <span className="text-ui-text font-bold">{currentCredits} / {maxCredits} Crd</span>
              </div>
              
              {/* Custom High contrast bar */}
              <div className="w-full h-2 bg-bg-surface opacity-80 rounded-full overflow-hidden mb-3">
                <div 
                  className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                    currentPercent < 20 
                      ? 'from-red-500 to-orange-500' 
                      : currentPercent < 50 
                      ? 'from-yellow-500 to-brand-accent' 
                      : 'from-brand-primary to-brand-accent'
                  }`}
                  style={{ width: `${currentPercent}%` }}
                />
              </div>

              <p className="text-[10px] font-sans text-gray-400 leading-normal mb-3">
                Tokens fuel cinema script analysis and high fidelity camera movement preloading.
              </p>

              {/* Instant billing utility refills */}
              <div className="grid grid-cols-2 gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => handleRefillQuickCredits(250)}
                  className="bg-white/5 hover:bg-bg-surface opacity-80 hover:opacity-100 text-ui-text font-mono text-[10px] py-1.5 px-2 rounded-lg transition-all text-center font-bold border border-white/5"
                >
                  +250 Credits ($10)
                </button>
                <button
                  type="button"
                  onClick={() => handleRefillQuickCredits(1000)}
                  className="bg-brand-accent/10 hover:bg-brand-accent/20 text-brand-accent font-mono text-[10px] py-1.5 px-2 rounded-lg transition-all text-center font-bold border border-brand-accent/20"
                >
                  +1k Credits ($35)
                </button>
              </div>
            </div>

          </div>

          <div className="mt-6 pt-4 border-t border-white/5 select-none">
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[9px] uppercase tracking-wider font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>TLS SECURED GATEWAY</span>
            </div>
            <p className="text-[9px] text-ui-text/60 font-sans mt-0.5 leading-tight">
              Charges processed via verified stripe endpoints. Sandbox credentials simulated automatically. Use absolute mock values.
            </p>
          </div>
        </div>

        {/* Right Main SaaS Interaction Pane */}
        <div className="flex-1 flex flex-col min-w-0 max-h-[60vh] md:max-h-full">
          
          {/* Top Bar Navigation Tabs */}
          <div className="bg-[var(--surface-color)] px-6 py-3 border-b border-white/5 flex items-center justify-between select-none">
            <div className="flex items-center gap-1 scrollbar-none overflow-x-auto">
              <button
                onClick={() => { setActiveTab('billing'); setCheckoutPlan(null); }}
                className={`flex items-center gap-1.5 py-1 px-3 text-xs font-mono font-bold rounded-lg transition-all ${
                  activeTab === 'billing' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-ui-text'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Plans & Billing</span>
              </button>
              <button
                onClick={() => { setActiveTab('usage'); setCheckoutPlan(null); }}
                className={`flex items-center gap-1.5 py-1 px-3 text-xs font-mono font-bold rounded-lg transition-all ${
                  activeTab === 'usage' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Usage Metrics</span>
              </button>
              <button
                onClick={() => { setActiveTab('team'); setCheckoutPlan(null); }}
                className={`flex items-center gap-1.5 py-1 px-3 text-xs font-mono font-bold rounded-lg transition-all ${
                  activeTab === 'team' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Workspace Seats</span>
              </button>
              <button
                onClick={() => { setActiveTab('integrations'); setCheckoutPlan(null); }}
                className={`flex items-center gap-1.5 py-1 px-3 text-xs font-mono font-bold rounded-lg transition-all ${
                  activeTab === 'integrations' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>API Settings</span>
              </button>
            </div>
            
            <button 
              onClick={onClose}
              className="p-1 px-2 rounded-lg bg-white/5 hover:opacity-100 text-gray-400 hover:text-white transition-all size-8 flex items-center justify-center border border-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Panels */}
          <div className="flex-1 p-6 overflow-y-auto">
            
            {/* TAB 1: PLANS & SUBSCRIPTIONS AND STRIPE MOCK CHECKOUT */}
            {activeTab === 'billing' && !checkoutPlan && (
              <div className="flex flex-col gap-5">
                {/* Billing toggle switch */}
                <div className="flex items-center justify-between bg-[var(--surface-color)] border border-white/5 rounded-xl p-3 select-none">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-brand-accent" />
                    <span className="text-xs font-semibold text-white">Save 20% by subscribing to annual billing schedules!</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-lg border border-ui-border">
                    <button
                      onClick={() => setLocalBillingCycle('monthly')}
                      className={`text-[10px] font-mono px-2.5 py-1 rounded transition-all font-bold ${
                        localBillingCycle === 'monthly' ? 'bg-brand-accent text-white shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      onClick={() => setLocalBillingCycle('annual')}
                      className={`text-[10px] font-mono px-2.5 py-1 rounded transition-all font-bold ${
                        localBillingCycle === 'annual' ? 'bg-brand-accent text-white shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Annual Discount
                    </button>
                  </div>
                </div>

                {/* Grid Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Option 2: Pro Director Plan */}
                  <div className={`p-5 rounded-xl border flex flex-col justify-between transition-all ${
                    currentPlan === 'Pro Director'
                      ? 'bg-brand-accent/[4%] border-brand-accent shadow-[0_0_15px_rgba(249,115,22,0.15)]'
                      : 'bg-[var(--surface-color)] border-white/5 hover:border-white/10 hover:bg-bg-surface'
                  }`}>
                    <div>
                      <div className="flex justify-between items-start mb-2 select-none">
                        <span className="text-xs font-mono font-bold tracking-widest text-brand-primary bg-brand-accent/10 px-2 py-0.5 rounded uppercase">MOST POPULAR</span>
                        {currentPlan === 'Pro Director' && (
                          <span className="bg-brand-accent text-white text-[9px] font-mono px-1.5 py-0.5 rounded leading-none font-bold">ACTIVE</span>
                        )}
                      </div>
                      <h4 className="text-white font-display font-bold text-base">Pro Director</h4>
                      <p className="text-[11px] text-gray-400 font-sans mt-1">
                        High tier computing resources for independent filmmakers & agency designers.
                      </p>
                      
                      {/* Price tag */}
                      <div className="my-4 flex items-baseline gap-1 select-none">
                        <span className="text-2xl font-display font-extrabold text-white">
                          ${localBillingCycle === 'annual' ? '39' : '49'}
                        </span>
                        <span className="text-xs text-ui-text/60 font-mono">/ mo USD</span>
                      </div>

                      {/* Line lists */}
                      <ul className="text-[11px] text-ui-text/80 space-y-2 select-none pb-4 border-b border-white/5 mb-4 font-sans">
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-accent shrink-0" /> <span><strong>1,000 monthly</strong> generation credits</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-accent shrink-0" /> <span>Pre-render with Veo 3.1 high fidelity styles</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-accent shrink-0" /> <span>Advanced lighting, reverb foleys & cants</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-accent shrink-0" /> <span>Custom camera roll Dutch settings</span></li>
                      </ul>
                    </div>

                    {currentPlan === 'Pro Director' ? (
                      <div className="w-full text-center text-xs font-mono text-emerald-400 font-bold bg-emerald-950/20 p-2 border border-emerald-500/20 rounded-lg select-none">
                        ✓ Current subscription setup
                      </div>
                    ) : (
                      <button
                        onClick={() => handleStartCheckout('Pro Director')}
                        className="w-full text-center text-xs font-mono font-semibold py-2 bg-brand-accent hover:bg-brand-accent/90 text-white hover:text-white rounded-lg transition-transform active:scale-[0.98] border border-white/10"
                      >
                        Upgrade to Pro Director
                      </button>
                    )}
                  </div>

                  {/* Option 3: Studio Enterprise Plan */}
                  <div className={`p-5 rounded-xl border flex flex-col justify-between transition-all ${
                    currentPlan === 'Studio Enterprise'
                      ? 'bg-purple-950/[4%] border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                      : 'bg-bg-surface border-white/5 hover:border-white/10 hover:bg-black/30'
                  }`}>
                    <div>
                      <div className="flex justify-between items-start mb-2 select-none">
                        <span className="text-xs font-mono font-bold tracking-widest text-[#a855f7] bg-purple-950/20 px-2 py-0.5 rounded uppercase">ENTERPRISE TEAM</span>
                        {currentPlan === 'Studio Enterprise' && (
                          <span className="bg-purple-600 text-white text-[9px] font-mono px-1.5 py-0.5 rounded leading-none font-bold">ACTIVE</span>
                        )}
                      </div>
                      <h4 className="text-white font-display font-bold text-base">Studio Enterprise</h4>
                      <p className="text-[11px] text-gray-400 font-sans mt-1">
                        Full spectrum render capacity for agencies, studios, and distributed VFX teams.
                      </p>
                      
                      {/* Price tag */}
                      <div className="my-4 flex items-baseline gap-1 select-none">
                        <span className="text-2xl font-display font-extrabold text-white">
                          ${localBillingCycle === 'annual' ? '159' : '199'}
                        </span>
                        <span className="text-xs text-ui-text/50 font-mono">/ mo USD</span>
                      </div>

                      {/* Line lists */}
                      <ul className="text-[11px] text-gray-300 space-y-2 select-none pb-4 border-b border-white/5 mb-4 font-sans">
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400 shrink-0" /> <span><strong>5,000 monthly</strong> generation credits</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400 shrink-0" /> <span>Instant dedicated API render pipelines</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400 shrink-0" /> <span>Up to 15 concurrent editor seat workspaces</span></li>
                        <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-purple-400 shrink-0" /> <span>Resolve/Premiere XML timelines integration</span></li>
                      </ul>
                    </div>

                    {currentPlan === 'Studio Enterprise' ? (
                      <div className="w-full text-center text-xs font-mono text-emerald-400 font-bold bg-emerald-950/20 p-2 border border-emerald-500/20 rounded-lg select-none">
                        ✓ Current subscription setup
                      </div>
                    ) : (
                      <button
                        onClick={() => handleStartCheckout('Studio Enterprise')}
                        className="w-full text-center text-xs font-mono font-semibold py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white hover:text-white rounded-lg transition-transform active:scale-[0.98] border border-white/10 shadow-lg shadow-purple-600/10"
                      >
                        Elevate to Studio Enterprise
                      </button>
                    )}
                  </div>
                </div>

                {/* Free downgrade segment */}
                <div className="bg-white/[2%] border border-white/5 rounded-xl p-3 flex justify-between items-center select-none">
                  <div>
                    <span className="font-mono text-[9px] font-bold text-gray-400 uppercase tracking-widest">TIER BACKUP</span>
                    <p className="text-[11px] text-gray-300">Switching back to standard sandbox limit is always free of charges.</p>
                  </div>
                  {currentPlan !== 'Free Plan' && (
                    <button
                      onClick={() => onUpgradePlan('Free Plan', 'monthly', 100)}
                      className="text-[10px] font-mono text-gray-400 hover:text-red-400 transition-colors underline"
                    >
                      Downgrade to Sandbox Trial
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* STRIPE CHECKOUT MODAL INTERACTION SUBVIEW */}
            {activeTab === 'billing' && checkoutPlan && (
              <div className="bg-black/30 border border-white/10 rounded-xl p-5" id="billing-checkout-deck">
                <div className="flex items-center justify-between pb-3.5 border-b border-white/5 mb-5 select-none">
                  <div>
                    <h4 className="text-xs font-mono font-bold text-gray-400 uppercase tracking-wider">SECURE CHEKOUT VIA STRIPE</h4>
                    <p className="text-sm font-display font-bold text-white">Subscribing to: <span className="text-brand-accent">{checkoutPlan}</span> ({localBillingCycle === 'annual' ? 'Annualized' : 'Monthly'})</p>
                  </div>
                  <div className="text-white bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono">
                    Total Due: <strong className="text-white">${pricingOptions[checkoutPlan][localBillingCycle]}</strong>
                  </div>
                </div>

                {checkoutSuccess ? (
                  <div className="flex flex-col items-center justify-center text-center py-10 select-none animate-fade-in">
                    <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/25 rounded-full flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h5 className="font-display font-bold text-white text-base uppercase tracking-wide">Subscription Validated!</h5>
                    <p className="text-xs text-gray-400 max-w-sm mt-1">
                      Stripe token credentials processed correctly. Allocation of {pricingOptions[checkoutPlan].credits} credits was pushed to your sandbox workspace!
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleProcessSubscription} className="flex flex-col gap-4 font-sans text-xs">
                    
                    {/* card holder and address */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">Cardholder Name</label>
                        <input
                          type="text"
                          required
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder="e.g. Creative Editor"
                          className="w-full bg-[var(--surface-color)] border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">Card Number</label>
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={(e) => {
                            // Quick format card
                            const val = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                            setCardNumber(val.slice(0, 19));
                          }}
                          placeholder="4242 4242 4242 4242"
                          className="w-full bg-bg-surface border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-2">
                        <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">Expiry (MM/YY)</label>
                        <input
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => {
                            let val = e.target.value.replace(/\//g, '');
                            if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2, 4);
                            setCardExpiry(val.slice(0, 5));
                          }}
                          placeholder="08/29"
                          className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">CVC Code</label>
                        <input
                          type="password"
                          required
                          value={cardCVC}
                          onChange={(e) => setCardCVC(e.target.value.replace(/\D/g, '').slice(0, 3))}
                          placeholder="384"
                          className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                        />
                      </div>
                    </div>

                    {/* Simulation alert warn */}
                    <div className="bg-amber-950/20 border border-amber-500/20 rounded-lg p-3 flex gap-2.5 my-1">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-amber-300 leading-normal">
                        <strong>Developer Simulation Note:</strong> You can input mock/placeholder card keys. Clicking process initiates sequence credit allocations.
                      </p>
                    </div>

                    <div className="flex gap-2.5 justify-end">
                      <button
                        type="button"
                        onClick={() => setCheckoutPlan(null)}
                        disabled={isProcessingCheckout}
                        className="py-2.5 px-4 bg-white/5 hover:bg-bg-surface hover:text-white border border-white/5 text-gray-300 rounded-lg font-mono font-bold transition-all text-[11px]"
                      >
                        Cancel Checkout
                      </button>
                      
                      <button
                        type="submit"
                        disabled={isProcessingCheckout}
                        className="py-2.5 px-5 bg-emerald-500 hover:bg-emerald-500/90 text-white hover:text-white rounded-lg font-mono font-bold transition-all flex items-center gap-1.5 text-[11px] border border-emerald-600 shadow-[0_0_15px_rgba(var(--primary-color),0.4)] shadow-emerald-500/10 shrink-0"
                      >
                        {isProcessingCheckout ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>CONTACTING VISA SERVER...</span>
                          </>
                        ) : (
                          <>
                            <LockIcon />
                            <span>AUTHORIZE SUBMIT</span>
                          </>
                        )}
                      </button>
                    </div>

                  </form>
                )}
              </div>
            )}

            {/* TAB 2: ANALYTICS, USAGE LOGS & COMPUTES */}
            {activeTab === 'usage' && (
              <div className="flex flex-col gap-5">
                {/* Metric Summary Grid cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 select-none">
                  
                  <div className="bg-black/20 border border-white/5 p-4 rounded-xl">
                    <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest block mb-0.5">EST. TRADITIONAL SAVED</span>
                    <h5 className="text-xl font-display font-semibold text-brand-primary tracking-tight">$1,480.00</h5>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">Vs external manual sketch boards</p>
                  </div>

                  <div className="bg-black/20 border border-white/5 p-4 rounded-xl">
                    <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest block mb-0.5">COMPUTE RUN TIME</span>
                    <h5 className="text-xl font-display font-semibold text-emerald-400 tracking-tight">42m 15s</h5>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">Veo 3.1 rendering load logs</p>
                  </div>

                  <div className="bg-black/20 border border-white/5 p-4 rounded-xl">
                    <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest block mb-0.5">STORYBOARD SCHEMAS</span>
                    <h5 className="text-xl font-display font-semibold text-purple-400 tracking-tight">{projectHistoryLength} Active</h5>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">Multi-shot workspace assemblies</p>
                  </div>

                </div>

                {/* Simulated Custom CSS/SVG Graph */}
                <div className="bg-black/30 border border-white/5 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2.5 select-none">
                    <div>
                      <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">SANDBOX GPU TIME CONSUMPTION</h4>
                      <p className="text-[10px] text-gray-400">Total rendering sequences completed daily</p>
                    </div>
                    <span className="text-[9px] font-mono text-brand-accent bg-purple-950/40 border border-purple-500/20 rounded-md px-2 py-0.5 uppercase tracking-wide">
                      HIGH PRESSURE GRIDS
                    </span>
                  </div>

                  {/* Graph frame using raw SVGs for 100% responsive accuracy without third party packages breaking on container */}
                  <div className="relative w-full h-36 border-b border-l border-white/5 mt-2 flex items-end">
                    
                    {/* Visual Y lines */}
                    <div className="absolute inset-x-0 top-1/4 h-px bg-white/5 pointer-events-none" />
                    <div className="absolute inset-x-0 top-2/4 h-px bg-white/5 pointer-events-none" />
                    <div className="absolute inset-x-0 top-3/4 h-px bg-white/5 pointer-events-none" />

                    {/* SVG Spline */}
                    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="gpuGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ef7d21" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="#7e3beb" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      
                      {/* Spline Path */}
                      <path 
                        d="M 0 120 Q 80 50 160 100 T 320 30 T 480 90 T 640 40 T 800 110" 
                        fill="none" 
                        stroke="url(#gpuGradient)" 
                        strokeWidth="2.5" 
                      />
                      
                      {/* Area Fill */}
                      <path 
                        d="M 0 120 Q 80 50 160 100 T 320 30 T 480 90 T 640 40 T 800 110 L 800 144 L 0 144 Z" 
                        fill="url(#gpuGradient)" 
                        opacity="0.15" 
                      />
                    </svg>

                    {/* Points list displaying dates */}
                    <div className="absolute inset-x-0 bottom-1 flex justify-between px-2 font-mono text-[8px] text-gray-500 select-none">
                      <span>June 12</span>
                      <span>June 13</span>
                      <span>June 14</span>
                      <span>June 15</span>
                      <span>June 16</span>
                      <span>June 17</span>
                      <span>Active Today</span>
                    </div>

                  </div>
                </div>

                {/* Credits deduction audits */}
                <div className="flex flex-col gap-2 font-mono text-[10px]">
                  <span className="font-mono text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">TRANSACTION QUOTA LOG</span>
                  
                  <div className="flex items-center justify-between border-b border-white/5 pb-2 text-gray-300">
                    <span className="font-sans">Completed custom Veo player pre-viz render (Shot 01)</span>
                    <span className="text-red-400 font-bold">-15 Cr</span>
                  </div>

                  <div className="flex items-center justify-between border-b border-white/5 pb-2 text-gray-300">
                    <span className="font-sans">Co-director smart screenplay draft ("Coffee cafe sequence")</span>
                    <span className="text-red-400 font-bold">-40 Cr</span>
                  </div>

                  <div className="flex items-center justify-between border-b border-white/5 pb-2 text-gray-300">
                    <span className="font-sans">SaaS plan transition rewards (Starter Pack)</span>
                    <span className="text-emerald-400 font-bold">+100 Cr</span>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 3: TEAM MANAGE SEATS COWORKERS */}
            {activeTab === 'team' && (
              <div className="flex flex-col gap-5">
                
                {/* Invite new Workspace Member */}
                <form onSubmit={handleSendInvite} className="bg-black/20 border border-white/5 p-4 rounded-xl flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">Invite Team Member</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="colleague@cinemalabs.io"
                        className="w-full bg-bg-base border border-white/10 rounded-lg p-2 pl-9 text-xs text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div className="w-full sm:w-44">
                    <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase">Workspace Role</label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as any)}
                      className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-xs text-white outline-none font-sans"
                    >
                      <option value="Cinematographer">Cinematographer</option>
                      <option value="Director">AI Co-Director</option>
                      <option value="Producer">Producer</option>
                      <option value="Editor">Video Editor</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="bg-brand-primary hover:bg-brand-primary/95 text-white hover:text-white px-4 py-2 rounded-lg text-xs font-mono font-bold transition-all border border-brand-primary/30 shrink-0 self-stretch sm:self-auto flex items-center justify-center gap-1.5"
                  >
                    <span>Send Invite</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </form>

                {/* Members list */}
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 select-none">
                    ACTIVE SEAT ALLOCATIONS ({teamMembers.length} SEATS REGISTERED)
                  </span>

                  <div className="flex flex-col gap-2.5">
                    {teamMembers.map((member, index) => (
                      <div key={index} className="bg-[var(--surface-color)] border border-white/5 rounded-xl p-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-primary/20 to-brand-accent/20 flex items-center justify-center text-xs font-mono font-bold text-brand-accent select-none border border-white/10">
                            {member.email.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h5 className="text-xs font-mono font-bold text-white leading-none">{member.email}</h5>
                            <span className="text-[10px] text-gray-500 font-sans mt-0.5 inline-block">{member.role}</span>
                          </div>
                        </div>

                        <span className={`font-mono text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          member.status === 'Owner'
                            ? 'bg-amber-950/40 text-amber-400 border border-amber-500/10'
                            : member.status === 'Continuous Active'
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/15'
                            : member.status.startsWith('Pending')
                            ? 'bg-blue-950/40 text-blue-400 border border-blue-500/15 animate-pulse'
                            : 'bg-white/5 text-gray-400 border border-white/10'
                        }`}>
                          {member.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 4: API KEYS, HOOKS AND CONFIGS */}
            {activeTab === 'integrations' && (
              <div className="flex flex-col gap-5">
                
                {/* Developer Info Notice */}
                <div className="bg-bg-surface border border-brand-primary/20 rounded-xl p-3.5 flex gap-3 select-none">
                  <Database className="w-5 h-5 text-brand-accent mt-0.5 shrink-0" />
                  <div>
                    <h5 className="text-xs font-mono font-extrabold text-ui-text uppercase tracking-wide">CUSTOM INTEGRATION BRIDGE</h5>
                    <p className="text-[11px] text-gray-300 font-sans leading-normal mt-0.5">
                      Configure custom video pipelines. If you enter keys, our sandbox routes will securely authenticate calls directly rather than falling back to standard presets.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-4 text-xs font-sans">
                  {/* API Key configuration */}
                  <div>
                    <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase font-bold">Google DeepMind / Gemini User API Key Override</label>
                    <input
                      type="password"
                      value={customKey}
                      onChange={(e) => setCustomKey(e.target.value)}
                      placeholder="AIzaSyA4_your_custom_private_gemini_key..."
                      className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                    />
                    <p className="text-[9px] text-gray-500 font-sans leading-tight mt-1">
                      Always stored safely inside browser localStorage variables. Never transmitted to corporate logs.
                    </p>
                  </div>

                  {/* Webhook webhookEndpoint */}
                  <div>
                    <label className="block text-gray-400 mb-1 font-mono text-[10px] uppercase font-bold">Cinema Previs Webhook Callback URL</label>
                    <input
                      type="url"
                      value={webhookEndpoint}
                      onChange={(e) => setWebhookEndpoint(e.target.value)}
                      placeholder="https://yourserver.com/api/webhooks/previs"
                      className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-white outline-none focus:border-brand-accent/50 transition-all font-mono"
                    />
                    <p className="text-[9px] text-gray-500 font-sans leading-tight mt-1">
                      Pushes storyboard updates and rendered Unsplash background parameters to your custom editing terminal.
                    </p>
                  </div>

                  {/* Save Settings */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSaveIntegrations}
                      disabled={isSavingSettings}
                      className="bg-brand-primary hover:bg-[#d5caaf] text-black hover:text-black font-mono text-xs font-bold py-2 px-5 rounded-lg transition-all flex items-center gap-1 border border-ui-border shadow"
                    >
                      {isSavingSettings ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>SAVING CONFIG...</span>
                        </>
                      ) : (
                        <span>Save Bridge Configurations</span>
                      )}
                    </button>
                  </div>

                </div>

              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}

// Custom lock icon
function LockIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
