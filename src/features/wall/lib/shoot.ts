import type { Expedition, WallShot } from '../../../shared/types';
import { tideHeight } from '../../tide';
import { isNearSegment, isShootWindow, segmentSpec, shotForSegment, wallWetnessAt } from '../model/wall';
import { finalizeWallSurvey } from './stitch';

/** 缝图指向的下一处勘探点（东厢）；若它被湿膜误读规则污染，拼接时会被沙坎拦截改指。 */
export const NEXT_SURVEY_CANDIDATE = { x: 8, y: 3 } as const;

export interface ShootResult {
  doc: Expedition;
  shot: WallShot | null;
  stitched: boolean;
  error: string;
}

export function shootWallSegment(doc: Expedition, segmentId: number): ShootResult {
  const segment = segmentSpec(segmentId);
  if (!segment) return { doc, shot: null, stitched: false, error: '北墙没有这一段。' };
  if (!isShootWindow(doc.tick)) {
    return { doc, shot: null, stitched: false, error: '涨潮窗口不能拍：要么墙还没过水，要么潮水正在回来。' };
  }
  if (!isNearSegment(doc, segment)) {
    return { doc, shot: null, stitched: false, error: `要站到${segment.name}贴墙的邻格才能拍。` };
  }
  if (shotForSegment(doc, segmentId)) {
    return { doc, shot: null, stitched: false, error: `${segment.name}已经入档，一段只拍一张。` };
  }

  const height = tideHeight(doc.tick);
  const shot: WallShot = {
    segment: segment.id,
    tick: doc.tick,
    height,
    wetness: wallWetnessAt(height),
  };
  const wallShots = [...doc.wallShots, shot];
  let next: Expedition = { ...doc, wallShots };

  const stitched = wallShots.length === 3;
  if (stitched) next = finalizeWallSurvey(next, { ...NEXT_SURVEY_CANDIDATE });
  return { doc: next, shot, stitched, error: '' };
}
