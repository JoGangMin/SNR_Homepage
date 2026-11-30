"""시안 페이지 만들기: python3 mockup/build.py
mockup/src/layout.html(공통 헤더·푸터)에 mockup/src/pages/*.html(페이지 본문)을 끼워 mockup/*.html을 만든다.
실제 사이트에서는 쓰는 프레임워크의 레이아웃 기능이 이 일을 한다. 의존성 없음."""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
NAV = [("mixing", "믹싱"), ("mastering", "마스터링"), ("recording", "녹음"),
       ("works", "작업"), ("studio", "스튜디오"), ("contact", "견적·문의")]
SCRIPTS = {"works": "works-data.js|../design-system/js/works-index.js", "ab": "../design-system/js/ab-player.js",
           "brief": "../design-system/js/brief.js", "faq": "../design-system/js/faq.js", "noise": "../design-system/js/noise-signal.js"}

layout = (ROOT / "src/layout.html").read_text(encoding="utf-8")
for src in sorted((ROOT / "src/pages").glob("*.html")):
    text = src.read_text(encoding="utf-8")
    meta = dict(re.findall(r"^(\w+):\s*(.+)$", re.match(r"<!--(.*?)-->", text, re.S).group(1), re.M))
    body = re.sub(r"^<!--.*?-->\s*", "", text, flags=re.S).rstrip()
    key = src.stem
    nav = "".join('<a href="%s.html"%s>%s</a>' % (k, ' aria-current="page"' if k == key or (k == "contact" and key == "faq") else "", label) for k, label in NAV)
    files = ["../design-system/js/signal.js", "../design-system/js/nav.js"]
    for s in meta.get("scripts", "").split():
        files += SCRIPTS[s].split("|")
    out = (layout.replace("{{title}}", meta["title"]).replace("{{description}}", meta.get("description", ""))
           .replace("{{nav}}", nav).replace("{{page}}", key).replace("{{body}}", body)
           .replace("{{scripts}}", "\n".join('<script src="%s"></script>' % f for f in files)))
    (ROOT / (key + ".html")).write_text(out, encoding="utf-8")
    print("mockup/%s.html" % key)
