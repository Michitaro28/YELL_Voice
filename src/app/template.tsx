/** ページを移るたびに、ふわっと表示する（動きを減らす設定では止まる）。 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
