#!/usr/bin/env python3
"""PC-side implementation of Muse validate_site_data.py rules (extended for AI Wish Pool).

Rules:
  feed.json:        each item title+url non-empty; candidate_status in show|hold|exclude; url unique;
                    top-level updated_at present and ISO-parseable.
  data/tips.json:   each item status==published and bilingual_ready==true.
  data/long.json:   each item id, published_at, url and title.zh, title.en non-empty.
  data/wishes.json: top-level schema_version/updated_at/items only; strict privacy key/value hard block;
                    items whitelist; id ^WISH-\\d{3,}$ unique; status strictly in_progress|fulfilled;
                    format strictly tip|long; bilingual wish.zh/wish.en non-empty; fulfilled requires
                    valid fulfilled_at (>= selected_at), safe same-site article_url, bilingual article_title.
  missing file / JSON parse failure = alarm.
Usage: python validate_site_data.py <repo_root>
Exit 0 = all pass, 1 = alarms. Prints short JSON summary.
"""
import datetime, json, pathlib, re, sys

ALLOWED_STATUS = {"show", "hold", "exclude"}
SOURCE_DOMAINS = {"sspai.com": "少数派", "smzdm.com": "什么值得买"}

WISHES_TOP_KEYS = {"schema_version", "updated_at", "items"}
WISHES_ITEM_KEYS = {
    "id",
    "status",
    "format",
    "wish",
    "summary",
    "anonymity",
    "display_name",
    "selected_at",
    "fulfilled_at",
    "article_url",
    "article_title",
}
WISHES_ANONYMITY = {"nickname", "anonymous"}
WISHES_STATUS = {"in_progress", "fulfilled"}
WISHES_FORMAT = {"tip", "long"}
WISHES_BILINGUAL_KEYS = {"zh", "en"}
WISH_ID_RE = re.compile(r"^WISH-\d{3,}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

PRIVACY_EXACT_KEYS = {
    "contact",
    "contacts",
    "contact_info",
    "email",
    "mail",
    "e_mail",
    "phone",
    "mobile",
    "tel",
    "telephone",
    "wechat",
    "weixin",
    "wx",
    "wxid",
    "xiaohongshu",
    "xhs",
    "qq",
    "telegram",
    "raw_scene",
    "raw_wish",
    "raw_goal",
    "raw_tried",
    "raw_text",
    "raw_input",
    "scene",
    "tried",
    "ip",
    "client_ip",
    "ip_hash",
    "sub_id",
    "real_name",
    "author_name",
    "submitter",
    "company",
    "platform",
    "platform_nickname",
    "raw_nickname",
    "comment_confirmed",
    "goal",
}
PRIVACY_SUBSTRINGS = ("contact", "email", "phone", "wechat", "weixin", "raw_")
EMAIL_VALUE_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
CN_MOBILE_VALUE_RE = re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")
SAFE_SITE_ORIGINS = ("https://superai.yygdao.com/", "https://qdaily.yygdao.com/")
URL_SCHEME_RE = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*:")


def items_of(d):
    return d.get("items") if isinstance(d, dict) else d


def nonempty(v):
    return v is not None and not (isinstance(v, str) and not v.strip())


def nonempty_str(v):
    return isinstance(v, str) and bool(v.strip())


def iso_ok(s):
    if not isinstance(s, str):
        return False
    try:
        datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))
        return True
    except ValueError:
        return False


def parse_date_ymd(s):
    if not isinstance(s, str) or not DATE_RE.match(s):
        return None
    try:
        return datetime.date.fromisoformat(s)
    except ValueError:
        return None


def safe_wish_article_url(u):
    if not nonempty_str(u):
        return False
    if u != u.strip() or any(c.isspace() for c in u):
        return False
    if ".." in u:
        return False
    if any(u.startswith(origin) for origin in SAFE_SITE_ORIGINS):
        return True
    low = u.lower()
    if low.startswith("//") or low.startswith("javascript:") or URL_SCHEME_RE.match(u):
        return False
    return True


