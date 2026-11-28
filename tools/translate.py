#!/usr/bin/env python3
"""Переводит английские подписи страниц мастеров на украинский и русский (модели OPUS-MT, работают без интернета-API).

Запускается в GitHub Actions (.github/workflows/translate.yml): там можно скачать модели с huggingface.co.
Вход:  data/tr/todo-<язык>.json  ({текст: вид}, пишет `node tools/apply_tr.mjs --dump`)
Выход: data/tr/<язык>.json        ({английский текст: перевод}), дополняется, уже переведённое не трогается.
"""
import json, os, re, sys, time
import ctranslate2
from transformers import MarianTokenizer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MODELS = {"uk": ["Helsinki-NLP/opus-mt-en-uk"], "ru": ["Helsinki-NLP/opus-mt-en-ru"]}
CT2 = os.environ.get("CT2_DIR", "/tmp/ct2")
SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"“(«])")
CYR = re.compile(r"[А-Яа-яЁёІіЇїЄєҐґ]")


def model(lang):
    for name in MODELS[lang]:
        out = os.path.join(CT2, name.replace("/", "_"))
        if not os.path.exists(os.path.join(out, "model.bin")):
            r = os.system(f"ct2-transformers-converter --model {name} --output_dir {out} --quantization int8 --force")
            if r:
                continue
        tok = MarianTokenizer.from_pretrained(name)
        return ctranslate2.Translator(out, device="cpu", inter_threads=1, intra_threads=os.cpu_count() or 4), tok
    sys.exit(f"нет модели для {lang}")


def tidy(src, out):
    out = out.strip()
    # короткие подписи: без лишней точки в конце и с заглавной буквы, как в оригинале
    if not src.rstrip().endswith(".") and out.endswith(".") and not out.endswith("..."):
        out = out[:-1]
    if src[:1].isupper() and out[:1].islower():
        out = out[:1].upper() + out[1:]
    return out


def run(lang):
    todo_f = os.path.join(ROOT, "data", "tr", f"todo-{lang}.json")
    out_f = os.path.join(ROOT, "data", "tr", f"{lang}.json")
    todo = json.load(open(todo_f, encoding="utf-8"))
    done = json.load(open(out_f, encoding="utf-8")) if os.path.exists(out_f) else {}
    texts = [s for s in todo if s not in done]
    if not texts:
        print(lang, "всё переведено"); return
    tr, tok = model(lang)
    # длинные тексты режем на предложения, переводим всё одним списком (короткие вперёд — быстрее)
    parts, owners = [], []
    for i, s in enumerate(texts):
        for p in (SENT.split(s) if len(s) > 200 else [s]):
            parts.append(p); owners.append(i)
    order = sorted(range(len(parts)), key=lambda k: len(parts[k]))
    res = [None] * len(parts)
    t0, B = time.time(), 2000
    for a in range(0, len(order), B):
        idx = order[a:a + B]
        toks = [tok.convert_ids_to_tokens(tok.encode(parts[k], truncation=True, max_length=400)) for k in idx]
        outs = tr.translate_batch(toks, max_batch_size=64, beam_size=3, max_decoding_length=400)
        for k, o in zip(idx, outs):
            res[k] = tok.decode(tok.convert_tokens_to_ids(o.hypotheses[0]), skip_special_tokens=True)
        print(f"{lang}: {min(a + B, len(order))}/{len(order)} за {time.time() - t0:.0f} c", flush=True)
    joined = {}
    for k, i in enumerate(owners):
        joined.setdefault(i, []).append(res[k])
    for i, s in enumerate(texts):
        out = tidy(s, " ".join(joined[i]))
        if out and CYR.search(out) and len(out) < len(s) * 3 + 20:
            done[s] = out
    json.dump(done, open(out_f, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    print(lang, "готово:", len(done))


if __name__ == "__main__":
    for lang in (sys.argv[1:] or ["uk", "ru"]):
        run(lang)
