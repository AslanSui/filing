import { describe, expect, it } from 'vitest';
import { findRelatedIdeas } from '@contracts/related';
const idea=(id:number,content:string,triggerContext='')=>({id,content,triggerContext,significance:'',categoryReason:''});
describe('related ideas',()=>{
  it('finds shared content and omits the current and unrelated pages',()=>{
    const current=idea(1,'Reading slowly and noticing mint leaves');
    const similar=idea(2,'Mint leaves turn toward sunlight');
    const other=idea(3,'A meeting about travel');
    expect(findRelatedIdeas(current,[current,similar,other]).map(x=>x.id)).toEqual([2]);
  });
  it('does not suggest pages solely because of identical generic context',()=>{
    const current=idea(1,'Listening to music','A moment worth keeping');
    const other=idea(2,'Building a garden','A moment worth keeping');
    expect(findRelatedIdeas(current,[other])).toEqual([]);
  });
});
