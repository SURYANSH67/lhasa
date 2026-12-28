'use client';

import { DetectCity } from '@/components/website/DetectCity';
import {projectUrl} from '@/lib/designTools';
import styles from './Planner.module.css';
import { ChevronDown, MoveRight, Ruler } from 'lucide-react';
import RoomAllocation, { roomTypes, reviewZones, zone, type Allocation } from './RoomAllocation';
import { finish, initial } from '@/lib/floorplan/interiors';
import { previewScale } from '@/lib/floorplan/scale';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
const VastuConsultation = dynamic(() => import('./VastuConsultation'));
const VastuDashboard = dynamic(() => import('./VastuDashboard'));
import type {Pt,Geometry} from '@/lib/floorplan/types';
import {roomRoles} from '@/lib/vastu';
import PlanUpload from './PlanUpload';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  Compass,
  LoaderCircle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  createVastuFindings,
  VastuHousePlan,
  VastuInteriorDesign,
  VastuReport,
  VastuRoomKey,
  VastuRoomSize,
} from '@/lib/vastu';
import { type Vastu2DRoom } from './Vastu2DPreview';
import PlanSheet from './PlanSheet';
const FloorPlanDetectionReview = dynamic(() => import('./FloorPlanDetectionReview'));
import {
  pendingPlans,
  resumePlan,
  dismissPending,
  serverPlan,
  savedPlans,
  remember,
  forget,
  request,
} from '@/lib/floorplan/projects';
const CorrectPlan = dynamic(()=>import('./CorrectPlan'),{ssr:false});
const LockedDesigner = dynamic(() => import('./LockedDesigner'), {
  ssr: false,
  loading: () => <p role="status" className="py-12 text-center">Opening your floor plan…</p>,
});
import { rasterizePlan, recognizeFloorPlan, type InferenceResult } from '@/lib/floorplan/model';

const VastuHouseDesigner = dynamic(() => import('./VastuHouseDesigner'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[500px] items-center justify-center rounded-2xl border border-[#e5d8c9] bg-white text-sm text-[#725d4a]">
      Opening the editable floor plan…
    </div>
  ),
});

