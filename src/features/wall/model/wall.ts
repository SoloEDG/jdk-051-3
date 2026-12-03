import { cellAt } from '../../../shared/geometry';
import type { Expedition, Point, WallWetness } from '../../../shared/types';
import { tideHeight } from '../../tide';

/** 北墙三段：都在第 2 行（y=2），每段两格砌体，段与段之间隔着一格滩沙（沙坎哨位）。 */
export interface WallSegmentSpec {
  id: 1 | 2 | 3;
  name: string;
  /** 该段真正的砌体缝格（干燥标准宽度），真值全部是砌体。 */
  joints: Point[];
  /**
   * 湿拍时水膜让缝看起来宽出的那一格。
   * 它的真值是段间滩沙（沙坎），只有在湿段底片里才会被误读成缝，拼接校正时必须剔除。
   */
  inflated: Point;
}

export const WALL_Y = 2;

export const WALL_SEGMENTS: WallSegmentSpec[] = [
  {
    id: 1,
    name: '西段',
    joints: [
      { x: 2, y: WALL_Y },
      { x: 3, y: WALL_Y },
    ],
    inflated: { x: 4, y: WALL_Y },
  },
  {
    id: 2,
    name: '中段',
    joints: [
      { x: 5, y: WALL_Y },
      { x: 6, y: WALL_Y },
    ],
    inflated: { x: 7, y: WALL_Y },
  },
  {
    id: 3,
    name: '东段',
    joints: [
      { x: 8, y: WALL_Y },
      { x: 9, y: WALL_Y },
    ],
    inflated: { x: 10, y: WALL_Y },
  },
];

export function segmentSpec(id: number): WallSegmentSpec | undefined {
  return WALL_SEGMENTS.find(segment => segment.id === id);
}

/** 墙面湿干：只有最大干出（潮高 0）时水膜退净，其余潮位墙面仍在滴水，按湿算。 */
export function wallWetnessAt(height: number): WallWetness {
  return height <= 0 ? 'dry' : 'wet';
}

/** 拍摄窗口：退潮中且墙面已出露（潮高不超过 2 格），或最大干出；涨潮一律不能拍。 */
export function isShootWindow(tick: number): boolean {
  const height = tideHeight(tick);
  if (height > 2) return false;
  return tideHeight(tick + 1) <= height;
}

/** 站位要求：站在该段任一缝格四邻、且踩在可站立的格子上。 */
export function isNearSegment(doc: Expedition, segment: WallSegmentSpec): boolean {
  const stand = cellAt(doc, doc.player.x, doc.player.y);
  if (!stand || !stand.revealed) return false;
  return segment.joints.some(
    joint => Math.abs(joint.x - doc.player.x) + Math.abs(joint.y - doc.player.y) === 1,
  );
}

export function shotForSegment(doc: Expedition, id: number) {
  return doc.wallShots.find(shot => shot.segment === id);
}
