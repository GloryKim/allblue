# 마크다운 107편을 PDF 한 권으로: 추가 설치 없이 만든 옛 HTML풍 문서 생성기

### `allblue.ts`의 예제 107개를 설명한 마크다운을 A4 170쪽 PDF 한 권으로 묶었다. 새 패키지를 설치하지 않고, 이미 컴퓨터에 있는 Node.js, VS Code, Chrome만 썼다. 이 글은 그 작은 프로젝트의 구조와 코드 원문, 그리고 코드를 검토하며 찾은 한계를 정리한다.

- [완성한 PDF](05_Allblue_Examples/261230_2100_allblue_Examples_3001-3107.pdf)
- [입력이 된 예제 문서 목록](05_Allblue_Examples/README.md)
- [원본 `allblue.ts`](../../allblue.ts)

## 0. 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 입력 | 예제별 마크다운 107편 |
| 출력 | A4 170쪽 PDF, 약 10MB |
| 필요한 것 | macOS, Node.js 26, Visual Studio Code, Google Chrome |
| 추가 설치 | 없음 |
| 코드 색 | VS Code Light Modern 테마와 TypeScript 문법 파일 |
| 모양 | 90년대 HTML 페이지(명조 글꼴, 파란 밑줄 링크, 입체 테두리 표) |

## 1. 목표

마크다운 107개는 GitHub에서 읽기 좋지만, 한 번에 내려받아 넘겨 보기에는 불편하다. 그래서 다음을 만족하는 한 권이 필요했다.

- 코드는 편집기에서 보던 색 그대로 보일 것
- 목차에서 눌러 이동하고, 예제마다 이전·다음으로 넘길 수 있을 것
- 한글이 깨지지 않고, 코드 상자가 쪽 사이에서 쪼개지지 않을 것
- 새 도구를 설치하지 않을 것

## 2. 구조

```mermaid
flowchart LR
  S["allblue.ts"] --> G["gen.py"]
  T["원고 d1~d4.txt, sup.txt"] --> G
  G --> M["마크다운 107편"]
  M --> B["book.js"]
  V["VS Code 앱<br/>문법 분석기, 테마"] --> X["extract.js"]
  X --> B
  B --> H["book.html"]
  H --> C["Chrome 헤드리스"]
  C --> P["PDF"]
```

| 단계 | 파일 | 하는 일 |
| --- | --- | --- |
| 1 | `gen.py` | 원고와 원본 코드를 합쳐 예제별 마크다운 생성 |
| 2 | `extract.js` | VS Code에서 문법 분석기 두 개를 꺼냄 |
| 3 | `book.js` | 마크다운을 HTML 한 장으로 변환 |
| 4 | Chrome | HTML을 PDF로 인쇄 |

## 3. 설계에서 고른 것들

**코드는 손으로 옮기지 않는다.** 원고에는 발췌할 시작 줄 번호만 적고, 실제 코드는 `gen.py`가 `allblue.ts`에서 가져온다. 시작 줄부터 괄호의 열림과 닫힘을 세어 문장이 끝나는 곳까지 자르고, 길면 `// …`로 줄인다.

**VS Code를 부품 창고로 쓴다.** VS Code 앱에는 문법 분석기(`vscode-textmate`, `vscode-oniguruma`)와 테마 파일이 들어 있다. `extract.js`가 압축 묶음(`node_modules.asar`)에서 두 패키지를 꺼내므로 내려받을 것이 없고, 색도 편집기와 거의 같다.

**마크다운 변환기는 필요한 만큼만.** 제목, 표, 코드 상자, 목록, 인용, 링크, 굵은 글씨만 처리한다. 범용 변환기가 아니다.

**인쇄는 브라우저에 맡긴다.** 쪽 번호는 CSS의 `@page`, 코드 상자 보호는 `break-inside: avoid`, 책갈피는 Chrome의 `--generate-pdf-document-outline`로 해결한다.

## 4. 코드 원문

실제 작업에 쓴 코드다. **바꾼 곳은 한 가지뿐이다. 작업한 컴퓨터의 계정 이름이 드러나는 경로를 `/path/to/allblue`로 가렸다.** 실행하려면 이 부분을 자신의 저장소 경로로 바꿔야 한다.

