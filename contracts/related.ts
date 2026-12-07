/** Lightweight word-overlap matching. These are suggestions, not semantic conclusions. */
type Idea = { id: number; content: string; triggerContext: string; significance: string; categoryReason: string };
const common = new Set('the and for that this with from what have your just into about when were will would could should want idea thought have been there their them then than like feel felt some more only what which because where they with very much thing 在这 这个 一个 我们 觉得 可以 这样 还是 什么 因为 所以 时候 自己'.split(/\s+/));
function terms(text: string): Set<string> {
  text = text.toLowerCase();
  const result = new Set((text.match(/[a-z]{4,}|\p{Script=Han}+/gu) ?? []).flatMap((word) => {
    if (/^\p{Script=Han}+$/u.test(word)) return Array.from({length: Math.max(0,word.length-1)},(_,i)=>word.slice(i,i+2));
    return [word];
  }).filter((term) => !common.has(term)));
  return result;
}
export function findRelatedIdeas<T extends Idea>(idea: T, candidates: T[], limit = 3): T[] {
  const source = terms([idea.content, idea.triggerContext, idea.significance, idea.categoryReason].join(' '));
  const sourceContent = terms(idea.content);
  return candidates.filter((item) => item.id !== idea.id).map((item) => {
    const words = terms([item.content, item.triggerContext, item.significance, item.categoryReason].join(' '));
    const candidateContent = terms(item.content);
    let score = 0;
    for (const word of source) if (words.has(word)) score++;
    const contentOverlap = [...sourceContent].some(word => candidateContent.has(word));
    return {item, score, contentOverlap};
  }).filter(({score, contentOverlap}) => contentOverlap && score >= 2).sort((a,b) => b.score-a.score).slice(0,limit).map(({item})=>item);
}