def _scan_privacy_keys(node, path, alarms):
    if isinstance(node, dict):
        for k, v in node.items():
            key_str = str(k)
            low = key_str.lower()
            norm = low.replace("-", "_")
            is_forbidden = (
                low in PRIVACY_EXACT_KEYS
                or norm in PRIVACY_EXACT_KEYS
                or any(sub in low or sub in norm for sub in PRIVACY_SUBSTRINGS)
            )
            if is_forbidden:
                alarms.append(f"{path}: PRIVACY_KEY_FORBIDDEN: key {key_str!r} is forbidden in public data/wishes.json")
            _scan_privacy_keys(v, f"{path}.{key_str}", alarms)
    elif isinstance(node, list):
        for idx, item in enumerate(node):
            _scan_privacy_keys(item, f"{path}[{idx}]", alarms)


def _scan_privacy_values(node, path, alarms):
    if isinstance(node, str):
        if EMAIL_VALUE_RE.search(node):
            alarms.append(f"{path}: PRIVACY_VALUE_SUSPECTED: email pattern detected")
        if CN_MOBILE_VALUE_RE.search(node):
            alarms.append(f"{path}: PRIVACY_VALUE_SUSPECTED: 11-digit mobile phone pattern detected")
    elif isinstance(node, dict):
        for k, v in node.items():
            _scan_privacy_values(v, f"{path}.{k}", alarms)
    elif isinstance(node, list):
        for idx, item in enumerate(node):
            _scan_privacy_values(item, f"{path}[{idx}]", alarms)


def _validate_bilingual_obj(obj, tag, field_name, alarms):
    if not isinstance(obj, dict):
        alarms.append(f"{tag}: {field_name} missing or not an object")
        return
    extra = sorted(set(obj.keys()) - WISHES_BILINGUAL_KEYS)
    if extra:
        alarms.append(f"{tag}: {field_name} has unexpected keys: {extra}")
    if not nonempty_str(obj.get("zh")):
        alarms.append(f"{tag}: {field_name}.zh missing or empty")
    if not nonempty_str(obj.get("en")):
        alarms.append(f"{tag}: {field_name}.en missing or empty")