### 4.1 `gen.py`

같은 폴더의 `d1.txt`~`d4.txt`(요약과 표)와 `sup.txt`(보충 내용)를 읽는다. 이 다섯 파일은 원고라서 싣지 않았고, 내용은 생성된 마크다운에 그대로 들어 있다. 그래서 이 글의 코드만으로는 1단계를 다시 돌릴 수 없고, 2단계부터는 저장소의 마크다운으로 실행할 수 있다.

````python
import re,os,glob
root='/path/to/allblue'
L=open(root+'/allblue.ts').read().split('\n')
H=[i for i,l in enumerate(L) if re.match(r'// =+ \[\d+\] ',l)]
here=os.path.dirname(os.path.abspath(__file__))
E={}
for f in sorted(glob.glob(here+'/d*.txt')):
    cur=None
    for line in open(f).read().split('\n'):
        if line.startswith('@'):
            n,title,summ=line[1:].split('|',2);cur=E[int(n)]={'t':title,'s':summ,'C':[],'T':[],'$':[],'N':[]}
        elif line[:2]=='C ':cur['C']+=line[2:].split(',')
        elif line[:2]=='T ':cur['T'].append(line[2:].split(' :: ',1))
        elif line[:2]=='$ ':cur['$'].append(line[2:])
        elif line[:2]=='N ':cur['N'].append(line[2:])
def stmt(a):
    d=0;out=[]
    for i in range(a-1,len(L)):
        s=re.sub(r'"(\\.|[^"\\])*"|\'(\\.|[^\'\\])*\'|/(\\.|[^/\\ ])+/[a-z]*(?=[.),;])','""',L[i])
        s=re.sub(r'\s//.*$|^\s*//.*$','',s)
        d+=sum(s.count(c) for c in '([{')-sum(s.count(c) for c in ')]}')
        out.append(L[i])
        if d<=0 and (s.rstrip().endswith((';',',',')','}')) or not s.strip()):break
    return out
def dedent(b):
    m=min((len(x)-len(x.lstrip()) for x in b if x.strip()),default=0)
    return [x[m:] for x in b]
def block(spec):
    if '-' in spec:
        a,z=map(int,spec.split('-'));b=dedent(L[a-1:z]);t=''.join(b)
        return b+(['    // …'] if t.count('{')>t.count('}') else []),False
    b=stmt(int(spec));cut=len(b)>28
    return dedent(b[:26])+(['  // … (이하 생략, 원본 참고)'] if cut else []),cut
out=root+'/docs/01_Bun/05_Allblue_Examples';os.makedirs(out,exist_ok=True)
cur=None
for line in open(here+'/sup.txt').read().split('\n'):
    if line.startswith('@'):cur=E[int(line[1:])];cur.setdefault('R',[]);cur.setdefault('X',[])
    elif line[:2]=='R ':cur['R'].append(line[2:].split(' :: ',1))
    elif line[:2]=='E ':cur['X'].append(line[2:])
    elif line[:2]=='$ ':cur['$'].append(line[2:])
    elif line[:2]=='N ':cur['N'].append(line[2:])
