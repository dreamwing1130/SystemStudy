/* Beta 0.20.0 — independent stationery shop and physical shelf checkout.
   Reuses the study's actor, collision grid, dialog and inventory.
   No paid server or background simulation required. */
const stationeryCatalog=[
 {id:'refill-ballpoint',name:'原子筆替芯',description:'替換式筆芯，一盒 50 滴。',ink:'ballpoint',amount:50,price:6,category:'pens'},
 {id:'refill-fountain',name:'鋼筆墨水管',description:'透明墨水管，一盒 50 滴。',ink:'fountain',amount:50,price:6,category:'pens'},
 {id:'refill-quill',name:'羽毛筆玻璃墨水瓶',description:'封口玻璃瓶，一瓶 50 滴。',ink:'quill',amount:50,price:6,category:'traditional'},
 {id:'refill-brush',name:'毛筆墨條',description:'刻紋長條墨，一條 50 滴。',ink:'brush',amount:50,price:6,category:'traditional'},
 {id:'refill-typewriter',name:'打字機色帶',description:'雙軸墨水色帶，一組 50 滴。',ink:'typewriter',amount:50,price:6,category:'typewriter'}
];
const toyProducts=furnitureCatalog.entries.filter(g=>g.category==='toy').map(g=>({id:g.id,name:g.name,bag:[...g.bag],price:g.price,category:'toys',description:'實體玩具 · 背包 '+g.bag.join('×')+' 格'}));
stationeryCatalog.push(...toyProducts);
