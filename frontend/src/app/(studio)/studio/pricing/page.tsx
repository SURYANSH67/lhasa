'use client';
import { PageHeading } from '@/components/studio/WorkspaceControls';

import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Check, SlidersHorizontal } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import {
  calculateQuotation,
  defaultPricingConfig,
  PricingConfiguration,
} from '@/lib/pricingEngine';
import { formatCurrency } from '@/lib/utils';

export default function StudioPricingPage() {
  const [config, setConfig] = useState<PricingConfiguration>(defaultPricingConfig);
  const [savedNotice, setSavedNotice] = useState(false);

  const [ready,setReady]=useState(false);
  useEffect(()=>{
    fetch('/api/pricing',{cache:'no-store'}).then(async res=>{
      if(!res.ok) throw new Error();
      setConfig(await res.json());
      setReady(true);
    }).catch(()=>alert('Could not load current rates. Please refresh.'));
  },[]);

  async function persist(rates:PricingConfiguration) {
    if (!ready) return;
    setReady(false);
    try {
      const res=await fetch('/api/pricing',{method:'PUT',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify(rates)});
      if(!res.ok) throw new Error((await res.json()).error);
      setConfig(rates);
      setSavedNotice(true);
      setTimeout(()=>setSavedNotice(false),3000);
    } catch(error) {alert(error instanceof Error ? error.message : 'Unable to save rates.');}
    finally {setReady(true);}
  }
  const handleSave=(e:React.FormEvent)=>{e.preventDefault();void persist(config);};
  const handleReset=()=>void persist(defaultPricingConfig);

  // Live preview using a benchmark 1,450 sq.ft 3BHK Noida Premium configuration
  const livePreview = calculateQuotation(
    {
      fullName: 'Preview Client',
      phone: '9999999999',
      email: 'preview@lhasainteriors.com',
      city: 'Noida',
      pincode: '201301',
      propertyType: 'flat',
      bhk: '3BHK',
      areaSqft: 1450,
      propertyStatus: 'ready_to_move',
      projectType: 'new',
      selectedRooms: ['Full Home'],
      selectedServices: ['Residential Interior Design'],
      finishTier: 'premium',
      materialNotes: '',
      stylePreference: 'Warm Walnut & Ivory',
      budgetRange: '₹15L - ₹25L',
      timeline: 'Within 1–2 Months',
      hasFloorPlan: false,
    },
    config
  );

  return (
    <StudioLayout>
      <div className="mx-auto w-full max-w-7xl space-y-5">
        <PageHeading title="Pricing" description="Saved rates apply immediately to new website estimates.">
          <button
            type="button"
            disabled={!ready} onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sand-beige bg-white text-sm font-medium text-dark-walnut hover:border-coffee-brown transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-coffee-brown" /> Reset to defaults
          </button>
        </PageHeading>

        {savedNotice && (
          <div className="p-3.5 bg-warm-ivory border border-muted-olive/50 rounded-xl flex items-center gap-2 text-sm text-muted-olive font-medium">
            <Check className="w-4 h-4 shrink-0" />
            <span>Website rates updated.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-sand-beige rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-mono uppercase tracking-wider text-coffee-brown font-semibold">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Baseline Economics</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <label className="block text-dark-walnut/70 uppercase tracking-wider mb-1.5">
                    Base Rate (₹ / sq.ft)
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={8000}
                    step={25}
                    value={config.baseRatePerSqft}
                    onChange={(e) =>
                      setConfig({ ...config, baseRatePerSqft: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-dark-walnut/70 uppercase tracking-wider mb-1.5">
                    GST Tax (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    step={1}
                    value={config.gstPercent}
                    onChange={(e) => setConfig({ ...config, gstPercent: Number(e.target.value) })}
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-dark-walnut/70 uppercase tracking-wider mb-1.5">
                    Material Share (0.50–0.85)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={0.85}
                    step={0.01}
                    value={config.materialRatio}
                    onChange={(e) =>
                      setConfig({ ...config, materialRatio: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-sand-beige rounded-xl p-6 space-y-4">
              <span className="text-sm font-mono uppercase tracking-wider text-coffee-brown font-semibold block">
                Finish Tier Multipliers
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <label className="block text-dark-walnut/70 uppercase mb-1.5">Classic Tier</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.7}
                    max={3}
                    value={config.tierMultipliers.classic}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        tierMultipliers: {
                          ...config.tierMultipliers,
                          classic: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 uppercase mb-1.5">Premium Tier</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.8}
                    max={3.5}
                    value={config.tierMultipliers.premium}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        tierMultipliers: {
                          ...config.tierMultipliers,
                          premium: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 uppercase mb-1.5">Luxury Tier</label>
                  <input
                    type="number"
                    step={0.05}
                    min={1}
                    max={4.5}
                    value={config.tierMultipliers.luxury}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        tierMultipliers: {
                          ...config.tierMultipliers,
                          luxury: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-sand-beige rounded-xl p-6 space-y-4">
              <span className="text-sm font-mono uppercase tracking-wider text-coffee-brown font-semibold block">
                Room Category Multipliers
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Living &amp; Dining (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.livingMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, livingMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Modular Kitchen (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.kitchenMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, kitchenMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Master Bedroom (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.masterBedMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, masterBedMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Other Bedrooms (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.otherBedMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, otherBedMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Bathrooms &amp; Civil (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.bathCivilMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, bathCivilMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-dark-walnut/70 mb-1">Commercial / Office (x)</label>
                  <input
                    type="number"
                    step={0.05}
                    value={config.roomRates.commercialMultiplier}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        roomRates: { ...config.roomRates, commercialMultiplier: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 editorial-input rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  disabled={!ready} type="submit"
                  className="inline-flex items-center gap-2 bg-coffee-brown text-soft-cream px-6 py-2.5 rounded-full text-sm font-medium hover:bg-dark-walnut transition-colors"
                >
                  <Save className="w-4 h-4" /> Save rates
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-5 bg-white border border-sand-beige text-dark-walnut rounded-xl p-6 sm:p-8 space-y-5">
            <div>
              <span className="text-sm font-mono uppercase tracking-[0.18em] text-coffee-brown block mb-1">
                Estimate preview
              </span>
              <h3 className="font-serif text-2xl text-dark-walnut">
                3BHK Noida · 1,450 sq.ft (Premium)
              </h3>
            </div>

            <div className="divide-y divide-sand-beige text-sm">
              {livePreview.rooms.map((r, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-dark-walnut">{r.name}</span>
                    <span className="text-sm text-dark-walnut/70">
                      {r.sqft} sq.ft · {formatCurrency(r.ratePerSqft)}/sq.ft
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-coffee-brown">
                    {formatCurrency(r.total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-sand-beige space-y-1.5 text-sm">
              <div className="flex justify-between text-dark-walnut/75">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(livePreview.subtotal)}</span>
              </div>
              <div className="flex justify-between text-dark-walnut/75">
                <span>GST ({config.gstPercent}%)</span>
                <span className="font-mono">{formatCurrency(livePreview.gstTax)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-sand-beige">
                <span className="text-sm font-medium">Indicative Total</span>
                <span className="font-mono text-2xl text-coffee-brown font-bold">
                  {formatCurrency(livePreview.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </StudioLayout>
  );
}