files={}
for n,e in sorted(E.items()):
    i=H[n-1];end=H[n] if n<len(H) else len(L)
    name=L[i].split('] ')[1].strip(' =')[:-3].split('_',1)[1]
    fn=f'261230_2100_{3000+n}_{name}.md';files[n]=fn
    lvl='초급' if n<=25 else '중급' if n<=75 else '고급'
    head=L[i:i+40]
    tags=[]
    if any('★ IMPORTANT' in x for x in head[:3]):tags.append('★ bun.com 공식 샘플 관련')
    if any('1.5.0 edition' in x for x in head[:3]):tags.append('◇ Bun 1.5.0 추가')
    if any('1.4.5 edition' in x for x in head[:3]):tags.append('◆ Bun 1.4.5 추가')
    port='Unix 소켓 (TCP 포트 없음)' if n==77 else f'{3000+n}'
    s=[f'# {3000+n} · [{n:02d}] {e["t"]}','',f'> **{e["s"]}**','','| 항목 | 내용 |','| --- | --- |',f'| 난이도 | {lvl} |',f'| 포트 | {port} |',
       f'| 원본 | [`allblue.ts` {i+1}~{end}줄](../../../allblue.ts#L{i+1}-L{end}) |']
    if tags:s.append(f'| 표시 | {", ".join(tags)} |')
    if e['C']:
        s+=['','## 핵심 코드','','```ts']
        for k,c in enumerate(e['C']):
            if k:s.append('')
            s+=block(c)[0]
        s+=['```']
    if e['T']:
        s+=['','## 코드 읽기','','| 코드 | 하는 일 |','| --- | --- |']
        s+=['| '+a.replace('|','\\|')+' | '+b.replace('|','\\|')+' |' for a,b in e['T']]
    if e.get('R'):
        s+=['','## 경로와 응답','','| 요청 | 결과 |','| --- | --- |']
        s+=['| `'+a.replace('|','\\|')+'` | '+b.replace('|','\\|')+' |' for a,b in e['R']]
    s+=['','## 해보기','',f'원본의 `[{n:02d}]` 블록 전체를 `{n:02d}_{name}.ts`로 저장한 뒤 실행합니다.','','```bash',f'bun --hot {n:02d}_{name}.ts','```']
    if e['$']:s+=['','다른 터미널에서 확인합니다.','','```bash']+e['$']+['```']
    if e.get('X'):s+=['','## 예상 결과','','코드를 읽고 정리한 것이며 실행해 확인한 출력은 아닙니다.','']+['- '+x for x in e['X']]
    if e['N']:s+=['','## 알아둘 점','']+['- '+x for x in e['N']]
    E[n]['body']=s
for n,e in E.items():
    nav=[]
    if n-1 in files:nav.append(f'[← {2999+n}]({files[n-1]})')
    nav.append('[목록](README.md)')
    if n+1 in files:nav.append(f'[{3001+n} →]({files[n+1]})')
    open(f'{out}/{files[n]}','w').write('\n'.join(e['body']+['','---','',' · '.join(nav),'']))
if len(E)==107:
    r=['# allblue 예제 3001~3107','','`allblue.ts`의 예제 107개를 하나씩 풀어 쓴 문서 목록입니다. 포트 번호는 3000 + 예제 번호입니다. (77번은 Unix 소켓을 씁니다.)','','설명은 원본 코드와 주석을 바탕으로 썼으며, 예제를 직접 실행해 확인한 결과는 아닙니다.']
    for lo,hi,t in((1,25,'초급'),(26,75,'중급'),(76,107,'고급')):
        r+=['',f'## {t}','','| 포트 | 예제 | 한 줄 설명 |','| --- | --- | --- |']
        r+=[f'| {3000+n} | [{E[n]["t"]}]({files[n]}) | {E[n]["s"].replace("|",chr(92)+"|")} |' for n in range(lo,hi+1)]
    open(out+'/README.md','w').write('\n'.join(r)+'\n')
print(len(E),'files; missing',[n for n in range(1,108) if n not in E][:10])
````

### 4.2 `extract.js`

````js
const fs=require('fs'),path=require('path');
const R='/Applications/Visual Studio Code.app/Contents/Resources/app';
// extract the two highlighter packages from VS Code's asar into ./node_modules
const asar=R+'/node_modules.asar', fd=fs.openSync(asar,'r');
const h=Buffer.alloc(16);fs.readSync(fd,h,0,16,0);
const base=8+h.readUInt32LE(4), jb=Buffer.alloc(h.readUInt32LE(12));fs.readSync(fd,jb,0,jb.length,16);
const tree=JSON.parse(jb);
function ex(n,rel){if(n.files){for(const k in n.files)ex(n.files[k],path.join(rel,k));return}
 fs.mkdirSync(path.dirname(rel),{recursive:true});
 if(n.unpacked)fs.copyFileSync(path.join(asar+'.unpacked',path.relative('node_modules',rel)),rel);
 else{const b=Buffer.alloc(n.size);fs.readSync(fd,b,0,n.size,base+Number(n.offset));fs.writeFileSync(rel,b)}}
for(const p of ['vscode-textmate','vscode-oniguruma'])ex(tree.files[p],'node_modules/'+p);
````

### 4.3 `book.js`

