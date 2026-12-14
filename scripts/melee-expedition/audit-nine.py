"""Check game events against actual post-tick sprite, camera, overlay and DOM output."""
import json, os, sys, hashlib, math
from collections import Counter
from pathlib import Path
from PIL import Image

ROOT=Path(os.environ.get("OUT","artifacts/practice"))
ZONES=["왼어깨","머리","오른어깨","왼팔","가슴","오른팔","왼다리","복부","오른다리"]
ORDER=[1,0,2,4,3,5,7,6,8]
LABEL={"guard":"가드","hit":"피격","parry":"패링"}
RGB={"cyan":(119,236,220),"cream":(255,230,186),"gold":(255,194,61)}
IDS=["karna","sera","ines","hero","liv"]
CASES=IDS+[key+"-miss" for key in IDS]

def write(p,obj):
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf8")

def digest(data):
    return hashlib.sha256(data).hexdigest()

def visible(d,frame):
    # Check the actual RGB in a 3x3 pixel sample centred on each projected diamond.
    # The vignette darkens both foreground and background. Measure the residual
    # after matching brightness, rejecting candidates below half of full value.
    result=[]
    with Image.open(d/frame["image"]) as png:
        rgb=png.convert("RGB")
    for (x,y),color in zip(frame["projected"],frame["marks"]):
        def residual(pixel):
            target=RGB[color]
            gain=sum(a*b for a,b in zip(pixel,target))/sum(b*b for b in target)
            if not .5 <=gain<=1.05:return 255
            return round(max(abs(a-gain*b) for a,b in zip(pixel,target)),3)
        errors=[residual(rgb.getpixel((xx,yy)))
                for xx in range(int(x)-1,int(x)+2) for yy in range(int(y)-1,int(y)+2)
                if 0<=xx<rgb.width and 0<=yy<rgb.height]
        result.append(min(errors,default=255))
    return result

