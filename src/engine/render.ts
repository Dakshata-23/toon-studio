import type { Actor, CharacterDef, Expression, LineEffect, Pose, Project, Scene } from '../types';
import { drawFx } from './fx';
import { drawCard, drawClue } from './card';
import { stripTags } from './eleven';
import { drawCharacter, easeInOut, type PoseState, CHARACTER_HEIGHT } from './character';
import { drawBackground, GROUND_Y, H, W } from './backgrounds';
import { ENV_RATE } from './audio';
import { ENTER_DUR, EXIT_DUR, segmentAt, type Segment, type Timeline } from './timeline';

export interface ActorFrame {
  actor: Actor;
  ch: CharacterDef;
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  visible: boolean;
  alpha: number;
  state: PoseState;
  phase: number;
}

export interface Camera { zoom: number; cx: number; cy: number }

export interface Frame {
  scene: Scene;
  sceneIndex: number;
  segment?: Segment;
  actors: ActorFrame[];
  camera: Camera;
  subtitle?: { name: string; text: string };
  effect?: LineEffect;
  lt: number; // seconds into the current line
  fade: number; // 0..1 black overlay for scene transitions
  st: number; // seconds into the current scene
}

const WIDE: Camera = { zoom: 1, cx: W / 2, cy: H / 2 };
const POSE_BLEND = 0.3;
const CAM_BLEND = 0.45;

function phaseOf(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 1000;
  return h / 159;
}

function blinkAt(t: number, phase: number) {
  const period = 3.2 + (phase % 1.5);
  return (t + phase) % period < 0.12;
}

function speakerCamera(af: ActorFrame | undefined, zoom = 1.6): Camera {
  if (!af || !af.visible) return WIDE;
  const cx = Math.max(W / 2 / zoom, Math.min(W - W / 2 / zoom, af.x));
  const cy = Math.max(H / 2 / zoom, Math.min(H - H / 2 / zoom, af.y - 250 * af.scale));
  return { zoom, cx, cy };
}

function lerpCam(a: Camera, b: Camera, k: number): Camera {
  return { zoom: a.zoom + (b.zoom - a.zoom) * k, cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k };
}

// layoutScene: show that scene's resting layout with every actor visible (for editing)
// live: mouth state of a browser-voice line that is being spoken right now
export function computeFrame(p: Project, tl: Timeline | null, t: number, layoutScene?: number, live?: { talking: boolean; mouth: number }): Frame | null {
  const layout = layoutScene !== undefined;
  const seg = tl && !layout ? segmentAt(tl, t) : undefined;
  const sceneIndex = layoutScene ?? seg?.sceneIndex ?? 0;
  const scene = p.scenes[sceneIndex];
  if (!scene) return null;
  const lt = seg && seg.sceneIndex === sceneIndex ? t - seg.start : 0;
  const curLine = seg && seg.sceneIndex === sceneIndex ? seg.lineIndex : -1;

  const frames: ActorFrame[] = [];
  for (const actor of scene.actors) {
    const ch = p.characters.find((c) => c.id === actor.characterId);
    if (!ch) continue;
    const phase = phaseOf(actor.id);
    const firstMotion = scene.lines.find((l) => l.actorId === actor.id && l.motion !== 'none' && l.motion !== 'jump' && l.motion !== 'shake');
    let visible = layout || !(firstMotion && (firstMotion.motion === 'enterLeft' || firstMotion.motion === 'enterRight' || firstMotion.motion === 'appear'));
    let alpha = 1;
    let expression: Expression = 'neutral';
    let pose: Pose = 'idle', prevPose: Pose = 'idle';
    let facing = actor.facing;
    let poseBlend = 1;
    let x = actor.x * W, y = GROUND_Y;
    let mouth = 0, talking = false;

    for (let li = 0; li <= curLine; li++) {
      const line = scene.lines[li];
      if (line.actorId !== actor.id) continue;
      const current = li === curLine;
      prevPose = pose;
      expression = line.expression;
      pose = line.pose;
      if (current) poseBlend = Math.min(1, lt / POSE_BLEND);
      const m = line.motion;
      if (m === 'turn') facing = current && lt < 0.15 ? facing : (facing === 1 ? -1 : 1);
      if (m === 'enterLeft' || m === 'enterRight') {
        visible = true;
        if (current && lt < ENTER_DUR) {
          const k = easeInOut(lt / ENTER_DUR);
          const from = m === 'enterLeft' ? -150 : W + 150;
          x = from + (x - from) * k;
          y -= Math.abs(Math.sin(lt * 14)) * 10;
        }
      }
      if (m === 'appear') {
        visible = true;
        alpha = current ? Math.min(1, lt / 0.12) : 1;
      }
      if (m === 'vanish') {
        if (!current) visible = false;
        else if (lt >= seg!.exitStart) alpha = Math.max(0, 1 - (lt - seg!.exitStart) / 0.6);
      }
      if (m === 'exitLeft' || m === 'exitRight') {
        const seg2 = current ? seg! : undefined;
        if (!current) visible = false;
        else if (lt >= seg2!.exitStart) {
          const k = easeInOut((lt - seg2!.exitStart) / EXIT_DUR);
          const to = m === 'exitLeft' ? -200 : W + 200;
          x = x + (to - x) * k;
          y -= Math.abs(Math.sin(lt * 14)) * 10;
          facing = m === 'exitLeft' ? -1 : 1;
        }
      }
      if (current && m === 'jump' && lt < 0.7) y -= Math.sin((lt / 0.7) * Math.PI) * 90;
      if (current && m === 'shake' && lt < 0.8) x += Math.sin(lt * 45) * 10 * (1 - lt / 0.8);
      if (current && seg?.tts && live) {
        talking = live.talking;
        mouth = live.mouth;
      } else if (current && seg?.env) {
        const st = lt - seg.speechStart;
        if (st >= 0 && st < seg.speechDur) {
          talking = true;
          mouth = seg.env[Math.min(seg.env.length - 1, Math.floor(st * ENV_RATE))] ?? 0;
        }
      }
    }
    frames.push({
      actor, ch, x, y, facing, scale: actor.scale * (ch.size ?? 1), visible, alpha: layout ? 1 : alpha, phase,
      state: { expression, pose, prevPose, poseBlend, mouth, talking, blink: blinkAt(t, phase) },
    });
  }

  let camera = WIDE;
  let subtitle: Frame['subtitle'];
  if (curLine >= 0) {
    const line = scene.lines[curLine];
    const speaker = frames.find((f) => f.actor.id === line.actorId);
    const shown = stripTags(line.text);
    if (shown && speaker) subtitle = { name: speaker.ch.name, text: shown };
    if (scene.camera === 'speaker') {
      const target = speakerCamera(speaker);
      const prev = curLine > 0 ? speakerCamera(frames.find((f) => f.actor.id === scene.lines[curLine - 1].actorId)) : target;
      camera = lerpCam(prev, target, easeInOut(lt / CAM_BLEND));
    }
    if (line.effect === 'zoom' && speaker) {
      const close = speakerCamera(speaker, 2.1);
      camera = lerpCam(camera, close, easeInOut(lt / 0.25));
    }
  }
  let fade = 0;
  if (tl && !layout && p.transitions) {
    const s0 = tl.sceneStarts[sceneIndex] ?? 0, s1 = tl.sceneStarts[sceneIndex + 1] ?? tl.total;
    const edge = Math.min(t - s0, s1 - t);
    fade = Math.max(0, Math.min(1, 1 - edge / 0.6));
  }
  const effect = curLine >= 0 ? scene.lines[curLine].effect : undefined;
  const st = tl && !layout ? t - (tl.sceneStarts[sceneIndex] ?? 0) : 1.5;
  return { scene, sceneIndex, segment: seg, actors: frames, camera, subtitle, effect, lt, fade, st };
}

