const fs=require('fs');
const L=fs.readFileSync('index.html','utf8').split('\n');
let D=JSON.parse(L[4].slice(11,-1));
const k=D.indexOf("q('#bt').onclick"),i=D.lastIndexOf('<script>',k),j=D.indexOf('</script>',k);
if(k<0||i<0||j<0||!D.slice(i,j).includes('<style>#bt'))throw Error('demo bot block: '+JSON.stringify(D.slice(i,i+200)));
D=D.slice(0,i)+D.slice(j+9);
L[4]='const DEMO='+JSON.stringify(D).replace(/<\//g,'<\\/')+';';
fs.writeFileSync('index.html',L.join('\n'));