def validate_wishes(d, alarms, warns, stats):
    rel = "data/wishes.json"
    if not isinstance(d, dict):
        alarms.append(f"{rel}: top level must be object with schema_version, updated_at, items")
        _scan_privacy_keys(d, rel, alarms)
        return

    # 1. Privacy key hard block across the entire JSON tree
    _scan_privacy_keys(d, rel, alarms)

    # 2. Top-level schema validation
    extra_top = sorted(set(d.keys()) - WISHES_TOP_KEYS)
    if extra_top:
        alarms.append(f"{rel}: unexpected top-level keys: {extra_top}")

    sv = d.get("schema_version")
    if not nonempty_str(sv):
        alarms.append(f"{rel}: schema_version missing or not non-empty string: {sv!r}")
    elif sv != "1.0":
        warns.append(f"{rel}: schema_version {sv!r} differs from recommended '1.0'")

    if not iso_ok(d.get("updated_at")):
        alarms.append(f"{rel}: updated_at missing or not ISO time: {d.get('updated_at')!r}")

    its = d.get("items")
    if not isinstance(its, list):
        alarms.append(f"{rel}: items missing or not a list")
        return

    stats["wishes_items"] = len(its)

    # 3. Privacy value scan across items
    _scan_privacy_values(its, f"{rel}.items", alarms)

    # 4. Per-item validation
    seen_ids = {}
    for i, it in enumerate(its):
        item_id = it.get("id") if isinstance(it, dict) else None
        tag = f"{rel}[{i}]{':' + str(item_id) if isinstance(item_id, str) and item_id else ''}"
        if not isinstance(it, dict):
            alarms.append(f"{tag}: not an object")
            continue

        extra_keys = sorted(set(it.keys()) - WISHES_ITEM_KEYS)
        if extra_keys:
            alarms.append(f"{tag}: unexpected item keys: {extra_keys}")

        if not isinstance(item_id, str) or not WISH_ID_RE.match(item_id):
            alarms.append(f"{tag}: id missing or invalid (expected ^WISH-\\d{{3,}}$): {item_id!r}")
        else:
            if item_id in seen_ids:
                alarms.append(f"{tag}: duplicate id (also at [{seen_ids[item_id]}]): {item_id}")
            seen_ids.setdefault(item_id, i)

        status = it.get("status")
        if status not in WISHES_STATUS:
            alarms.append(f"{tag}: invalid status (only 'in_progress' or 'fulfilled' allowed): {status!r}")

        fmt = it.get("format")
        if fmt not in WISHES_FORMAT:
            alarms.append(f"{tag}: invalid format (only 'tip' or 'long' allowed): {fmt!r}")

        _validate_bilingual_obj(it.get("wish"), tag, "wish", alarms)

        if it.get("summary") is not None:
            _validate_bilingual_obj(it.get("summary"), tag, "summary", alarms)

        anonymity = it.get("anonymity")
        if anonymity is not None and anonymity not in WISHES_ANONYMITY:
            alarms.append(f"{tag}: invalid anonymity (only 'nickname' or 'anonymous' allowed): {anonymity!r}")

        dn = it.get("display_name")
        if anonymity == "anonymous" and dn is not None:
            alarms.append(f"{tag}: display_name must be null or omitted when anonymity is 'anonymous'")
        elif dn is not None:
            if isinstance(dn, str):
                if dn != dn.strip() or not (1 <= len(dn.strip()) <= 60):
                    alarms.append(f"{tag}: display_name string must be trimmed and 1..60 chars: {dn!r}")
            elif isinstance(dn, dict):
                _validate_bilingual_obj(dn, tag, "display_name", alarms)
                for lang in ("zh", "en"):
                    val = dn.get(lang)
                    if isinstance(val, str) and len(val.strip()) > 60:
                        alarms.append(f"{tag}: display_name.{lang} exceeds 60 chars: {len(val.strip())}")
            else:
                alarms.append(f"{tag}: display_name must be string, bilingual object, or null: {dn!r}")

        sel_raw = it.get("selected_at")
        sel_date = parse_date_ymd(sel_raw)
        if sel_date is None:
            alarms.append(f"{tag}: selected_at missing or invalid YYYY-MM-DD date: {sel_raw!r}")

        if status == "in_progress":
            for fld in ("fulfilled_at", "article_url", "article_title"):
                if it.get(fld) is not None:
                    alarms.append(f"{tag}: {fld} must be null when status is 'in_progress', got {it.get(fld)!r}")
        elif status == "fulfilled":
            ful_raw = it.get("fulfilled_at")
            ful_date = parse_date_ymd(ful_raw)
            if ful_date is None:
                alarms.append(f"{tag}: fulfilled_at missing or invalid YYYY-MM-DD date: {ful_raw!r}")
            elif sel_date is not None and ful_date < sel_date:
                alarms.append(f"{tag}: fulfilled_at ({ful_raw}) cannot be earlier than selected_at ({sel_raw})")

            art_url = it.get("article_url")
            if not safe_wish_article_url(art_url):
                alarms.append(f"{tag}: article_url missing or unsafe/outside site: {art_url!r}")

            _validate_bilingual_obj(it.get("article_title"), tag, "article_title", alarms)


def load(p, alarms, rel):
    if not p.exists():
        alarms.append(f"{rel}: file missing")
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        alarms.append(f"{rel}: json parse error: {e}")
        return None