export function drawFrame(ctx: CanvasRenderingContext2D, f: Frame, t: number, opts: { subtitles: boolean; selectedActorId?: string }) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  const { zoom, cx, cy } = f.camera;
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
  drawBackground(ctx, f.scene.background, f.scene.customImageId ?? f.scene.imageUrl, f.scene.imageFit);
  if (f.scene.clue) drawClue(ctx, f.scene.clue);
  for (const a of f.actors) {
    if (!a.visible) continue;
    ctx.save();
    ctx.globalAlpha = a.alpha;
    ctx.translate(a.x, a.y);
    ctx.scale(a.facing * a.scale, a.scale);
    drawCharacter(ctx, a.ch, a.state, t, a.phase);
    ctx.restore();
    if (opts.selectedActorId === a.actor.id) {
      ctx.strokeStyle = '#7c5cff';
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3;
      const h = CHARACTER_HEIGHT * a.scale, w = 180 * a.scale;
      ctx.strokeRect(a.x - w / 2, a.y - h, w, h + 10);
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  drawFx(ctx, f.scene.fx, t, f.effect, f.lt, f.fade);
  if (f.scene.card) drawCard(ctx, f.scene.card, f.st, t, 1 - f.fade);
  if (opts.subtitles && f.subtitle && f.fade < 0.9) drawSubtitle(ctx, f.subtitle.name, f.subtitle.text);
}

function drawSubtitle(ctx: CanvasRenderingContext2D, name: string, text: string) {
  ctx.save();
  ctx.font = '600 30px system-ui, sans-serif';
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width > 1000 && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(-3);
  const boxH = 34 + shown.length * 38;
  const y = H - boxH - 18;
  ctx.fillStyle = 'rgba(20,16,32,0.72)';
  ctx.beginPath(); ctx.roundRect(100, y, W - 200, boxH, 18); ctx.fill();
  ctx.fillStyle = '#ffd25e';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(name, 124, y + 28);
  ctx.fillStyle = '#fff';
  ctx.font = '600 30px system-ui, sans-serif';
  shown.forEach((l, i) => ctx.fillText(l, 124, y + 64 + i * 38));
  ctx.restore();
}

export function stageToWorld(cam: Camera, sx: number, sy: number) {
  return { x: (sx - W / 2) / cam.zoom + cam.cx, y: (sy - H / 2) / cam.zoom + cam.cy };
}

export function hitActor(f: Frame, wx: number, wy: number): ActorFrame | undefined {
  for (let i = f.actors.length - 1; i >= 0; i--) {
    const a = f.actors[i];
    if (!a.visible) continue;
    const h = CHARACTER_HEIGHT * a.scale, w = 180 * a.scale;
    if (wx >= a.x - w / 2 && wx <= a.x + w / 2 && wy >= a.y - h && wy <= a.y + 10) return a;
  }
  return undefined;
}
