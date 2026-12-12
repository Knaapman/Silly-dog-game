export const lands = {
  dino:{id:-4, scene:'Dinoland', floor:'#afdf65',rim:'#57b778',back:'#86d4c2',sky:'#fee2aa'},
  farm:{id:-5, scene:'Farmland', floor:'#b9e675',rim:'#84bf53',back:'#fcce61',sky:'#a5e5ff'},
  winter:{id:-6, scene:'Winterland', floor:'#e8fafa',rim:'#b1d6fa',back:'#abbfef',sky:'#dacdff'},
  beach:{id:-7, scene:'Beachland', floor:'#ffe5a0',rim:'#36d5db',back:'#32abc9',sky:'#9de7ff'},
  carnival:{id:-8, scene:'Fairland', floor:'#ffcccb',rim:'#dd91c4',back:'#af85e8',sky:'#ffe0cc'}
} as const;
export type Land=keyof typeof lands;
export const themeFor=(id:number|null)=>Object.values(lands).find(l=>l.id===id);