const directions = [
  'North',
  'North-East',
  'East',
  'South-East',
  'South',
  'South-West',
  'West',
  'North-West',
  'Not sure',
];
const roomFields: { key: VastuRoomKey; label: string }[] = [
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'master', label: 'Main bedroom' },
  { key: 'pooja', label: 'Prayer / quiet space' },
  { key: 'living', label: 'Living room' },
  {key:'toilet', label:'Toilet'},
  { key: 'bathroom', label: 'Bathroom' },
];
const blankRooms: Record<VastuRoomKey, string> = {
  kitchen: '',
  master: '',
  pooja: '',
  living: '',
  bathroom: '',toilet:'',
};
const roomColors: Record<VastuRoomKey, string> = {
  kitchen: '#bb7950',
  master: '#79816a',
  pooja: '#c6a76b',
  living: '#a76748',
  bathroom: '#78919a',toilet:'#75858e',
};
const defaultRoomSizes: Record<VastuRoomKey, { width: string; length: string }> = {
  kitchen: { width: '3', length: '3' },
  master: { width: '3', length: '3' },
  pooja: { width: '3', length: '3' },
  living: { width: '3', length: '3' },
  toilet:{width:'1.5',length:'2'},
  bathroom: { width: '3', length: '3' },
};
export function VastuPlanner({designer=false,adminTools=false,projectKey,checkoutEnabled=false}:{designer?:boolean;adminTools?:boolean;projectKey?:string;checkoutEnabled?:boolean}) {
  const steps=designer?[0,2,3]:[0,1,2,3,4];
  const [plan, setPlan] = useState<File | null>(null);
  const [confirmedNorth,confirmNorth]=useState(false);
  const [north, setNorth] = useState('Top');
  const [pin,setPin]=useState<Pt|null>(null);
  const [facing, setFacing] = useState('');
  const [manualRooms, setRooms] = useState<Record<VastuRoomKey, string>>(blankRooms);
  const [roomSizes, setRoomSizes] =
    useState<Record<VastuRoomKey, { width: string; length: string }>>(defaultRoomSizes);
  const [interiorDesign, setInteriorDesign] = useState<VastuInteriorDesign>({});
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [client, setClient] = useState({ name: '', phone: '', city: '' });
  const [localOnly,setLocalOnly]=useState(false);
  const [report, setReport] = useState<VastuReport | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [error, setError] = useState('');
  const [activeStep, setActiveStep] = useState(0);

  const [showVisitModal, setShowVisitModal] = useState(false);
  const [recognitionConsent, setRecognitionConsent] = useState(false);
  const [server, setServer] = useState(false);
  const [pending, setPending] = useState<Awaited<ReturnType<typeof pendingPlans>>>([]);
  useEffect(() => {
    if (adminTools) pendingPlans()
      .then(setPending)
      .catch(() => {});
  }, [adminTools]);
  async function resume(entry: (typeof pending)[number]) {
    const current = ++sequence.current;
    setRecognizing(true);
    clearPlacement();
    setPlan(entry.file);
    setRecognitionResult(null);
    setRecognitionMessage('Checking private job…');
    setError('');
    setAiConsent(false);
    setRecognitionConsent(false);
    setServer(false);
    try {
      const result = await resumePlan(entry.file, entry.project, (msg) => {
        if (current === sequence.current) setRecognitionMessage(msg);
      });
      if (current !== sequence.current) return;
      result.key = entry.project.id;
      setRecognitionResult(result);
      if (designer && result.geometry.rooms.length) setActiveStep(3);
      setRecognitionMessage('Review this draft before furnishing.');
      await remember(entry.file, result);
      if (current === sequence.current) trackDrawing(entry.project.id);
      await dismissPending(entry.project.id);
      updateSaved(await savedPlans());
      setPending(await pendingPlans());
    } catch {
      setError('Could not resume the project. Try again when the server is available.');
    } finally {
      setRecognizing(false);
    }
  }
  const [saved, updateSaved] = useState<Awaited<ReturnType<typeof savedPlans>>>([]);
  useEffect(() => {
    let cancelled=false;
    if (!adminTools && !projectKey) return;
    savedPlans(adminTools ? undefined : projectKey).then(entries=>{
      if(cancelled)return;
      updateSaved(entries);
      if(projectKey && sequence.current === 0){
        const match=entries.find(entry=>entry.key===projectKey);
        if(match)void reopen(match);
        else setError('This project is unavailable in this browser. Please upload your drawing again.');
      }
    }).catch(()=>setError('Browser project storage is unavailable.'));
    return ()=>{cancelled=true;};
  }, [projectKey, adminTools]);
  const sequence = useRef(0);
  function trackDrawing(key: string) {
    if (designer) window.history.replaceState(window.history.state, '', projectUrl('interior-designer', key));
  }
  async function reopen(entry: (typeof saved)[number]) {
    const current = ++sequence.current;
    try {
      const designKey = 'lhasa-design-' + entry.key;
      if (entry.result.project && !localStorage.getItem(designKey)) {
        const remote = await request(entry.result.project.id + '/project', entry.result.project);
        if (remote.scene_3d)
          localStorage.setItem(
            designKey,
            JSON.stringify({ ...remote.scene_3d.scene, items: remote.scene_3d.furniture }),
          );
      }
      const { previewUrl } = await rasterizePlan(entry.file);
      if (current !== sequence.current) return;
      clearPlacement();
      setPlan(entry.file);
      setRecognitionResult({ ...entry.result, previewUrl });
      trackDrawing(entry.key);
      setRecognitionConsent(false);
      setAiConsent(false);
      setRecognitionMessage('');
      setError('');
      setActiveStep(entry.result.geometry.rooms.length ? (designer?3:1) : 0);
    } catch {
      setError('Could not reopen this drawing.');
    }
  }
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionMessage, setRecognitionMessage] = useState('');
  const [recognitionResult, setRecognitionResult] = useState<InferenceResult | null>(null);
  const planInputRef = useRef<HTMLInputElement>(null);
  const planUrl = useMemo(() => (plan ? URL.createObjectURL(plan) : ''), [plan]);
  const imageUrl = plan?.type.startsWith('image/') ? planUrl : '';
  const geometry = recognitionResult?.geometry.rooms.length ? recognitionResult.geometry : null;
  const [assigned, assign] = useState<Allocation>({});
  const allocationKey = 'lhasa-rooms-' + recognitionResult?.key;
  const rooms = geometry ? { ...blankRooms, ...reviewZones(geometry, assigned, north) } : manualRooms;
  const layout=useMemo(()=>{
    if(!geometry)return Object.entries(roomRoles).flatMap(([use,key],id)=>rooms[key]?[{id,use,direction:rooms[key]}]:[]);
    const types=roomTypes(geometry,assigned);
    return geometry.rooms.map(r=>({id:r.id,use:types[r.id],direction:zone(geometry,r,north)}));
  },[geometry,assigned,north,manualRooms]);
  const analysis = createVastuFindings(rooms, geometry?layout:undefined);
  useEffect(() => {
    if (!recognitionResult?.key) return;
    const state = JSON.parse(localStorage.getItem(allocationKey) || 'null');
    assign(state?.assigned || {});
    if (state) {
      setPin(state.pin||null);
      setFacing(state.facing);
      setNorth(state.north);
    }
  }, [allocationKey]);
  function persist(next: Allocation, n: string, f: string, marker=pin) {
    if (geometry)
      localStorage.setItem(allocationKey, JSON.stringify({ assigned: next, north: n, facing: f, pin:marker }));
  }
  function allocate(next: Allocation) {
    if (!geometry) return;
    const key = 'lhasa-design-' + recognitionResult?.key;
    const design = JSON.parse(localStorage.getItem(key) || 'null') || {
      ...initial,
      finishes: {},
      ...previewScale(geometry),
    };
    const types = roomTypes(geometry, next);
    for (const r of geometry.rooms) {
      if (next[r.id] === assigned[r.id]) continue;
      design.finishes[r.id] = { ...finish(r, design), name: types[r.id] || 'Room ' + (r.id + 1) };
    }
    localStorage.setItem(key, JSON.stringify(design));
    assign(next);
    persist(next, north, facing);
  }
  function clearPlacement() {
    setPin(null);
    setRooms(blankRooms);
    setRoomSizes(defaultRoomSizes);
    assign({});
    setNorth('Top');
    setFacing('');confirmNorth(false);
  }
  const [drawing, setDrawing] = useState('');
  useEffect(() => {
    setDrawing('');
    if (!plan || imageUrl || recognitionResult || (designer && recognizing)) return;
    let cancelled = false;
    rasterizePlan(plan)
      .then(({ previewUrl }) => {
        if (!cancelled) setDrawing(previewUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [plan, imageUrl, recognitionResult, designer, recognizing]);
  const preview = recognitionResult?.previewUrl || imageUrl || drawing;
  const [paperPreview, setPaperPreview] = useState(true);
  const studioPreview = designer && activeStep===0;
  const review = !designer && !!plan && activeStep < 3;
  const side = studioPreview ? false : review ? !geometry : !!plan && (activeStep === 0 || activeStep === 1 || (activeStep === 2 && !geometry));
  const workspace = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (activeStep) workspace.current?.scrollIntoView({ block: 'start' });
  }, [activeStep]);

  const modelRooms: Vastu2DRoom[] = useMemo(
    () =>
      roomFields
        .filter((room) => rooms[room.key] && rooms[room.key] !== 'Not sure')
        .map((room) => ({
          key: room.key,
          label: room.label,
          direction: rooms[room.key],
          width: Math.max(1, Number(roomSizes[room.key].width) || 3),
          length: Math.max(1, Number(roomSizes[room.key].length) || 3),
          color: roomColors[room.key],
        })),
    [rooms, roomSizes],
  );

  useEffect(
    () => () => {
      if (planUrl) URL.revokeObjectURL(planUrl);
    },
    [planUrl],
  );
  useEffect(
    () => () => {
      if (recognitionResult?.previewUrl.startsWith('blob:'))
        URL.revokeObjectURL(recognitionResult.previewUrl);
    },
    [recognitionResult?.previewUrl],
  );
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('lhasa-vastu-interior-draft-v1');
      if (stored) {
        const draft: unknown = JSON.parse(stored);
        if (draft && typeof draft === 'object' && !Array.isArray(draft)) {
          setInteriorDesign(draft as VastuInteriorDesign);
        }
      }
    } catch {
      /* Start with an empty draft if browser storage is unavailable. */
    }
    setDraftLoaded(true);
  }, []);
  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem('lhasa-vastu-interior-draft-v1', JSON.stringify(interiorDesign));
    } catch {
      /* Browser storage can be disabled; report submission remains available. */
    }
  }, [interiorDesign, draftLoaded]);

  function returnToUpload() {
    sequence.current++;
    setActiveStep(0);
    setPlan(null);
    clearPlacement();
    setRecognitionResult(null);
    setRecognitionMessage('');
    setRecognitionConsent(false);
    setServer(false);
    setError('');
    window.history.replaceState(window.history.state, '', '/interior-designer');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function choosePlan(file?: File) {
    if (!file || recognizing) return;
    const selection = ++sequence.current;
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const signature = (
      {
        'image/jpeg': [255, 216, 255],
        'image/webp': [82, 73, 70, 70],
        'application/pdf': [37, 80, 68, 70, 45],
      } as Record<string, number[]>
    )[file.type];
    if (!Array.isArray(signature)) {
      setError('Choose a JPG, WebP or PDF floor plan.');
      return;
    }
    if (!signature.every((b, i) => bytes[i] === b) ||
        (file.type === 'image/webp' && String.fromCharCode(...Array.from(bytes.slice(8))) !== 'WEBP')) {
      setError('File contents do not match a supported drawing format.');
      return;
    }
    if (file.size < 1) {
      setError('This file is empty. Please choose another floor plan or take a new photo.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('This file is over 10 MB. Choose a smaller file or take a lower-resolution photo.');
      return;
    }

    if (file.type.startsWith('image/')) {
      const preview = new window.Image();
      const previewUrl = URL.createObjectURL(file);
      try {
        await new Promise<void>((resolve, reject) => {
          preview.onload = () => resolve();
          preview.onerror = () =>
            reject(new Error('This photo could not be opened. Please take a new photo in good light.'));
          preview.src = previewUrl;
        });
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'This image could not be opened. Please try another photo.',
        );
        return;
      } finally {
        URL.revokeObjectURL(previewUrl);
      }
    }

    if (selection !== sequence.current) return;
    setRecognitionResult(null);
    clearPlacement();
    setPaperPreview(true);
    setServer(false);
    setPlan(file);
    setReport(null);
    setAiConsent(false);
    setRecognitionConsent(false);
    setRecognitionMessage('');
    setError('');
    if (designer) await recognizePlan(false, file);
  }

  async function recognizePlan(fresh=false, upload?: File) {
    const source = upload ?? plan;
    const useServer = !upload && !fresh && server;
    if (!source || (useServer && !recognitionConsent) || recognizing) return;
    if(fresh&&!confirm('Scan the original drawing on this device? A new project will open. Your existing edits stay in the current project.'))return;
    const input=fresh?new File([source],'Rescan · '+source.name.replace(/^Rescan · /,''),{type:source.type}):source;
    const current = ++sequence.current;
    setRecognizing(true);
    setRecognitionMessage('Preparing your plan in this browser…');
    setError('');
    try {
      const result = await (useServer ? serverPlan : recognizeFloorPlan)(input, (msg) => {
        if (sequence.current === current) setRecognitionMessage(msg);
      });
      if (current !== sequence.current) return;
      result.key = result.project?.id || crypto.randomUUID();
      if(fresh){
        await remember(input,result);
        if (current !== sequence.current) return;
        setPlan(input);
        assign({});
        setServer(false);
        setRecognitionConsent(false);
      }
      setRecognitionResult(result);
      if (designer) setActiveStep(result.geometry.rooms.length ? 3 : 0);
      setRecognitionMessage(result.geometry.rooms.length?'Review the draft or start designing with estimated measurements.':'No rooms found. Try a clearer plan or correct the drawing manually.');
      try {
        if(!fresh)await remember(input, result);
        if (current === sequence.current) trackDrawing(result.key);
        if (result.project) await dismissPending(result.project.id);
        if (adminTools) {
          updateSaved(await savedPlans());
          setPending(await pendingPlans());
        } else if (current === sequence.current) {
          updateSaved([{ key: result.key, file: input, result }]);
        }
      } catch {
        setError('Could not store the plan on this device. Take a screenshot before leaving.');
      }
    } catch (cause) {
      if (current !== sequence.current) return;
      if(fresh)setError('The new scan could not be saved. Check available device storage and try again.');
      setRecognitionMessage(
        cause instanceof Error
          ? cause.message
          : 'Recognition did not finish. You can still continue with manual room entry.',
      );
    } finally {
      setRecognizing(false);
      if (adminTools) pendingPlans()
        .then(setPending)
        .catch(() => {});
    }
  }

  function continueStep() {
    if(review){
      if(!confirmedNorth || !facing){setError('Choose north on your plan and the direction your entrance faces.');return;}
      setError('');setActiveStep(3);return;
    }
    if (activeStep === 0 && !plan) {
      setError('Choose “I have a plan” to upload it, or schedule a visit and we’ll help measure your space.');
      setShowVisitModal(true);
      return;
    }
    if (activeStep === 1 && !designer && !confirmedNorth){setError('Confirm which side of your drawing points north.');return;}
    if (activeStep === 1 && !facing) {
      setError('Choose the direction your main entrance faces to continue.');
      return;
    }
    if (activeStep === 3 && !facing) {
      setActiveStep(1);
      setError('Select your entrance direction to complete the review.');
      return;
    }
    setError('');
    if(designer && !geometry){setError('Run room detection before opening the designer.');return;}
    if(!designer && activeStep===2 && (!facing||!confirmedNorth)){setActiveStep(1);setError('Choose the main entrance direction.');return;}
    setActiveStep(steps[steps.indexOf(activeStep)+1]);
  }

  async function saveReport(event: React.FormEvent) {
    event.preventDefault();
    if (!plan || !facing || !client.name.trim() || client.phone.replace(/\D/g, '').length < 10) return;
    setSaving(true);
    setError('');
    try {
      let aiInterpretation: VastuReport['aiInterpretation'];
      let aiInterpretationError = '';
      if (aiConsent && plan) {
        try {
          const dataUrl = await fileToDataUrl(plan);
          const response = await fetch('/api/vastu-interpret', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl, filename: plan.name, mimeType: plan.type, north }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'AI interpretation unavailable.');
          aiInterpretation = { text: result.text, createdAt: new Date().toISOString() };
        } catch (interpretationError) {
          aiInterpretationError =
            interpretationError instanceof Error
              ? interpretationError.message
              : 'AI interpretation unavailable.';
        }
      }
      const payload = new FormData();
      payload.append('plan', plan, plan.name);
      payload.append('clientName', client.name.trim());
      payload.append('phone', client.phone.trim());
      payload.append('city', client.city.trim());
      payload.append('north', north);
      payload.append('entrance', facing);
      payload.append('rooms', JSON.stringify(rooms));
      payload.append('aiText', aiInterpretation?.text || '');
      payload.append('aiError', aiInterpretationError);
      payload.append(
        'interiorDesign',
        JSON.stringify(recognitionResult?.geometry.rooms.length ? {} : interiorDesign),
      );
      if (geometry) {
        const design = JSON.parse(
          localStorage.getItem('lhasa-design-' + recognitionResult?.key) || 'null',
        ) || { ...initial, ...previewScale(geometry) };
        const types = roomTypes(geometry, assigned);
        const annotated = {
          ...geometry, entrancePoint:pin,
          rooms: geometry.rooms.map((r) => ({ ...r, use: types[r.id], direction: zone(geometry, r, north) })),
        };
        payload.append('lockedDesign', JSON.stringify({ geometry: annotated, design }));
      }
      const savedRoomSizes = Object.fromEntries(
        roomFields
          .filter((room) => rooms[room.key] && rooms[room.key] !== 'Not sure')
          .map((room) => [
            room.key,
            {
              width: Number(roomSizes[room.key].width) || 3,
              length: Number(roomSizes[room.key].length) || 3,
            },
          ]),
      ) as Partial<Record<VastuRoomKey, VastuRoomSize>>;
      payload.append('roomSizes', JSON.stringify(geometry ? {} : savedRoomSizes));
      const saved = await fetch('/api/vastu-reports', { method: 'POST', body: payload });
      const result = await saved.json();
      if (!saved.ok) throw new Error(result.error || 'Could not save the report.');
      setLocalOnly(!!result.localOnly);
      setReport(result.report as VastuReport);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'We could not save this report. Please try again or contact Lhasa Interiors.',
      );
    } finally {
      setSaving(false);
    }
  }

  const selectClass = 'editorial-input mt-2 w-full rounded-xl px-4 py-3 text-sm';
  const stepHeading = 'flex items-center gap-3 font-medium text-dark-walnut';
  const stepNumber =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3e8da] text-xs font-semibold text-coffee-brown';
  const northRotation = ({ Top: 0, Right: 90, Bottom: 180, Left: 270 } as Record<string, number>)[north] ?? 0;
  const [correcting,correct]=useState<Geometry|null>(null);
  function startCorrection(){
    if(!recognitionResult)return;
    const g=recognitionResult.geometry;
    const previous=JSON.parse(localStorage.getItem('lhasa-design-'+recognitionResult.key)||'null');
    if(previous?.reference?.length===2 && previous.scale>0){
      correct({...g,px_per_meter:previous.scale,meta:{...g.meta,reference:previous.reference},
        rooms:g.rooms.map(r=>({...r,area_m2:r.area_px/previous.scale**2}))});
    }else correct(g);
  }
  async function saveCorrection(g:Geometry){
    if(!plan || !recognitionResult) throw Error('Missing plan');
    const key=crypto.randomUUID();
    const file=new File([plan], 'Reviewed '+key.slice(0,4)+' · '+plan.name.replace(/^Reviewed(?: [a-f0-9]{4})? · /,''), {type:plan.type});
    const result:InferenceResult={...recognitionResult,key,project:undefined,geometry:g,
      notes:['Manually reviewed copy. Check the corrected boundaries and measurements before furnishing.']};
    const labels:Allocation={};
    for(const r of g.rooms){
      if(assigned[r.id] && recognitionResult.geometry.rooms.find(v=>v.id===r.id)?.label===r.label)
        labels[r.id]=assigned[r.id];
    }
    const designKey='lhasa-design-'+key;
    try {
      localStorage.setItem('lhasa-rooms-'+key,JSON.stringify({north,facing,pin,assigned:labels}));
      if(g.px_per_meter) localStorage.setItem(designKey,JSON.stringify({...initial,scale:g.px_per_meter,
        reference:g.meta?.reference,source:'manual'}));
      await remember(file,result);
    } catch(e) {
      localStorage.removeItem(designKey);
      localStorage.removeItem('lhasa-rooms-'+key);
      throw e;
    }
    updateSaved(old=>[{key,file,result},...old]);
    setPlan(file);
    setRecognitionResult(result);
    setRecognitionMessage('Corrected copy saved on this device.');
    setError('');
    setServer(false);
    setRecognitionConsent(false);
    assign(labels);
    correct(null);
    setActiveStep(designer ? 3 : !facing ? 1 : 2);
    window.history.replaceState(window.history.state,'',projectUrl(designer?'interior-designer':'vastu-planner',key));
  }
  const sharedKey=saved.find(entry=>entry.key===recognitionResult?.key)?.key;
  const start = activeStep === 0 && !plan;
  return (
    <section className={start && !report ? undefined : styles.page}>
      {report ? (
        <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8">
          <div className="editorial-card rounded-3xl p-5 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted-bronze">
                  {localOnly?'Saved locally':'Report saved'} · {report.leadId}
                </p>
                <h2 className="mt-2 font-serif text-2xl text-dark-walnut sm:text-3xl">
                  Your preliminary review
                </h2>
                <p className="mt-1 text-sm text-deep-espresso/60">
                  Prepared for {report.clientName} · {report.planName}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReport(null);
                    sequence.current++;
                    setRecognitionResult(null);
                    clearPlacement();
                    setPlan(null);
                    setAiConsent(false);
                    setFacing('');confirmNorth(false);
                    setRooms(blankRooms);
                    setClient({ name: '', phone: '', city: '' });
                    setActiveStep(0);
                  }}
                  className="rounded-full bg-coffee-brown px-4 py-2 text-sm text-white transition hover:bg-dark-walnut"
                >
                  Start a new review
                </button>
              </div>
            </div>
            {localOnly&&<p role="status" className="mt-5 rounded-xl bg-[#f6eff7] p-4 text-sm">Saved on this local server. The studio has not received your report. Take a screenshot to keep a copy.</p>}
            <ReportFindings report={report} />
            <p className="mt-8 border-t border-sand-beige pt-5 text-xs leading-relaxed text-deep-espresso/55">
              The rule-based indicator and optional AI visual interpretation are separate. This preliminary
              report requires architect review before design decisions.
            </p>
            {!localOnly&&<a
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-coffee-brown px-5 py-3 text-sm text-white transition hover:bg-dark-walnut"
              href={`https://wa.me/918448333561?text=${encodeURIComponent(`Hello Lhasa, I submitted Vastu report ${report.id} for ${report.leadId}. Please review my floor plan.`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Ask Lhasa to review and share the report <ArrowRight className="h-4 w-4" />
            </a>}
          </div>
        </div>
      ) : start ? (
        <PlanUpload adminTools={adminTools} consultation={!designer&&<VastuConsultation enabled={checkoutEnabled} north="" facing="" rooms={{}} layout={undefined}/>} designer={designer} choose={choosePlan} count={saved.length + pending.length} error={error} busy={recognizing}
          projects={<>                      {pending.map((entry) => (
                        <div
                          key={entry.project.id}
                          className="mt-3 flex justify-between rounded-xl bg-[#f7eee1] p-3 text-xs"
                        >
                          <button
                            disabled={recognizing}
                            className="underline"
                            onClick={() => void resume(entry)}
                          >
                            Resume recognition · {entry.file.name}
                          </button>
                          <button
                            disabled={recognizing}
                            onClick={async () => {
                              await dismissPending(entry.project.id);
                              setPending(await pendingPlans());
                            }}
                          >
                            Forget locally
                          </button>
                        </div>
                      ))}
                          {saved.map((entry) => (
                            <div key={entry.key} className="mt-3 flex items-center justify-between gap-2">
                              <button
                                className="truncate text-sm underline"
                                onClick={() => void reopen(entry)}
                              >
                                {entry.file.name} · {entry.result.geometry.rooms.length} rooms ·{' '}
                                {entry.result.project ? 'Private server' : 'Local'}
                              </button>
                              <button
                                onClick={async () => {
                                  if (
                                    !confirm(
                                      'Remove this project from this browser? Server copies will remain.',
                                    )
                                  )
                                    return;
                                  await forget(entry.key);
                                  localStorage.removeItem('lhasa-design-' + entry.key);
                                  localStorage.removeItem('lhasa-rooms-' + entry.key);
                                  localStorage.removeItem('lhasa-design-' + entry.key + '-symbols');
                                  updateSaved(await savedPlans());
                                  if (recognitionResult?.key === entry.key) setRecognitionResult(null);
                                }}
                              >
                                <span className="text-xs">Forget locally</span>
                              </button>
                            </div>
                          ))}
</>}
          extras={<>
                      {!plan && (
                        <button
                          type="button"
                          className={styles.visit}
                          onClick={() => setShowVisitModal(true)}
                        >
                          <Ruler />
                          Need a floor plan? Schedule a visit
                          <MoveRight className="ml-auto" />
                        </button>
                      )}
<details className={styles.saved}><summary>Vastu guidance by room <ChevronDown/></summary>                      {!plan && (
                        <section aria-labelledby="vastu-guidance-title" className="mt-5 rounded-2xl border border-[#e6d8e9] bg-[#fbf7fc] p-4 sm:p-5">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                              <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713a78]">The heart of your plan</p>
                              <h3 id="vastu-guidance-title" className="mb-0 mt-1 font-sans text-base font-medium text-[#3f2146] sm:text-lg">Vastu guidance, room by room</h3>
                            </div>
                            <span className="text-[10px] text-[#776b7b]">Traditional guidance · confirm with your architect</span>
                          </div>
                          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {[
                              ['Kitchen', 'South-East'],
                              ['Main bedroom', 'South-West'],
                              ['Prayer space', 'North-East'],
                              ['Living room', 'North-West'],
                            ].map(([room, zone]) => (
                              <div key={room} className="rounded-xl border border-[#eadfeb] bg-white/85 px-3 py-2.5">
                                <p className="m-0 text-[10px] text-[#776b7b]">{room}</p>
                                <p className="mb-0 mt-1 text-xs font-medium text-[#4f2858]">{zone}</p>
                              </div>
                            ))}
                          </div>
                          <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#776b7b]">
                            Upload your plan to set north, mark the entrance and rooms, then see which placements align with these traditional zones.
                          </p>
                        </section>
                      )}
</details><label className={styles.visit}><Camera/>Take a photo<input className="sr-only" type="file" capture="environment" accept="image/jpeg" onChange={e=>{void choosePlan(e.target.files?.[0]);e.target.value=''}}/></label></>}
        />
      ) : (
        <form
          ref={workspace} data-editor={designer && activeStep===3 || undefined} data-vastu-review={studioPreview || review || activeStep===3 || undefined}
          onSubmit={(e) => {
            if (activeStep === 4) void saveReport(e);
            else e.preventDefault();
          }}
          style={{ scrollMarginTop: 92 }}
          className={`relative z-10 mx-auto grid w-full items-start gap-x-5 gap-y-0 px-4 sm:px-8 ${studioPreview ? 'max-w-5xl' : side ? 'max-w-[1440px] lg:grid-cols-2' : activeStep === 4 ? 'max-w-5xl' : 'max-w-[1600px]'}`}
        >
          {designer && !studioPreview && activeStep!==3 && <nav aria-label={designer?'Interior designer steps':'Vastu planner steps'} className={styles.steps}>
            {steps.map((index,position) => (
              <React.Fragment key={index}>
                {index > 0 && <i aria-hidden />}
                <button
                  type="button"
                  disabled={recognizing || (!plan && index > 0) || (designer && index>0 && !geometry)}
                  data-done={index < activeStep}
                  onClick={() => {
                    if (index > 0 && !plan) {
                      setShowVisitModal(true);
                      return;
                    }
                    if (!designer && index >= 2 && (!facing||!confirmedNorth)) {
                      setActiveStep(1);
                      setError('Confirm north and the entrance direction first.');
                      return;
                    }
                    setActiveStep(index);
                    setError('');
                  }}
                  aria-current={activeStep === index ? 'step' : undefined}
                >
                  <span>{index < activeStep ? <Check size={15} /> : position + 1}</span>
                  {['Upload','Directions','Rooms',designer?'Design':'Report','Details'][index]}
                </button>
              </React.Fragment>
            ))}
          </nav>}
          <div className="col-span-full mb-4 flex empty:hidden flex-wrap items-center justify-between gap-3 text-sm text-coffee-brown">
            {designer && adminTools && !studioPreview && <a className="underline" href="/my-projects">My Projects</a>}
            {designer && activeStep === 3 && plan && <span className="max-w-[45%] truncate text-xs text-stone-600" title={plan.name}>{plan.name}</span>}
            {designer && activeStep===3 ? (
              <details>
                <summary className="cursor-pointer font-medium">Plan options</summary>
                <div className="flex flex-wrap gap-4 py-2">
                  {recognitionResult && plan && <>
                    <button type="button" disabled={recognizing} onClick={() => setActiveStep(2)}>Review rooms</button>
                    <button type="button" disabled={recognizing} onClick={startCorrection}>Correct floor plan</button>
                    <button type="button" disabled={recognizing} onClick={()=>void recognizePlan(true)}>{recognizing ? recognitionMessage : 'Rescan plan'}</button>
                  </>}
                  {sharedKey && geometry && <a href="/vastu-consultation">Book Vastu consultation →</a>}
                </div>
              </details>
            ) : <>
            {recognitionResult && plan && <button type="button" disabled={recognizing} className="rounded-full bg-[#591660] px-5 py-3 text-white" onClick={startCorrection}>Correct floor plan</button>}
            {sharedKey && geometry && <a className="rounded-full border border-sand-beige bg-white px-4 py-2" href={designer?'/vastu-consultation':projectUrl('interior-designer',sharedKey)}>{designer?'Book Vastu consultation':'Design my home in 3D'} →</a>}
            </>}
            {correcting && recognitionResult && <CorrectPlan geometry={correcting} url={recognitionResult.previewUrl} close={()=>correct(null)} save={saveCorrection}/>}

          </div>
          <div className="min-w-0 space-y-4">
            <div className={styles.card}>
              <div>
                <div className={styles.body}>
{studioPreview && plan && (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="!mt-0">{recognizing ? 'Reading your floor plan' : 'Review your plan'}</h2>
        {recognizing && <p role="status" className="mt-2 flex items-center gap-2 text-sm text-coffee-brown"><LoaderCircle size={16} className="animate-spin"/>{recognitionMessage}</p>}
        <p className="truncate text-sm text-stone-500">{plan.name}</p>
      </div>
      <button type="button" disabled={recognizing} className="shrink-0 text-sm font-medium text-coffee-brown underline underline-offset-4"
        onClick={returnToUpload}>
        Change plan
      </button>
    </div>
    {!recognizing && <>
    <div className="h-[clamp(340px,54svh,680px)]">
      {preview ? (                  <PlanSheet key={preview.slice(-48)} url={preview} paper={paperPreview} toolbar={
                    <div className="flex gap-1">
                      {['2D plan', 'Original'].map((name, i) => (
                        <button key={name} type="button" aria-pressed={paperPreview === (i===0)}
                          onClick={()=>setPaperPreview(i===0)}
                          className={`min-h-11 rounded-full px-3 text-xs font-medium ${paperPreview === (i===0) ? 'bg-[#591660] text-white' : 'bg-[#faf6fa] text-[#591660]'}`}>
                          {name}
                        </button>
                      ))}
                    </div>
                  }/>) : <p role="status">Preparing preview…</p>}
    </div>
    <div className="flex flex-col gap-4 border-t border-sand-beige pt-4 sm:flex-row sm:items-center sm:justify-between">
      {geometry ? <>
        <p className="text-sm">{geometry.rooms.length} spaces detected</p>
        <button type="button" className="rounded-full bg-coffee-brown px-6 py-3 text-sm font-semibold text-white" onClick={()=>setActiveStep(2)}>Review rooms →</button>
      </> : <>
        <div className="text-xs leading-5 text-stone-600">
          <p>{server?'Private server detection includes measurements.':'Your plan is scanned and saved on this device.'}{plan.type==='application/pdf' && ' Only the first page is scanned.'}</p>
          <details className="mt-1">
            <summary className="cursor-pointer font-medium text-coffee-brown">Scan options</summary>
            <label className="mt-2 flex items-start gap-2"><input className="mt-1" type="checkbox" checked={server && recognitionConsent} disabled={recognizing}
              onChange={e=>{setServer(e.target.checked);setRecognitionConsent(e.target.checked)}}/>
              Upload and store my drawing on Lhasa’s private server to read measurements.
            </label>
          </details>
          {recognitionMessage && <p role="status" className="mt-1">{recognitionMessage}</p>}
        </div>
        <button type="button" disabled={recognizing || (server && !recognitionConsent)} onClick={()=>void recognizePlan()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-coffee-brown px-7 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {recognizing?<LoaderCircle size={16} className="animate-spin"/>:<Sparkles size={16}/>}
          {recognizing?'Detecting rooms…':'Retry scan'}
        </button>
      </>}
    </div>
    </>}
  </div>
)}
{review && plan && <div>
<div className="flex items-center justify-between gap-3">
<div className="min-w-0"><h2>Review your plan</h2><p className="mt-1 truncate text-sm text-stone-500">{plan.name}</p></div>
<button type="button" className="text-sm font-medium text-coffee-brown underline underline-offset-4" disabled={recognizing} onClick={()=>{
sequence.current++;setActiveStep(0);setPlan(null);clearPlacement();setRecognitionResult(null);setRecognitionMessage('');setRecognitionConsent(false);setServer(false);setError('');setAiConsent(false);
}}>Change plan</button>
</div>
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <label className="block text-xs font-medium">
                          North points to
                          <select
                            value={confirmedNorth?north:''}
                            onChange={(event) => {
                              confirmNorth(true);setNorth(event.target.value);
                              persist(assigned, event.target.value, facing);
                            }}
                            className={selectClass}
                          >
                            <option value="" disabled>Choose a side</option>
                            {['Top', 'Right', 'Bottom', 'Left'].map((direction) => (
                              <option key={direction}>{direction}</option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-xs font-medium">
                          Main entrance faces
                          <select
                            value={facing}
                            onChange={(event) => {
                              setFacing(event.target.value);
                              persist(assigned, north, event.target.value);
                            }}
                            className={selectClass}
                          >
                            <option value="">Choose a direction</option>
                            {directions.map((direction) => (
                              <option key={direction}>{direction}</option>
                            ))}
                          </select>
                        </label>
                      </div>

{geometry && preview && <details className="mt-3 text-sm text-coffee-brown"><summary className="cursor-pointer">Mark entrance on plan (optional)</summary><svg className="mx-auto max-h-[60vh] w-full cursor-crosshair" viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-label="Mark main entrance"
                        onClick={event=>{
                          const matrix=event.currentTarget.getScreenCTM();
                          if(!matrix)return;
                          const pt=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
                          const next:Pt=[pt.x/geometry.width,pt.y/geometry.height];
                          if(next.some(v=>v<0||v>1))return;
                          setPin(next);persist(assigned,north,facing,next);
                        }}>
                        <image href={preview} width={geometry.width} height={geometry.height} preserveAspectRatio="none"/>
                        {pin&&<circle cx={pin[0]*geometry.width} cy={pin[1]*geometry.height} r={geometry.width*.016} fill="#2563eb" stroke="white" strokeWidth={geometry.width*.004}/>}
                      </svg>
                      {pin&&<button type="button" className="mt-2 text-xs underline" onClick={()=>{setPin(null);persist(assigned,north,facing,null)}}>Clear entrance marker</button>}
</details>}
{!geometry && <div className="mt-5 border-t border-sand-beige pt-5">
<div className="flex flex-wrap items-center justify-between gap-3">
<h3 className="text-lg font-semibold">Room directions</h3>
<button type="button" disabled={recognizing || (server && !recognitionConsent)} onClick={()=>void recognizePlan()} className="inline-flex items-center gap-2 rounded-full border border-coffee-brown px-4 py-2 text-sm font-medium text-coffee-brown disabled:opacity-50">{recognizing?'Detecting…':'Detect rooms'}</button>
</div>
<p className="mt-2 text-xs leading-relaxed text-stone-600">Select known directions or detect rooms and check the suggestions.</p>
<label className="mt-3 flex items-start gap-2 text-xs text-stone-600"><input type="checkbox" disabled={recognizing} checked={server} onChange={e=>{setServer(e.target.checked);setRecognitionConsent(e.target.checked)}}/>Use Lhasa’s private server and store my plan there</label>
<p className="mt-1 text-xs text-stone-500">{!server && 'Detection and saving stay on this device. '}Only the first PDF page is checked.</p>
{recognitionMessage && <p role="status" className="mt-2 text-sm text-coffee-brown">{recognitionResult?'No rooms detected. Select room directions below.':recognitionMessage}</p>}
</div>}
</div>}
                  {designer && (activeStep === 2 || activeStep === 3) && geometry && geometry.rooms.some(room => room.area_px > geometry.width * geometry.height * .75 &&
                      room.polygon.some(([x,y]) => x <= 2 || y <= 2 || x >= geometry.width - 2 || y >= geometry.height - 2)) && (
                      <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
                        The scan may have mistaken the page for a room. Upload a cropped, top-down drawing or use Correct floor plan before designing.
                      </p>
                    )}
                  {(review || activeStep === 2) && geometry && recognitionResult && (
                    <RoomAllocation
                      result={recognitionResult}
                      north={north}
                      assigned={assigned}
                      onNorth={(value) => { confirmNorth(true);setNorth(value); persist(assigned,value,facing); }}
                      onChange={allocate}
                    />
                  )}
                  {(review || activeStep === 2) && !geometry && (
                    <div className="flex-1">
                      {designer && <div className={stepHeading}>
                        <span className={stepNumber}>3</span>
                        <div>
                          <h2 className="text-lg sm:text-xl">Enter room directions manually</h2>
                          <p className="mt-0.5 text-xs font-normal text-deep-espresso/55">
                            For selectable rooms on your drawing, return to Upload Plan and run detection.
                          </p>
                        </div>
                      </div>}
<div className="mt-4 grid gap-3 min-[380px]:grid-cols-2">
                        {roomFields.map((room) => (
                          <div
                            key={room.key}
                            className="min-w-0"
                          >
                            <label className="block text-xs font-semibold text-dark-walnut">
                              {room.label}
                              <select
                                aria-label={room.label}
                                value={rooms[room.key]}
                                onChange={(event) => setRooms({ ...rooms, [room.key]: event.target.value })}
                                className={selectClass}
                              >
                                <option value="">Not provided</option>
                                {directions.map((direction) => (
                                  <option key={direction}>{direction}</option>
                                ))}
                              </select>
                            </label>
                            {rooms[room.key] && rooms[room.key] !== 'Not sure' && <details className="mt-2"><summary className="cursor-pointer text-xs text-coffee-brown">Dimensions (optional)</summary>
                              <div className="mt-3 grid grid-cols-2 gap-2">
                                <label className="text-[10px] text-deep-espresso/60">
                                  Width · m
                                  <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    step="0.1"
                                    value={roomSizes[room.key].width}
                                    onChange={(event) =>
                                      setRoomSizes({
                                        ...roomSizes,
                                        [room.key]: { ...roomSizes[room.key], width: event.target.value },
                                      })
                                    }
                                    className="editorial-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs"
                                  />
                                </label>
                                <label className="text-[10px] text-deep-espresso/60">
                                  Length · m
                                  <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    step="0.1"
                                    value={roomSizes[room.key].length}
                                    onChange={(event) =>
                                      setRoomSizes({
                                        ...roomSizes,
                                        [room.key]: { ...roomSizes[room.key], length: event.target.value },
                                      })
                                    }
                                    className="editorial-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs"
                                  />
                                </label>
                              </div>
                            </details>}
                          </div>
                        ))}
                      </div>
                      
                    </div>
                  )}
                  {activeStep===3 && !designer && <VastuDashboard consultation={plan&&<VastuConsultation key={recognitionResult?.key || plan.name} enabled={checkoutEnabled} plan={plan} project={recognitionResult?.key} north={north} facing={facing} rooms={rooms} layout={geometry?layout:undefined}/>} geometry={geometry} preview={preview || ''} layout={layout} analysis={analysis} north={north} facing={facing} entrance={pin}
                    rotate={value=>{setNorth(value);persist(assigned,value,facing)}}/>}
                  {activeStep === 3 && designer && (
                    <div className="flex-1">
                      {recognitionResult?.geometry.rooms.length ? (
                        <LockedDesigner key={recognitionResult.key} result={recognitionResult} north={north} onNorth={value=>{setNorth(value);persist(assigned,value,facing)}} />
                      ) : (
                        <VastuHouseDesigner
                          rooms={modelRooms}
                          designs={interiorDesign}
                          onChange={setInteriorDesign}
                          north={north}
                          referenceImage={imageUrl || undefined}
                          referencePdf={plan?.type === 'application/pdf' ? planUrl : undefined}
                          onRoomSizeChange={(key, width, length) =>
                            setRoomSizes((previous) => ({
                              ...previous,
                              [key]: { width: String(width), length: String(length) },
                            }))
                          }
                        />
                      )}
                    </div>
                  )}
                  {activeStep === 4 && (
                    <div className="flex-1">
                      <div className={stepHeading}>
                        
                        <div>
                          <h2 className="text-lg sm:text-xl">Save your Vastu review</h2>
                          <p className="mt-0.5 text-xs font-normal text-deep-espresso/55">
                            Your contact details will be included with the report and room designs.
                          </p>
                        </div>
                      </div>
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <label className="block text-xs font-medium">
                          Your name
                          <input
                            required
                            value={client.name}
                            onChange={(event) => setClient({ ...client, name: event.target.value })}
                            className={selectClass}
                            placeholder="Full name"
                          />
                        </label>
                        <label className="block text-xs font-medium">
                          Phone number
                          <input
                            required
                            type="tel"
                            value={client.phone}
                            onChange={(event) => setClient({ ...client, phone: event.target.value })}
                            className={selectClass}
                            placeholder="10-digit phone"
                          />
                        </label>
                        <div className="sm:col-span-2">
                        <label className="block text-xs font-medium sm:col-span-2">
                          City <span className="font-normal text-deep-espresso/45">(optional)</span>
                          <input
                            value={client.city}
                            onChange={(event) => setClient({ ...client, city: event.target.value })}
                            className={selectClass}
                            placeholder="Your city"
                          />
                        </label>
                          <DetectCity value={client.city} onCity={city => setClient(prev => ({ ...prev, city }))} />
                        </div>
                      </div>
                      <div className="mt-5 rounded-2xl border border-sand-beige bg-[#fbf8f2] p-4">
                        <label className="flex items-start gap-3 text-xs leading-relaxed text-deep-espresso/70">
                          <input
                            type="checkbox"
                            checked={aiConsent}
                            onChange={(event) => setAiConsent(event.target.checked)}
                            className="mt-0.5 accent-coffee-brown"
                          />
                          <span>
                            <strong className="text-dark-walnut">Optional AI visual interpretation.</strong>{' '}
                            If selected, your floor plan is sent to OpenAI for a separate unverified draft. It
                            is not the rule-based analysis and must be checked by a Lhasa architect.
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                  {error && (
                    <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}
                  {!studioPreview && (plan || activeStep > 0) && (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-sand-beige pt-4">
                      {review ? <span/> : activeStep > 0 ? (
                        <button
                          type="button"
                          disabled={recognizing}
                          onClick={() => {
                            if (designer && activeStep === 3) return returnToUpload();
                            setActiveStep(activeStep === 3 ? 0 : steps[steps.indexOf(activeStep)-1]);
                            setError('');
                          }}
                          className="inline-flex items-center gap-2 rounded-full border border-[#d9c6b2] px-4 py-2.5 text-xs text-coffee-brown"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> {designer && activeStep === 3 ? 'Back to upload' : 'Back'}
                        </button>
                      ) : (
                        <span className="text-[10px] text-deep-espresso/45">Step 1 of {steps.length}</span>
                      )}
                      {designer && activeStep===3 ? (
                        null
                      ) : activeStep < 4 ? (
                        <button
                          type="button"
                          disabled={recognizing || (designer && !geometry)}
                          onClick={continueStep}
                          className={
                            designer && activeStep === 0 && !geometry
                              ? 'text-xs text-coffee-brown underline inline-flex items-center gap-2'
                              : 'inline-flex items-center gap-2 rounded-full bg-[#591360] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-coffee-brown'
                          }
                        >
                          {review ? "View Vastu report" : designer && activeStep===0 ? (geometry?'Assign rooms':'Detect rooms first') : activeStep === 0 && plan
                            ? geometry
                              ? 'Set directions'
                              : 'Continue manually'
                            : activeStep === 1
                              ? geometry
                                ? 'Assign rooms'
                                : 'Enter room details'
                              : activeStep === 2
                                ? designer?'Open 2D & 3D editor':'Generate Vastu report'
                                : activeStep === 3
                                  ? 'Save report (optional)'
                                  : 'Continue'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={
                            !plan ||
                            !facing ||
                            !client.name.trim() ||
                            client.phone.replace(/\D/g, '').length < 10 ||
                            saving
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-[#744323] px-5 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-dark-walnut disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {saving ? 'Saving your review…' : 'Submit design & Vastu review'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
            {!designer && activeStep === 4 && analysis.findings.length > 0 && (
              <div className="editorial-card rounded-3xl p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted-bronze">
                      Rule-based preview
                    </p>
                    <h2 className="mt-1 font-serif text-lg text-dark-walnut">What the rules suggest</h2>
                  </div>
                  <span className="rounded-full bg-[#f5eee4] px-3 py-1 text-[10px] text-coffee-brown">
                    Preliminary
                  </span>
                </div>
                <div className="my-3 rounded-2xl bg-[#f8f2e9] p-3">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <span className="text-[9px] uppercase tracking-wide text-deep-espresso/55">
                        Rule-alignment indicator
                      </span>
                      <p className="mt-1 font-serif text-3xl leading-none text-coffee-brown">
                        {analysis.score === null ? '—' : `${analysis.score}%`}
                      </p>
                    </div>
                    <p className="max-w-[180px] text-right text-[9px] leading-relaxed text-deep-espresso/55">
                      {analysis.scoreBasis}
                    </p>
                  </div>
                </div>
                {analysis.findings.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {analysis.findings.map((finding) => (
                      <li
                        key={finding.room}
                        className="rounded-xl border border-sand-beige/80 bg-white px-3 py-2.5"
                      >
                        <strong className="text-[10px] font-semibold text-dark-walnut">
                          {finding.room}
                          <span className="font-normal text-deep-espresso/50"> · {finding.direction}</span>
                        </strong>
                        <p className="mt-1 text-[10px] leading-relaxed text-deep-espresso/60">
                          {finding.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl bg-[#fbf8f2] px-3 py-3 text-[11px] text-deep-espresso/55">
                    Add room directions to see preliminary findings.
                  </p>
                )}
                {facing && (
                  <p className="mt-3 text-[10px] text-deep-espresso/60">
                    Main entrance faces <strong>{facing}</strong>. This is reported separately.
                  </p>
                )}
              </div>
            )}
          </div>
          {side && (
            <aside className="editorial-card mt-4 lg:mt-0 min-w-0 rounded-3xl p-4 sm:p-5 lg:sticky lg:top-24">
              {!review && activeStep === 0 && recognitionResult ? (
                <FloorPlanDetectionReview key={recognitionResult.key} result={recognitionResult} />
              ) : (review || activeStep === 0) && preview ? (
                <div className="h-[clamp(460px,73svh,880px)]">
                  <PlanSheet key={preview.slice(-48)} url={preview} paper={paperPreview} toolbar={
                    <div className="flex gap-1">
                      {['2D plan', 'Original'].map((name, i) => (
                        <button key={name} type="button" aria-pressed={paperPreview === (i===0)}
                          onClick={()=>setPaperPreview(i===0)}
                          className={`min-h-11 rounded-full px-3 text-xs font-medium ${paperPreview === (i===0) ? 'bg-[#591660] text-white' : 'bg-[#faf6fa] text-[#591660]'}`}>
                          {name}
                        </button>
                      ))}
                    </div>
                  }/>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="font-serif text-xl">Your drawing</h2>
                    {activeStep > 0 && (
                      <span className="flex items-center gap-2 rounded-full bg-[#f5edf7] px-3 py-2 text-xs">
                        North{' '}
                        <b
                          className="inline-block text-xl"
                          style={{ transform: 'rotate(' + northRotation + 'deg)' }}
                        >
                          ↑
                        </b>
                      </span>
                    )}
                  </div>
                  {preview && activeStep===1 && geometry ? (
                    <div>
                      <p className="mb-2 text-xs">Tap the entrance on your drawing. Confirm its outward direction separately.</p>
                      <svg className="mx-auto max-h-[60vh] w-full cursor-crosshair" viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-label="Mark main entrance"
                        onClick={event=>{
                          const matrix=event.currentTarget.getScreenCTM();
                          if(!matrix)return;
                          const pt=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
                          const next:Pt=[pt.x/geometry.width,pt.y/geometry.height];
                          if(next.some(v=>v<0||v>1))return;
                          setPin(next);persist(assigned,north,facing,next);
                        }}>
                        <image href={preview} width={geometry.width} height={geometry.height} preserveAspectRatio="none"/>
                        {pin&&<circle cx={pin[0]*geometry.width} cy={pin[1]*geometry.height} r={geometry.width*.016} fill="#2563eb" stroke="white" strokeWidth={geometry.width*.004}/>}
                      </svg>
                      {pin&&<button type="button" className="mt-2 text-xs underline" onClick={()=>{setPin(null);persist(assigned,north,facing,null)}}>Clear entrance marker</button>}
                    </div>
                  ) : preview ? (
                    <img
                      src={preview}
                      alt="Your uploaded floor plan"
                      className="max-h-[62vh] w-full rounded-xl bg-white object-contain"
                    />
                  ) : (
                    <a href={planUrl} target="_blank" rel="noreferrer">
                      Open uploaded drawing
                    </a>
                  )}
                </>
              )}
            </aside>
          )}
        </form>
      )}
      {showVisitModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#24170f]/55 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowVisitModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="visit-modal-title"
            className="relative w-full max-w-md rounded-3xl border border-[#eadfd3] bg-[#fffdfa] p-6 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={() => setShowVisitModal(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-[#725d4a] hover:bg-[#f6eee5]"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f3e8da] text-[#744323]">
              <CalendarDays className="h-5 w-5" />
            </span>
            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[.18em] text-[#9a6540]">
              No floor plan yet?
            </p>
            <h2 id="visit-modal-title" className="mt-1 font-serif text-2xl text-dark-walnut">
              Let our team measure your home
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-deep-espresso/65">
              Book an on-site visit. A Lhasa designer can measure the space and help prepare a usable floor
              plan for your Vastu review and 3D design.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <a
                href="/consultation?type=site"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#744323] px-5 py-3 text-sm font-medium text-white transition hover:bg-dark-walnut"
              >
                Schedule a site visit <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setShowVisitModal(false)}
                className="rounded-full border border-[#d9c6b2] px-5 py-3 text-sm text-coffee-brown"
              >
                I’ll upload a plan
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function ReportFindings({ report }: { report: VastuReport }) {
  const reportRooms = roomFields
    .filter((room) => report.rooms[room.key] && report.rooms[room.key] !== 'Not sure')
    .map((room) => ({
      key: room.key,
      label: room.label,
      direction: report.rooms[room.key],
      width: report.roomSizes?.[room.key]?.width || 3,
      length: report.roomSizes?.[room.key]?.length || 3,
      color: roomColors[room.key],
    }));
  return (
    <div className="mt-8 space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-warm-ivory p-5">
          <p className="text-xs uppercase tracking-wide text-deep-espresso/55">
            Rule-based alignment indicator · preliminary
          </p>
          <p className="font-serif text-5xl text-coffee-brown mt-2">
            {report.score === null ? '—' : `${report.score}%`}
          </p>
          <p className="text-sm mt-2">{report.scoreBasis}</p>
          <p className="text-xs mt-3">
            Entrance: {report.entrance} · north is {report.north} on plan.
          </p>
        </div>
        <div>
          <h3 className="font-serif text-xl">Rule-based zone findings</h3>
          <ul className="mt-3 space-y-3">
            {report.findings.map((finding) => (
              <li key={finding.room} className="rounded-lg border border-sand-beige bg-white p-3">
                <strong className="text-sm">
                  {finding.room} · {finding.direction}
                </strong>
                <p className="text-xs mt-1 text-deep-espresso/65">{finding.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {report.interiorDesign?.housePlan && (
        <div className="editorial-card rounded-2xl p-4 sm:p-5">
          <h3 className="mb-3 font-medium">Your editable floor plan and 3D home</h3>
          <VastuHouseDesigner
            rooms={reportRooms}
            designs={report.interiorDesign}
            onChange={() => undefined}
            north={report.north}
          />
          <p className="mt-2 text-[10px] text-deep-espresso/55">
            This interactive copy is for viewing and exploring the submitted design. It does not edit your
            original uploaded drawing.
          </p>
        </div>
      )}
      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
          Separate AI visual interpretation · unverified draft
        </p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-dark-walnut">
          {report.aiInterpretation?.text ||
            report.aiInterpretationError ||
            'Not requested for this report. No AI interpretation was run.'}
        </p>
        {report.aiInterpretation && (
          <p className="mt-3 text-[11px] text-dark-walnut/60">
            Generated {new Date(report.aiInterpretation.createdAt).toLocaleString()}. It does not affect the
            rule-based indicator and requires architect verification.
          </p>
        )}
      </div>
    </div>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Could not read the uploaded plan.'));
    reader.onerror = () => reject(new Error('Could not read the uploaded plan.'));
    reader.readAsDataURL(file);
  });
}
