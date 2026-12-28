'use client';
import { useRef, useState, type ReactNode } from 'react';
import { UsersRound, CloudUpload, FolderOpen, Upload, X } from 'lucide-react';
import s from './PlanUpload.module.css';

async function sampleDrawing() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 820;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 1080, 820);
  ctx.fillStyle = '#222';
  ctx.lineWidth = 14;
  ctx.strokeRect(40, 40, 1000, 740);
  ctx.lineWidth = 10;
  for (const [x, y, endX, endY] of [
    [440, 40, 440, 290],
    [440, 380, 440, 480],
    [40, 410, 440, 410],
    [440, 570, 440, 780],
    [440, 480, 600, 480],
    [690, 480, 1040, 480],
    [770, 480, 770, 780],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  ctx.font = '24px "Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Bedroom', 240, 220);
  ctx.fillText('Bedroom', 240, 600);
  ctx.fillText('Living room', 740, 245);
  ctx.fillText('Kitchen', 605, 630);
  ctx.fillText('Bathroom', 900, 630);
  ctx.clearRect(792, 468, 84, 24);
  ctx.fillStyle = 'white';
  ctx.fillRect(792, 468, 84, 24);
  ctx.fillRect(1028, 310, 24, 100);
  const data = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', .98));
  if (!data) throw Error();
  return new File([data], 'Sample apartment.jpg', { type: 'image/jpeg' });
}

export default function PlanUpload({
  designer,
  adminTools,
  consultation,
  choose,
  count,
  projects,
  error,
  extras,
  busy,
}: {
  designer: boolean;
  adminTools: boolean;
  consultation?: ReactNode;
  choose: (file?: File) => Promise<void>;
  count: number;
  projects: ReactNode;
  error: string;
  extras: ReactNode;
  busy: boolean;
}) {
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [over, hover] = useState(false),
    [failed, fail] = useState(false);
  const sample = (
    <button
      type="button"
      disabled={busy}
      className={s.sample}
      onClick={async () => {
        try {
          fail(false);
          await choose(await sampleDrawing());
        } catch {
          fail(true);
        }
      }}
    >
      Try a sample plan
    </button>
  );
  return (
    <div className={s.vastu}>
      <div className={s.stage}>
        <div className={s.content}>
          <div className={s.intro}>
            <span>{designer ? 'Design Studio' : 'Vastu Consultation'}</span>
            <h1>
              {designer ? (
                <>
                  Design your home <em>in 3D</em>
                </>
              ) : (
                <>
                  Check your home’s <em>Vastu</em>
                </>
              )}
            </h1>
            <p>
              {designer ? (
                <>
                  Upload a floor plan to open your 2D and 3D design.
                  <br />
                  We’ll read room names and estimate sizes on this device.
                </>
              ) : (
                <>
                  Upload your floor plan and discover
                  <br /> Vastu insights in seconds.
                </>
              )}
            </p>
          </div>
          <div className={s.panel}>
            <div
              id="vastu-plan-upload"
              className={s.drop}
              data-over={over}
              onDragOver={(e) => {
                e.preventDefault();
                hover(true);
              }}
              onDragLeave={() => hover(false)}
              onDrop={(e) => {
                e.preventDefault();
                hover(false);
                fail(false);
                if (!busy) void choose(e.dataTransfer.files[0]);
              }}
            >
              <div className={s.action}>
                <span className={s.cloud}>
                  <CloudUpload size={23} />
                </span>
                <h2>
                  Drop your <em>floor plan</em> here
                </h2>
                <p>or browse files from your device</p>
                <input
                  hidden
                  ref={input}
                  type="file"
                  accept="image/jpeg,image/webp,application/pdf"
                  onChange={(e) => {
                    fail(false);
                    void choose(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  className={s.upload}
                  onClick={() => input.current?.click()}
                >
                  <Upload size={16} /> Choose File
                </button>

                <div className={s.types}>
                  <span>PDF</span>
                  <span>JPG</span>
                  <span>WebP</span>
                  <i />
                  <span>Max 10 MB</span>
                </div>
              </div>
            </div>
            {(error || failed) && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {failed ? 'Could not open the sample. Please try again.' : error}
              </p>
            )}
            {busy && <p role="status">Reading your plan…</p>}
          </div>
        </div>
        {designer && adminTools && (
          <div className={s.consult}>
            <span>
              <FolderOpen size={30} strokeWidth={1.4} />
              {sample}
            </span>
            <button type="button" onClick={() => dialog.current?.showModal()}>
              Saved Projects ({count})
            </button>
          </div>
        )}
        {consultation && (
          <div className={s.consult}>
            <span>
              <UsersRound size={34} strokeWidth={1.35} />
              Prefer to speak to an expert?
            </span>
            {consultation}
          </div>
        )}
      </div>

      {adminTools && <dialog ref={dialog} className={s.dialog} aria-label="Saved projects" data-lenis-prevent="">
        <div className="flex items-center justify-between">
          <strong>Saved projects on this device</strong>
          <button type="button" aria-label="Close saved projects" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <a href="/my-projects" className="text-sm underline">
          Manage all projects
        </a>
        {count === 0 ? <p className="mt-4 text-sm">No saved projects on this device yet.</p> : projects}
        {error && <p role="alert">{error}</p>} {designer && extras}
      </dialog>}
    </div>
  );
}
