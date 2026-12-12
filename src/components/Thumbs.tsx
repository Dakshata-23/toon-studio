import { useEffect, useRef } from 'react';
import type { CharacterDef, Project } from '../types';
import { drawCharacter } from '../engine/character';
import { computeFrame, drawFrame } from '../engine/render';
import { H, W, loadImage } from '../engine/backgrounds';

export function CharacterThumb({ ch, size = 64, full }: { ch: CharacterDef; size?: number; full?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all((ch.items ?? []).map((i) => loadImage(i.assetId))).then(() => {
    const c = ref.current;
    if (cancelled || !c) return;
    const ctx = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr; c.height = size * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    // full: whole body; otherwise a head-and-shoulders crop
    const s = (size * dpr) / (full ? 440 : 230);
    ctx.translate((size * dpr) / 2, size * dpr * (full ? 0.97 : 1.85));
    ctx.scale(s, s);
    drawCharacter(ctx, ch, { expression: 'happy', pose: 'idle', prevPose: 'idle', poseBlend: 1, mouth: 0, talking: false, blink: false }, 0, 0);
    });
    return () => { cancelled = true; };
  }, [ch, size, full]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="char-thumb" />;
}

export function SceneThumb({ project, sceneIndex }: { project: Project; sceneIndex: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = project.scenes[sceneIndex];
  useEffect(() => {
    let cancelled = false;
    const key = scene?.customImageId ?? scene?.imageUrl;
    // Wait for photo backgrounds so the thumbnail isn't drawn with the placeholder
    (scene?.background === 'custom' && key ? loadImage(key) : Promise.resolve()).then(() => {
      const c = ref.current;
      if (cancelled || !c) return;
      const ctx = c.getContext('2d')!;
      ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
      const f = computeFrame(project, null, 0, sceneIndex);
      if (f) drawFrame(ctx, f, 0, { subtitles: false });
    });
    return () => { cancelled = true; };
  }, [scene, project.characters, project, sceneIndex]);
  return <canvas ref={ref} width={192} height={108} className="scene-thumb" />;
}
