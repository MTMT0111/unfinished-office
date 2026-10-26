import {take,type Identity} from './input.ts';

export const OPENING_CUTS=[0,2.1,4.7] as const;
export const openingDuration=(journey:boolean)=>journey?7.8:6.8;
export function openingCue(identity:Identity,journey:boolean,shortRoute:boolean,time:number){
  const chapter=time<OPENING_CUTS[1]?0:time<OPENING_CUTS[2]?1:2;
  const count=identity.milestones?.length??0,name=take(identity.facts.name.value||'这个项目',16);
  const lines=journey?[
    `「${name}」到了。今晚，把认真做过的片段收好。`,
    count?`灯下放着 ${count} 次选中的更新。先从一页真实的记录开始。`:'没有 Git 提交记录，今晚从你带来的资料开始。',
    shortRoute?'今晚只走一站。准备好了，就和伙伴一起出发。':'七站夜路，一起慢慢走。准备好了，就出发。',
  ]:[
    '雨还没停。事务所的灯，为今晚的来访者留着。',
    '门开着。把那段认真做过的时间，带进来。',
    '留下的、牵挂的、想带走的，今晚慢慢整理。',
  ];
  const end=OPENING_CUTS[chapter+1]??openingDuration(journey);
  return {chapter,title:['雨夜来访','灯下留页','一起启程'][chapter],text:lines[chapter],progress:Math.max(0,Math.min(1,(time-OPENING_CUTS[chapter])/(end-OPENING_CUTS[chapter])))};
}
