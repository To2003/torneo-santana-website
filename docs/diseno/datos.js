const EQ = {
 'Furiosos':['#1b1b1b','#e24a8b'],'Superamigos':['#2b5fb4','#fff'],'Cachirla':['#6b3fa0','#fff'],
 'Pingüinos':['#0f3e57','#fff'],'Whisky':['#8a4b14','#fff'],'EXA':['#c0272d','#fff'],
 'Team Río':['#1d8a6b','#fff'],'Alter':['#8E4B9E','#fff'],'The Muertos':['#3a2a1a','#f2c14e'],
 'SANJOSE':['#2a7ab0','#fff'],'Martínez Voley':['#222','#fff'],'LCS':['#d9d9d9','#b11'],
 'Rejunte':['#111','#fff'],'Old Fashion':['#c8a66a','#3a2a10'],'Saque de abajo':['#5c8a3a','#fff']};
const ini = n => n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g,'').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const crest = (n,s=34) => { const c=EQ[n]||['#555','#fff']; return `<span class="crest" style="width:${s}px;height:${s}px;background:${c[0]};color:${c[1]};font-size:${Math.round(s*.36)}px">${ini(n)}</span>`; };
const ORO=[['Furiosos',7,6,1,36],['Superamigos',7,5,2,32],['Cachirla',7,5,2,30],['Pingüinos',7,4,3,27],['Whisky',7,4,3,23],['EXA',7,2,5,17],['Team Río',7,2,5,16],['Alter',7,0,7,9]];
const RES=[['Old Fashion','LCS',2,1],['Alter','EXA',0,2],['The Muertos','Martínez Voley',3,0],['Rejunte','SANJOSE',0,2]];
const SETS={'Old Fashion|LCS':['25-21','19-25','15-12'],'Alter|EXA':['18-25','22-25'],'The Muertos|Martínez Voley':['25-17','25-20','25-22'],'Rejunte|SANJOSE':['21-25','23-25']};
