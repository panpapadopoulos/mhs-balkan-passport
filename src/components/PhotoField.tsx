import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { compressPhoto, deletePhotoBlob, loadPhotoBlob, savePhotoBlob } from '../lib/photo';
import { usePassport } from '../state/store';

export function PhotoField({ error }: { error?: string }) {
  const { state, dispatch, backend } = usePassport();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let revoked: string | null = null;
    let alive = true;
    if (state.photo) {
      loadPhotoBlob()
        .then((blob) => {
          if (!alive) return;
          if (!blob) {
            setProblem('The saved photo was cleared by this browser. Please add it again.');
            dispatch({ type: 'setPhoto', photo: null });
            return;
          }
          revoked = URL.createObjectURL(blob);
          setUrl(revoked);
        })
        .catch(() => alive && setProblem('Could not open the saved photo on this phone.'));
    } else {
      setUrl(null);
    }
    return () => {
      alive = false;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [state.photo, dispatch]);

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      const { blob, width, height } = await compressPhoto(file);
      await savePhotoBlob(blob);
      dispatch({ type: 'setPhoto', photo: { bytes: blob.size, width, height, savedAt: new Date().toISOString() } });
    } catch (e) {
      setProblem((e as Error).message || 'That photo could not be saved.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const onRemove = async () => {
    try {
      await deletePhotoBlob();
    } catch {
      /* already gone */
    }
    dispatch({ type: 'setPhoto', photo: null });
  };

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        id="team-photo-input"
        onChange={(e) => void onPick(e.target.files?.[0])}
        aria-describedby="team-photo-note"
      />
      {url ? (
        <figure className="overflow-hidden rounded-xl border border-paper-line bg-white p-2 pb-3 shadow-[0_10px_20px_-14px_rgb(8_22_41/0.6)]">
          <img src={url} alt="Your group photo" className="max-h-[360px] w-full rounded-md object-contain" />
          <figcaption className="mt-3 flex flex-wrap gap-2">
            <label htmlFor="team-photo-input" className="btn btn-ghost min-h-[44px] flex-1 px-4 text-[15px]">
              <ImagePlus size={18} /> Replace
            </label>
            <button type="button" className="btn btn-ghost min-h-[44px] px-4 text-[15px] text-red" onClick={() => void onRemove()}>
              <Trash2 size={18} /> Remove
            </button>
          </figcaption>
        </figure>
      ) : (
        <label
          htmlFor="team-photo-input"
          className={`flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors ${
            error ? 'border-red' : 'border-paper-line hover:border-gold'
          }`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              input.current?.click();
            }
          }}
        >
          <Camera size={30} className="text-navy" />
          <span className="font-semibold">{busy ? 'Preparing photo…' : 'Add your group photo'}</span>
          <span className="text-[14px] text-ink-soft">Take a new one or choose from your photos</span>
        </label>
      )}
      {(problem || error) && <p className="mt-2 text-[14.5px] font-medium text-red">{problem ?? error}</p>}
      <p id="team-photo-note" className="mt-2 text-[13.5px] leading-snug text-ink-soft">
        {backend
          ? 'The photo is shrunk on this phone and sent privately to the sponsors. It is never posted publicly.'
          : 'The photo stays on this phone. Show it to a sponsor at regroup.'}
      </p>
    </div>
  );
}
