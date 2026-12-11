import { CONTENT } from '@/content';
import type { ProjectedLogEntry } from '@/engine/projection';
import type { Role } from '@/schemas/content';

const participation = '参加してみたいと思ったとき、費用や移動について、だれと相談できるだろう？';

const prompts: Record<string, string> = {
  poster: participation,
  discover: participation,
  supporter_training: '相談を受ける人は、子どもの言葉と自分の考えをどう分けて伝えられるだろう？',
  decide_to_tell: '今は話さずにいる子にも、あとで話したくなったときに選べる相手や方法があるだろうか？',
  caregiver_response: '大人が返事をしたあと、子どもには自分の考えを話す時間が残っていたかな？',
  supporter_response: '相談を受けた人は、どんな手助けをしてほしいか本人に聞けただろうか？',
  ask_share_consent: '自分で伝える、一緒に伝える、今は伝えずにおく。本人はどこまで選べただろう？',
  no_consent_path: '家に知らせてほしくないと聞いたあと、支援する人が本人と一緒にできることは何だろう？',
  family_meeting: '今回の結論を聞いて、本人はその理由をたずねたり、別の案を出したりできただろうか？',
  change_response: '前に話していた希望が変わったとき、今の気持ちを聞いてくれる人はいただろうか？',
};

const choicePrompts: Record<string, string> = {
  'family_meeting.decline_flat': '話し合いはここで終わった。大人がもう一度席につけるなら、何が難しいのかをどう説明し、本人の話を聞く時間をどう作れるだろう？',
  'family_meeting.decline_explained': '今回は見送る理由が本人にも伝わった。次に考える機会を、いつ、だれとつくれるだろう？',
  'no_consent_path.override_contact': '「言わないで」と頼んだ話が家に伝わった。伝えた大人は、だれに何を話したかをどう説明し、次の連絡を本人と決め直せるだろう？',
  'ask_share_consent.self_tell': '「一緒にいてほしい」という頼みを受けた人は、どんなときに手を貸せばいいか、本人と先に決めておけるかな？',
};

export function rightsMoment(entry: ProjectedLogEntry, role: Role) {
  const event = CONTENT.events[entry.event];
  const prompt = choicePrompts[`${entry.event}.${entry.choice}`] ?? prompts[entry.event];
  const choice = event?.choices.find((c) => c.id === entry.choice);
  if (!event || !prompt || !choice || choice.id === event.skip_choice) return null;
  const outcome = entry.mine ? choice.result : choice.observed[role];
  if (!outcome) return null;
  return { prompt, title: event.title, articles: CONTENT.rights.filter((a) => event.rights_articles.includes(a.article)) };
}

export function RightsMoment({ moment, label, excerpt }: {
  moment: NonNullable<ReturnType<typeof rightsMoment>>;
  label: string;
  excerpt?: string;
}) {
  return (
    <details className="mt-3 rounded-xl border border-line bg-paper px-4 text-sm">
      <summary className="cursor-pointer py-3 font-bold">{label}</summary>
      <div className="space-y-3 pb-4 leading-relaxed">
        {excerpt && <blockquote className="whitespace-pre-line border-l-2 border-line pl-3">{excerpt}</blockquote>}
        <p className="font-bold">{moment.prompt}</p>
        {moment.articles.map((a) => <p key={a.article}><strong>第{a.article}条　{a.title}</strong><br />{a.plain}</p>)}
        <a className="underline" href="https://www.mofa.go.jp/mofaj/gaiko/jido/zenbun.html" target="_blank" rel="noreferrer">条約の全文を読む（外務省・別タブ）</a>
      </div>
    </details>
  );
}