def audit(name):
    d=ROOT/name
    data=json.loads((d/"record.json").read_text("utf8"))
    live=data["liveDefense"]
    assert data["speed"]==1 and not data["errors"],name
    assert live and len(live)==9 and len({m["contact"] for m in live})==9,name
    for view in data["snapshots"]:
        assert view["armed"] and len(view["zones"])==len(view["marks"])==9
    plan=data["snapshots"][-1]["marks"]
    assert all(plan[zone]["shots"]==[i+1] for i,zone in enumerate(ORDER))
    assert sorted(set(ORDER))==list(range(9))
    failed=data["negative"]
    assert bool(data["connect"])!=failed
    assert all(m["answered"] for m in plan)!=failed
    cues=data["cues"]
    assert not any(c["type"]=="approvedNine" for c in cues)
    tags=[c["text"] for c in cues if c["type"]=="label"]
    assert ("9존 연속 방어" in tags)!=failed
    assert failed or data["mastery"] in tags
    hp=data["hp"][-1]["bar"]
    assert (hp[0]<100)==failed
    shots=[c for c in cues if c["type"]=="contact"]
    releases=[c for c in cues if c["type"] in ("ordnance","arrow") and not c.get("back")]
    poses={p["stamp"]:p for p in cues if p["type"]=="pose"}
    turns=[c for c in cues if c["type"]=="bladeTurn"]
    assert [s["zone"] for s in shots]==ORDER
    assert len(shots)==len(data["outcomes"])==len(releases)==9
    assert all(a==b==9 for t,a,b in data["dots"])
    textures={}
    for tx in data["textures"]:
        with Image.open(d/tx["image"]) as pix:
            pix=pix.convert("RGBA")
            assert pix.getbbox()
            textures[tx["k"]]=digest(pix.tobytes())
    frames=data["frames"]
    first={}
    for frame in frames:
        first.setdefault(frame["stamp"],frame)
    missing=[]
    def verify_stamp(stamp):
        cue=poses[stamp]
        actual=first.get(stamp)
        if not actual or actual["pose"]!=cue["pose"]:
            missing.append([stamp,cue["pose"]])
            return {"pose":cue["pose"],"cue":cue["t"],"missing":True}
        return {"pose":cue["pose"],"cue":cue["t"],"scene":actual["t"],
                "wallMs":actual["wall"],"frame":actual["image"],"textureRGBA":textures[actual["k"]]}
    rows=[]
    for i,(c,o,r) in enumerate(zip(shots,data["outcomes"],releases)):
        z=c["zone"]; kind=c["kind"]; stamp=c["stamp"]
        expected="정밀 패링" if c.get("precise") else LABEL[kind]
        assert [c["shot"],r["shot"],r["zone"]]==[i,i,z]
        assert abs(r["t"]+r["dur"]-c["t"])<.0011
        assert o["order"]==i+1 and o["result"]==expected and o["label"].replace(" ","")==str(i+1)+"타·"+ZONES[z]
        arc=next((u for u in turns if u["zone"]==z and u["t"]==c["t"]),None)
        assert bool(arc)==(kind=="parry")
        impact=verify_stamp(stamp)
        row={"shot":i+1,"target":z+1,"kind":kind,"ui":o,"launch":r["t"],"flight":r["dur"],
             "impact":impact,"parryTurn":bool(arc)}
        if stamp in first:
            current=first[stamp]
            assert current["hit"]==i
            row["diamondColorError"]=visible(d,current)
            row["socketDrift"]=round(max(math.dist(a,b) for a,b in zip(current["painted"],current["sockets"])),4)
            if "point" in current:
                p=current["point"]
                row["impactDrift"]=round(math.dist(current["target"],[p["x"],p["y"]]),4)
        if kind=="hit":
            assert not c.get("contactPose") and not r.get("contactPose")
            assert impact["pose"].startswith("hero-hit-")
        else:
            move=live[z]
            assert r["contactPose"]==c["contactPose"]==impact["pose"]
            exchanges=data.get("exchanges",{})
            alt=(exchanges.get("catch-close-"+str(z)) or exchanges.get("catch-"+str(z))) if r.get("choreography") else None
            assert c["contactPose"]==(alt[0] if alt else move["contact"])
            pre=verify_stamp(stamp-1)
            release=verify_stamp(stamp+1)
            assert pre["cue"]<impact["cue"]<release["cue"]
            if alt:
                assert release["pose"]==alt[1]
                returned=verify_stamp(stamp+2)
                assert returned["pose"]==move["contact"]
                row["exchangeReturn"]=returned
            else:
                assert release["pose"]==move["recover"]
            row.update({"prepare":pre,"recover":release,"linkedLead":pre["pose"]!=move["prepare"],
                        "prepareMs":round(1000*(c["t"]-pre["cue"])),"contactMs":round(1000*(release["cue"]-c["t"]))})
            if arc:
                assert arc["to"]==impact["pose"]
                if arc["from"]!=pre["pose"]:
                    previous=shots[i-1]["zone"]
                    assert pre["pose"] in exchanges[str(previous)+"-"+str(z)]
                    assert arc["from"]==live[previous]["contact"]
                    row["exchangeFrom"]=arc["from"]
        rows.append(row)
    counts=Counter(r["kind"] for r in rows)
    if failed:assert all(counts[k] for k in ("guard","hit","parry"))
    errors=[v for r in rows for v in r.get("diamondColorError",[])]
    skills=[r["impact"].get("textureRGBA") for r in rows if r["kind"]!="hit"]
    summary={"name":name,"control":failed,"cards":[[data["cards"][ix],zone] for ix,zone in data["selected"]],
        "connect":data["connect"],"hp":hp,"labels":tags,"outcomes":dict(counts),
        "ticksWithNineDots":len(data["dots"]),"contactDiamonds":len(errors),"verifiedRGB":sum(e<=20 for e in errors),
        "maxColorResidual":max(errors,default=None),"maxSocketDrift":max((r.get("socketDrift",0) for r in rows),default=0),
        "maxImpactDrift":max((r.get("impactDrift",0) for r in rows),default=0),
        "distinctContactArt":len(set(skills)),"missing":missing,
        "stage":data["stage"],"mastery":data["mastery"],"masteryTriggered":data["mastery"] in tags,
        "videoSHA256":digest((d/"play.webm").read_bytes())}
    write(d/"audit.json",{"summary":summary,"shots":rows})
    print(name,dict(counts),"RGB",summary["verifiedRGB"],"/",len(errors),"socket",summary["maxSocketDrift"],
          "point",summary["maxImpactDrift"],"missing",missing,flush=True)
    if not failed:assert len(set(skills))==9
    return summary

if __name__=="__main__":
    names=sys.argv[1:] or CASES
    results=[audit(name) for name in names]
    flags=[r["name"] for r in results if r["missing"] or r["verifiedRGB"]!=81]
    totals={k:sum(r[k] for r in results) for k in ("ticksWithNineDots","contactDiamonds","verifiedRGB")}
    counts={k:sum(r["outcomes"].get(k,0) for r in results) for k in LABEL}
    write(ROOT/"nine-results.json",{"totals":totals,"outcomes":counts,"review":flags,"runs":results})
    print(totals,counts)
    if flags:raise SystemExit("Review "+str(flags))
