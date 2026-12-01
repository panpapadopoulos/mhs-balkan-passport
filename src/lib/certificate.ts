import { asset } from './asset';
/** Draws the Official Balkan Explorer certificate to a canvas and returns a PNG blob. */

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, maxWidth: number): void {
  let px = start;
  ctx.font = font(px);
  while (ctx.measureText(text).width > maxWidth && px > 20) {
    px -= 2;
    ctx.font = font(px);
  }
}

export async function renderCertificate(opts: { student: string; group: string; date: string; points?: number | null }): Promise<Blob> {
  const W = 1600;
  const H = 1130;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  await document.fonts?.ready;
  await Promise.all([
    document.fonts?.load('700 40px Cinzel'),
    document.fonts?.load('600 40px "Commissioner Variable"'),
  ]).catch(() => undefined);

  // paper
  const g = ctx.createRadialGradient(W / 2, H * 0.3, 100, W / 2, H / 2, W * 0.75);
  g.addColorStop(0, '#fcf9f2');
  g.addColorStop(1, '#efe6d4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // guilloché waves
  ctx.strokeStyle = 'rgba(198,166,103,0.18)';
  ctx.lineWidth = 1;
  for (let k = 0; k < 26; k++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = 70 + k * 40 + Math.sin(x / 70 + k * 0.6) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // borders
  ctx.strokeStyle = '#10233f';
  ctx.lineWidth = 14;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.strokeStyle = '#c6a667';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 58, W - 116, H - 116);
  ctx.lineWidth = 1;
  ctx.strokeRect(68, 68, W - 136, H - 136);

  const crestUrl = asset('brand/crest.png');
  try {
    const crest = await loadImg(crestUrl);
    ctx.drawImage(crest, W / 2 - 95, 100, 190, 190);
  } catch {
    /* crest optional */
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a5e24';
  ctx.font = '600 26px "Commissioner Variable", sans-serif';
  ctx.fillText('MUNSTER HIGH SCHOOL · BALKAN CULTURE CLUB', W / 2, 340);

  ctx.fillStyle = '#10233f';
  ctx.font = '700 76px Cinzel, serif';
  ctx.fillText('OFFICIAL BALKAN EXPLORER', W / 2, 440);

  ctx.fillStyle = '#a82d35';
  ctx.font = '700 32px Cinzel, serif';
  ctx.fillText('CHICAGO CHRISTMAS EDITION 2026', W / 2, 500);

  ctx.fillStyle = '#4a5872';
  ctx.font = '400 28px "Commissioner Variable", sans-serif';
  ctx.fillText('This certifies that', W / 2, 590);

  ctx.fillStyle = '#10233f';
  fitText(ctx, opts.student, (px) => `700 ${px}px Cinzel, serif`, 84, W - 320);
  ctx.fillText(opts.student, W / 2, 690);

  ctx.strokeStyle = '#c6a667';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 360, 718);
  ctx.lineTo(W / 2 + 360, 718);
  ctx.stroke();

  ctx.fillStyle = '#4a5872';
  const groupLine = `of the group ${opts.group}`;
  fitText(ctx, groupLine, (px) => `500 ${px}px "Commissioner Variable", sans-serif`, 28, W - 360);
  ctx.fillText(groupLine, W / 2, 765);

  ctx.fillStyle = '#10233f';
  ctx.font = '400 28px "Commissioner Variable", sans-serif';
  ctx.fillText('completed all nine challenges of the Balkan Passport Challenge,', W / 2, 835);
  ctx.fillText('exploring Greek, Serbian and Balkan traditions in Chicago.', W / 2, 875);

  ctx.font = '600 26px "Commissioner Variable", sans-serif';
  ctx.fillStyle = '#7a5e24';
  ctx.fillText(`Completed ${opts.date}${opts.points != null ? ` · ${opts.points} approved points` : ''}`, W / 2, 965);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'));
}
