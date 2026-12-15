"""Additional front-line defense checks for the observed mastery turns in the actual campaign."""
from collections import Counter
from pathlib import Path
from PIL import Image
import hashlib,json,os,sys

root=Path(os.environ.get("OUT","artifacts/kinetic"))
def load(file):return json.loads(file.read_text("utf8"))
def digest(data):return hashlib.sha256(data).hexdigest()

def check(name):
    folder=root/name
    c=load(folder/"capture.json")
    native=load(folder/"summary.json")["actual"]["shots"]
    poses={e["poseIndex"]:e for e in c["cues"] if e["type"]=="pose" and e["actor"]=="hero"}
    contacts=[e for e in c["cues"] if e["type"]=="contact"]
    fired=[e for e in c["cues"] if e["type"] in ("ordnance","arrow") and not e.get("back") and e.get("kind")!="return"]
    arcs=[e for e in c["cues"] if e["type"]=="bladeTurn"]
    frame={}
    for i,f in enumerate(c["frames"]):frame.setdefault(f["poseIndex"],(i,f))
    live=c["liveDefense"]
    assert len(live)==9 and len({m["contact"] for m in live})==9
    assert len(contacts)==len(native)
    result={"key":name,"shots":[],"issues":[]}
    def pose(sequence):
        e=poses[sequence]
        row={"pose":e["pose"],"cue":e["t"]}
        if sequence not in frame or frame[sequence][1]["pose"]!=e["pose"]:
            result["issues"].append({"sequence":sequence,"missing":e["pose"]})
            return row
        i,f=frame[sequence]
        assert len(f["dots"])==9
        row.update({"frame":str(i)+".png","scene":f["t"],"wallMs":f["wall"]})
        if e["pose"] in c["cells"]:
            png=folder/"cells"/(e["pose"]+".png")
            assert digest(png.read_bytes())==c["cells"][e["pose"]]["sha256"]
            with Image.open(png) as tex:
                rgba=tex.convert("RGBA")
                assert rgba.getbbox()
                row["rgba"]=digest(rgba.tobytes())
        return row
    for e,shot in zip(contacts,native):
        i=e["shot"]; z=e["zone"]; kind=e["kind"]
        assert shot==str(z)+":"+kind
        row={"order":i+1,"zone":z+1,"kind":kind,"precise":e.get("precise",False),"t":e["t"]}
        result["shots"].append(row)
        if kind=="evade":
            assert e["ground"] and not e.get("contactPose")
            continue
        assert kind in ("parry","guard","hit")
        idx=e["poseIndex"]
        release=next(p for p in fired if p["shot"]==i and p["zone"]==z)
        assert abs(release["t"]+release["dur"]-e["t"])<.0011,(name,e,release)
        if kind=="hit":
            # A protected pierce is a real HP loss held on the ward. It does
            # not emit a parry arc or the three poses of a successful catch.
            assert e["red"] and release["kind"]=="guard" and not e.get("precise")
            assert any(q["type"]=="label" and q["text"]=="관통 피해 완화" and q["t"]==e["t"] for q in c["cues"])
            assert any(q["type"]=="number" and q["actor"]=="hero" and q["t"]==e["t"] for q in c["cues"])
            assert not any(a["t"]==e["t"] for a in arcs)
            impact=pose(idx)
            assert impact["pose"]==live[z]["contact"]
            row.update({"impact":impact,"mitigated":True,"release":release["t"],"flight":release["dur"]})
            continue
        lead,impact,follow=pose(idx-1),pose(idx),pose(idx+1)
        assert lead["cue"]<impact["cue"]<follow["cue"]
        assert e["contactPose"]==release["contactPose"]==impact["pose"]
        assert impact["pose"]==live[z]["contact"] or any(v[0]==impact["pose"] for k,v in c["exchanges"].items() if k.startswith("catch-"))
        arc=next((a for a in arcs if a["zone"]==z and a["t"]==e["t"]),None)
        assert bool(arc)==(kind=="parry")
        if arc:assert arc["to"]==impact["pose"]
        if not impact.get("rgba"):result["issues"].append({"missingRGBA":impact["pose"]})
        row.update({"release":release["t"],"flight":release["dur"],"lead":lead,"impact":impact,"after":follow,
                    "regional":bool(live[z].get("regional")),"dedicatedLead":lead["pose"]==live[z]["prepare"],
                    "dedicatedRecovery":follow["pose"]==live[z]["recover"],"parryArc":bool(arc)})
    print(name,",".join(s["kind"] for s in result["shots"]),result["issues"],flush=True)
    return result

if __name__=="__main__":
    keys=sys.argv[1:] or [r["key"] for r in load(root/"index.json")["rows"]]
    rows=[check(k) for k in keys]
    events=[e for r in rows for e in r["shots"]]
    summary={"counts":dict(Counter(e["kind"] for e in events)),
             "catches":sum(e["kind"] in ("guard","parry") for e in events),"parryArcs":sum(e.get("parryArc",False) for e in events),
             "regional":sum(e.get("regional",False) for e in events),
             "flagged":[r["key"] for r in rows if r["issues"]]}
    (root/"defense.json").write_text(json.dumps({"summary":summary,"runs":rows},ensure_ascii=False,indent=2),encoding="utf8")
    print(summary)
    if summary["flagged"]:raise SystemExit("Pose(s) missing")
