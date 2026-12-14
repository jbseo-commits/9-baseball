"""Compare actual decoded RGBA of all 72 new cells against the original atlases."""
from pathlib import Path
from PIL import Image
from palette_reference import reference_bytes
import hashlib,json,os
base=Path(os.environ.get("PARITY_OUT","outputs/parity"))
src=Path(os.environ.get("MELEE_ROOT","."))/"assets/melee/turns/responses"
def read(file):return json.loads(file.read_text(encoding='utf8'))
def compare(fighter):
    positions=read(src/(fighter+".json"))
    assert len(positions)==24
    original_path=Path(os.environ.get("SOURCE_"+fighter.upper(),src/(fighter+".png")))
    atlas=Image.open(original_path).convert('RGBA')
    atlas = Image.frombytes("RGBA", atlas.size, reference_bytes(fighter, atlas.tobytes()))
    references=[]
    for i,datum in enumerate(positions):
        x,y=datum["at"]
        rgb=atlas.crop((x,y,x+160,y+160)).tobytes()
        references.append({"index":i,"at":[x,y],"sha256":hashlib.sha256(rgb).hexdigest(),"observed":[]})
    def check(i,tx,source,pose):
        x,y=references[i]["at"]
        assert (tx["x"],tx["y"])==(x,y)
        with Image.open(source) as im:rgba=im.convert("RGBA").tobytes()
        actual=hashlib.sha256(rgba).hexdigest()
        assert references[i]["sha256"]==actual,(source,i)
        references[i]["observed"].append({"pose":pose,"file":source.relative_to(base).as_posix()})
    for category in ("practice","duels"):
        for d in (base/category).glob(fighter+"*"):
            if not d.is_dir():continue
            log=read(d/"record.json")
            texture={t["k"]:t for t in log["textures"]}
            for f in log["frames"]:
                if f.get("row")=="response":
                    t=texture[f["k"]]
                    check(f["cell"],t,d/t["image"],f["pose"])
    for d in (base/"expedition").glob(fighter+"-*"):
        if not d.is_dir():continue
        log=read(d/"capture.json")
        for pose,t in log["cells"].items():
            if not pose.startswith(("hero-brace-","hero-release-")):continue
            ix=int(pose.split("-")[-1])+(9 if pose.startswith("hero-release-")else 0)
            check(ix,t,d/"cells"/(pose+".png"),pose)
    print(fighter,'missing',[t['index']for t in references if not t['observed']],
          'verified',sum(len(t['observed']) for t in references))
    return references
rows={id:compare(id) for id in ('karna','sera','ines')}
all_rows=[r for values in rows.values() for r in values]
distinct=len(set(d['sha256'] for d in all_rows))
checked=sum(bool(d["observed"]) for d in all_rows)
data={"distinctRGBA":distinct,"checked":checked,"observations":sum(len(d["observed"]) for d in all_rows),"rows":rows}
(base/os.environ.get('PROOF_FILE','response-proof.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
print('Unique rendered response tiles',distinct,'verified',checked)
assert checked==72