````js
const fs=require('fs'),path=require('path');
const R='/Applications/Visual Studio Code.app/Contents/Resources/app';
const D='/path/to/allblue/docs/01_Bun/05_Allblue_Examples';
const tm=require(path.resolve('node_modules/vscode-textmate')),onig=require(path.resolve('node_modules/vscode-oniguruma'));
const jsonc=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,(m,q)=>q||'').replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g,(m,q)=>q||''));
function theme(f){const t=jsonc(f);const b=t.include?theme(path.join(path.dirname(f),t.include)):[];return[...b,...(t.tokenColors||[])]}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
(async()=>{
const wasm=fs.readFileSync(R+'/node_modules.asar.unpacked/vscode-oniguruma/release/onig.wasm');
await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.length));
const reg=new tm.Registry({onigLib:Promise.resolve({createOnigScanner:s=>new onig.OnigScanner(s),createOnigString:s=>new onig.OnigString(s)}),
 theme:{settings:[{settings:{foreground:'#2b2b28',background:'#ffffff'}},...theme(R+'/extensions/theme-defaults/themes/light_modern.json')]},
 loadGrammar:async()=>tm.parseRawGrammar(fs.readFileSync(R+'/extensions/typescript-basics/syntaxes/TypeScript.tmLanguage.json','utf8'),'x.json')});
const g=await reg.loadGrammar('source.ts'),map=reg.getColorMap();
const hl=code=>{let st=tm.INITIAL;return code.split('\n').map(line=>{const r=g.tokenizeLine2(line,st);st=r.ruleStack;let o='';
 for(let k=0;k<r.tokens.length;k+=2){const s=r.tokens[k],e=k+2<r.tokens.length?r.tokens[k+2]:line.length;o+=`<span style="color:${map[(r.tokens[k+1]>>>15)&511]}">${esc(line.slice(s,e))}</span>`}return o}).join('\n')};
const files=fs.readdirSync(D).filter(f=>/^26.*\.md$/.test(f)).sort();
const port=f=>+f.split('_')[2];
const link=(t,u)=>{let h=u;const m=u.match(/^26\d+_\d+_(\d{4})_/);if(m)h='#e'+m[1];else if(u==='README.md')h='#toc';else if(u.startsWith('../../../'))h='https://github.com/GloryKim/allblue/blob/main/'+u.slice(9);return `<a href="${h}">${t}</a>`};
const inline=s=>{const c=[];s=s.replace(/(``)\s?(.+?)\s?``|`([^`]+)`/g,(m,d,a,b)=>{c.push(`<code>${esc(a??b)}</code>`);return `\u0000${c.length-1}\u0000`});
 s=esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[((?:[^\[\]]|\[[^\]]*\]|\u0000\d+\u0000)+)\]\(([^)]+)\)/g,(m,t,u)=>link(t,u));
 return s.replace(/\u0000(\d+)\u0000/g,(m,i)=>c[i])};
const cells=l=>l.replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(x=>inline(x.trim().replace(/\\\|/g,'|')));
function md(t){const L=t.split('\n');let o='',i=0;
 while(i<L.length){const l=L[i];
  if(l.startsWith('```')){const lang=l.slice(3);const b=[];i++;while(i<L.length&&L[i]!=='```')b.push(L[i++]);i++;const c=b.join('\n');
   o+=`<div class="code"><div class="lang">${lang||'text'}</div><pre>${lang==='ts'?hl(c):esc(c)}</pre></div>`;continue}
  if(l.startsWith('|')){const rows=[];while(i<L.length&&L[i].startsWith('|'))rows.push(L[i++]);const [h,,...r]=rows;
   o+=`<table><thead><tr>${cells(h).map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${cells(x).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;continue}
  if(l.startsWith('- ')){o+='<ul>';while(i<L.length&&L[i].startsWith('- '))o+=`<li>${inline(L[i++].slice(2))}</li>`;o+='</ul>';continue}
  if(l.startsWith('## '))o+=`<h3>${inline(l.slice(3))}</h3>`;else if(l.startsWith('> '))o+=`<p class="lead">${inline(l.slice(2))}</p>`;else if(l.trim())o+=`<p>${inline(l)}</p>`;i++}
 return o}