def main(root):
    root = pathlib.Path(root)
    alarms, warns, stats = [], [], {}

    # ---- feed.json
    d = load(root / "feed.json", alarms, "feed.json")
    if d is not None:
        if not isinstance(d, dict):
            alarms.append("feed.json: top level must be object with items/updated_at")
        else:
            if not iso_ok(d.get("updated_at")):
                alarms.append(f"feed.json: updated_at missing or not ISO time: {d.get('updated_at')!r}")
            its = items_of(d)
            if not isinstance(its, list):
                alarms.append("feed.json: items missing or not a list")
                its = []
            stats["feed_items"] = len(its)
            seen = {}
            for i, it in enumerate(its):
                u = it.get("url") if isinstance(it, dict) else None
                tag = f"feed.json[{i}]"
                if not isinstance(it, dict):
                    alarms.append(f"{tag}: not an object"); continue
                if not nonempty(it.get("title")):
                    alarms.append(f"{tag}: missing title")
                if not nonempty(u):
                    alarms.append(f"{tag}: missing url")
                cs = it.get("candidate_status")
                if cs not in ALLOWED_STATUS:
                    alarms.append(f"{tag}: candidate_status missing/invalid: {cs!r}")
                if nonempty(u):
                    if u in seen:
                        alarms.append(f"{tag}: duplicate url (also at [{seen[u]}]): {u}")
                    seen.setdefault(u, i)
                    host = u.split("/")[2].lower() if "://" in u and len(u.split("/")) > 2 else ""
                    if not any(host == k or host.endswith("." + k) for k in SOURCE_DOMAINS) and "bilibili.com" not in host:
                        warns.append(f"{tag}: url domain outside whitelist: {host}")
            if len(its) > 20:
                warns.append(f"feed.json: {len(its)} items > 20 (keep latest 20)")

    # ---- data/tips.json
    d = load(root / "data" / "tips.json", alarms, "data/tips.json")
    if d is not None:
        its = items_of(d)
        if not isinstance(its, list):
            alarms.append("data/tips.json: items missing or not a list"); its = []
        stats["tips_items"] = len(its)
        for i, it in enumerate(its):
            tag = f"data/tips.json[{i}]{':' + str(it.get('id')) if isinstance(it, dict) and it.get('id') else ''}"
            if not isinstance(it, dict):
                alarms.append(f"{tag}: not an object"); continue
            if it.get("status") != "published":
                alarms.append(f"{tag}: status != published: {it.get('status')!r}")
            if it.get("bilingual_ready") is not True:
                alarms.append(f"{tag}: bilingual_ready != true: {it.get('bilingual_ready')!r}")

    # ---- data/long.json
    d = load(root / "data" / "long.json", alarms, "data/long.json")
    if d is not None:
        its = items_of(d)
        if not isinstance(its, list):
            alarms.append("data/long.json: items missing or not a list"); its = []
        stats["long_items"] = len(its)
        for i, it in enumerate(its):
            tag = f"data/long.json[{i}]{':' + str(it.get('id')) if isinstance(it, dict) and it.get('id') else ''}"
            if not isinstance(it, dict):
                alarms.append(f"{tag}: not an object"); continue
            for f in ("id", "published_at", "url"):
                if not nonempty(it.get(f)):
                    alarms.append(f"{tag}: missing {f}")
            t = it.get("title")
            if not isinstance(t, dict):
                alarms.append(f"{tag}: title missing or not object")
            else:
                if not nonempty(t.get("zh")):
                    alarms.append(f"{tag}: title.zh missing/empty")
                if not nonempty(t.get("en")):
                    alarms.append(f"{tag}: title.en missing/empty")

    # ---- data/wishes.json
    d = load(root / "data" / "wishes.json", alarms, "data/wishes.json")
    if d is not None:
        validate_wishes(d, alarms, warns, stats)

    ok = not alarms
    print(json.dumps({"ok": ok, "alarms": alarms, "warnings": warns, "stats": stats}, ensure_ascii=False))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
