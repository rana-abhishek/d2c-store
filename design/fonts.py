import re,urllib.request,base64,concurrent.futures as c
H={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36"}
op=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=25).read()
F={"anek":"Anek+Latin:wght@400;500;600;700;800&family=Anek+Devanagari:wght@600","tiro":"Tiro+Devanagari+Hindi:ital@0;1&family=Hind:wght@400;500;600","rozha":"Rozha+One&family=Mukta:wght@400;500;600;700"}
def one(kv):
    k,q=kv
    try:
        css=op("https://fonts.googleapis.com/css2?family="+q+"&display=block").decode()
        bl=re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})",css,re.S)
        out=[]
        for s,b in bl:
            if s not in("latin","latin-ext","devanagari"): continue
            u=re.search(r"url\((.*?)\)",b)[1]
            out.append(b.replace(u,"data:font/woff2;base64,"+base64.b64encode(op(u)).decode()))
        open(f"fonts/{k}.css","w").write("\n".join(out)); return k,len(out),sum(map(len,out))
    except Exception as e: return k,repr(e)
with c.ThreadPoolExecutor(3) as p:
    for r in p.map(one,F.items()): print(*r)