const meta=files.map(f=>{const t=fs.readFileSync(D+'/'+f,'utf8');const L=t.split('\n');
 return{p:port(f),title:L[0].replace(/^# \d+ · \[\d+\] /,''),n:L[0].match(/\[(\d+)\]/)[1],sum:L[2].replace(/^> \*\*|\*\*$/g,''),body:L.slice(3).join('\n').split('\n---\n')[0]}});
const groups=[['초급',3001,3025],['중급',3026,3075],['고급',3076,3107]];
const me=s=>'';
let h=`<section class="cover">${me('allblue 예제 3001부터 3107까지, 하나씩 설명해주라')}
<div class="ai"><h1>★ allblue 예제 107선 ★</h1><p class="lead center">Bun의 내장 API를 예제 하나씩 풀어 쓴 안내서</p><hr>
<p><code>allblue.ts</code>의 예제를 <strong>3000 + 예제 번호</strong> 포트 순서로 정리했습니다. 각 장은 요약, 핵심 코드, 코드 설명, 실행 방법, 주의점으로 이어집니다.</p>
<table><thead><tr><th>단계</th><th>포트</th><th>예제 수</th></tr></thead><tbody>${groups.map(([n,a,b])=>`<tr><td>${n}</td><td><a href="#e${a}">${a} ~ ${b}</a></td><td>${b-a+1}개</td></tr>`).join('')}</tbody></table>
<p class="note">설명은 원본 코드와 주석을 읽고 정리한 것이며, 예제를 실행해 확인한 결과는 아닙니다.</p></div></section><section id="toc">${me('목차 보여줘')}<div class="ai">`;
for(const[n,a,b]of groups)h+=`<h2>${n}</h2><ol class="toc">${meta.filter(m=>m.p>=a&&m.p<=b).map(m=>`<li><a href="#e${m.p}"><b>${m.p}</b> ${inline(m.title)}</a></li>`).join('')}</ol>`;
h+='</div></section>';
for(const m of meta)h+=`<section id="e${m.p}">${me(m.p+' 예제 설명해주라')}<div class="ai"><div class="nav">${m.p>3001?`[<a href="#e${m.p-1}">◀ 이전</a>]`:''} [<a href="#toc">목차</a>] ${m.p<3107?`[<a href="#e${m.p+1}">다음 ▶</a>]`:''}</div><h2>${m.p} · [${m.n}] ${inline(m.title)}</h2><p class="lead">${inline(m.sum)}</p>${md(m.body)}</div></section>`;
fs.writeFileSync('book.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><title>allblue 예제 3001~3107</title><style>
@page{size:A4;margin:13mm 14mm 15mm;@bottom-center{content:"- " counter(page) " -";font:9pt "Times New Roman",serif;color:#000}}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:10pt/1.5 "Times New Roman",AppleMyungjo,serif;color:#000;word-break:keep-all;overflow-wrap:anywhere}
section{break-before:page}section:first-child{break-before:auto}
a{color:#0000ee;text-decoration:underline}
hr{border:0;border-top:1.5px solid #808080;border-bottom:1.5px solid #dfdfdf;margin:9pt 0}
.center{text-align:center}
h1{font-size:25pt;text-align:center;color:#000080;margin:30pt 0 6pt}
h2{font-size:15pt;color:#000080;margin:6pt 0 5pt;padding-bottom:3pt;border-bottom:3px double #808080;break-after:avoid}
h3{font-size:11.5pt;margin:10pt 0 4pt;break-after:avoid}h3::before{content:"■ ";color:#800000;font-size:8pt}
p{margin:4pt 0}.lead{font-weight:700;font-size:10.5pt}.note{font-size:9pt;margin-top:12pt;text-align:center}
.nav{text-align:right;font-size:9pt;margin-bottom:2pt}.nav a{margin:0 1pt}
ul{padding-left:18pt;list-style:square}li{margin:1.5pt 0}
code{font:8.2pt "Courier New",Menlo,monospace;font-weight:700;color:#000}
.code{border:2px solid;border-color:#808080 #dfdfdf #dfdfdf #808080;background:#fff;margin:5pt 0;break-inside:avoid}
.lang{font:700 8pt "MS Sans Serif",Geneva,Verdana,sans-serif;background:#c0c0c0;border-bottom:1px solid #808080;padding:1.5pt 7pt;text-transform:uppercase}
pre{font:7.6pt/1.45 Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-all;padding:4pt 8pt 5pt;color:#2b2b28;font-variant-ligatures:none}
table{width:100%;border:2px outset #c0c0c0;border-collapse:separate;border-spacing:2px;margin:4pt 0;font-size:9.2pt;background:#fff}
th,td{border:1px inset #c0c0c0;text-align:left;vertical-align:top;padding:2pt 6pt}
th{background:#c0c0c0;font-weight:700}tr{break-inside:avoid}td:first-child{width:33%;background:#f2f2f2}
.toc{list-style:none;padding:0;columns:2;column-gap:20pt;column-rule:1px solid #808080;font-size:9.4pt}.toc li{margin:.5pt 0;break-inside:avoid}.toc b{font-weight:700;margin-right:4pt}
.cover .ai{margin-top:20pt}
</style>${h}</html>`);
console.log('examples',meta.length);
})();
````

### 4.4 실행

`book.js`와 `extract.js`를 같은 작업 폴더에 두고 실행한다. `D`에는 그 폴더의 절대 경로를 넣는다. Chrome에는 평소 프로필과 분리된 임시 프로필을 준다.

````bash
D="$PWD"
node extract.js
node book.js
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer --generate-pdf-document-outline \
  --user-data-dir="$D/prof" --print-to-pdf="$D/book.pdf" "file://$D/book.html"
````

Chrome이 파일을 쓴 뒤에도 종료하지 않을 수 있다. 작업에서는 `written to file` 메시지를 확인한 뒤 프로세스를 끝냈다.

## 5. 코드 검토: 알고 써야 할 점

한 번 쓰고 끝낼 생각으로 만든 코드라 다음 한계가 있다. 원문을 보존하기 위해 고치지 않았다.

| 위치 | 문제 | 영향 | 고친다면 |
| --- | --- | --- | --- |
| `gen.py` | 결과 폴더의 파일을 묻지 않고 덮어씀 | 손으로 고친 문서가 사라짐 | 덮어쓰기 전에 확인하거나 별도 폴더에 출력 |
| `gen.py`, `book.js` | 파일 이름의 `261230_2100`, `26`으로 시작하는 규칙을 고정 | 해가 바뀌면 파일을 못 찾을 수 있음 | 날짜를 인자로 받기 |
| `book.js` | 예제 범위(3001~3107)와 난이도 구간을 고정 | 예제가 늘면 목차와 이동 버튼이 어긋남 | 파일 목록에서 계산 |
| `book.js` | 링크 주소를 검증하지도, 속성용으로 이스케이프하지도 않음 | 믿을 수 없는 마크다운을 넣으면 `javascript:` 링크나 깨진 HTML이 생김 | 허용 주소만 통과시키고 따옴표 처리 |
| `book.js` | TypeScript만 색을 입힘 | `bash` 상자는 단색 | 셸 문법 파일 추가 |
| `gen.py` | 괄호 세기가 근사치(정규식, 주석 처리) | 일부 발췌가 중간에서 끊겨 `// …`가 붙음 | 구문 분석기 사용 |
| `extract.js` | VS Code 내부 구조에 의존 | VS Code 업데이트로 깨질 수 있음 | 정식 npm 패키지 설치 |

이 도구는 **자신이 만든 문서를 입력으로 넣는 것**을 전제로 한다. 남이 보낸 마크다운에는 그대로 쓰지 않는 것이 좋다.

## 6. 확인한 것과 하지 않은 것

- 표지, 목차, 일부 본문 쪽을 이미지로 렌더링해 모양과 한글을 확인했다. 170쪽 전부를 넘겨 보지는 않았다.
- 예제의 `curl` 명령은 실행해 확인하지 않았다. PDF 첫 장에도 적었다.
- 몇몇 예제는 설명이 두 쪽에 걸친다.
- macOS 밖에서는 시험하지 않았다.

## 7. 참고

- [allblue 저장소](https://github.com/GloryKim/allblue)
- [vscode-textmate](https://github.com/microsoft/vscode-textmate)
- [vscode-oniguruma](https://github.com/microsoft/vscode-oniguruma)
