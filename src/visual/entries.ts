/** 画面の絵で共有する小さな関数（内容データから場面・カレンダーの印を引く）。 */
import { CONTENT } from '@/content';
import type { RoleView } from '@/engine/projection';
import type { Role, Stage } from '@/schemas/content';
import type { CalendarMark } from './Widgets';

export const ROLE_HEX: Record<Role, string> = { child: '#d9734e', caregiver: '#2f8a83', supporter: '#4a5bb0' };

/** 記録の一件に対応する場面の絵（選択ごとの場面があればそれを使う）。 */
export function stageOfEntry(event: string, choice: string | null): Stage | undefined {
  const ev = CONTENT.events[event];
  if (!ev) return undefined;
  return ev.choices.find((c) => c.id === choice)?.stage ?? ev.stage;
}

/** 自分の視点で出来事のあった日（夏のカレンダー用）。 */
export function calendarMarks(view: RoleView): CalendarMark[] {
  return view.log.map((e) => {
    const ev = CONTENT.events[e.event];
    return { day: e.day, label: ev?.title ?? '', strong: ev?.tags.includes('turning') };
  });
}

/** 締切の日（作品の初期予約に deadline があれば）。作品を切り替えるので、毎回引く。 */
export function deadlineDay(): number | undefined {
  return CONTENT.scenario.initial_events.find((x) => x.event === 'deadline')?.day;
}

