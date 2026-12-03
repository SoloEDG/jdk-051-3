import type { Expedition } from '../../../shared/types';
import { isNearSegment, isShootWindow, WALL_SEGMENTS, wallWetnessAt } from '../model/wall';
import { isWetBiasPoint, stitchWall, wetBiasCells } from '../lib/stitch';
import { tideHeight } from '../../tide';

interface Props {
  doc: Expedition;
  onShoot: (segmentId: number) => void;
}

export function WallPanel({ doc, onShoot }: Props) {
  const windowOpen = isShootWindow(doc.tick);
  const joints = stitchWall(doc);
  const bias = wetBiasCells(doc);
  const stitched = doc.wallStitched;
  const target = doc.cells.find(cell => cell.target);

  function blockReason(segmentId: number): string {
    const segment = WALL_SEGMENTS.find(item => item.id === segmentId);
    if (!segment) return '';
    if (doc.wallShots.some(shot => shot.segment === segmentId)) return '已入档';
    if (!windowOpen) return '涨潮窗口不能拍';
    if (!isNearSegment(doc, segment)) return '没站到贴墙邻格';
    return '';
  }

  return (
    <section className="panel wall-panel">
      <header>
        <h2>北墙砌缝图</h2>
        <p>退潮窗口分三段拍摄，再接成一张可改图的缝图。墙面湿拍时水膜会让缝宽出一格，拼接按干缝标准剔除。</p>
      </header>

      <p className="hint">
        此刻潮高 {tideHeight(doc.tick)} 格 · 墙面按{wallWetnessAt(tideHeight(doc.tick)) === 'wet' ? '湿（滴水，缝会偏宽一格）' : '干（水膜退净）'}计 ·
        {windowOpen ? '拍摄窗口开着。' : '拍摄窗口关闭，等下一次退潮。'}
      </p>

      <ul className="wall-segments">
        {WALL_SEGMENTS.map(segment => {
          const shot = doc.wallShots.find(item => item.segment === segment.id);
          const blocked = blockReason(segment.id);
          return (
            <li key={segment.id} className={shot ? 'shot' : ''}>
              <div>
                <b>{segment.id} 段 · {segment.name}</b>
                <small>
                  缝格 {segment.joints.map(point => `${point.x},${point.y}`).join(' / ')}
                  {' '}· 湿膜虚缝 {segment.inflated.x},{segment.inflated.y}（沙坎）
                </small>
                {shot ? (
                  <small className="meta">
                    潮时 {shot.tick + 1} 拍 · 潮高 {shot.height} 格 · {shot.wetness === 'wet' ? '墙面湿' : '墙面干'}
                  </small>
                ) : (
                  <small className="meta muted">未拍{blocked ? ` · ${blocked}` : ''}</small>
                )}
              </div>
              <button type="button" disabled={Boolean(blocked)} onClick={() => onShoot(segment.id)}>
                {shot ? '已拍' : '按下快门'}
              </button>
            </li>
          );
        })}
      </ul>

      {bias.length > 0 && (
        <p className="hint warn">
          湿膜校正：剔除 {bias.map(point => `${point.x},${point.y}`).join('、')} 格被水膜虚增的沙坎缝，不计入缝图。
        </p>
      )}

      {stitched && (
        <>
          <h3>缝图溯源（{joints.length} 条缝）</h3>
          <ul className="wall-joints">
            {joints.map(joint => (
              <li key={`${joint.x},${joint.y}`}>
                <b>缝 {joint.x},{joint.y}</b>
                <small>
                  来自 {joint.segment} 段 · 第 {joint.tick + 1} 拍快门 · 潮高 {joint.height} 格 ·
                  {joint.wetness === 'wet' ? '湿墙（已按干缝校正）' : '干墙直读'}
                </small>
              </li>
            ))}
          </ul>
          <p className="hint">
            下一处勘探点已点亮：
            {target ? ` ${target.x},${target.y}（${isWetBiasPoint(doc, target) ? '仍在沙坎上，异常' : '不在沙坎上，可去'}）` : '未定'}。
          </p>
        </>
      )}
    </section>
  );
}
