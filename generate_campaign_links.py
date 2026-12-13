#!/usr/bin/env python3
"""إنشاء روابط مشاركة UTM للحملة باستخدام مكتبات بايثون القياسية فقط."""

import argparse
import csv
import json
import re
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

DEFAULT_CHANNELS = ["whatsapp", "x", "telegram", "copy"]
DEFAULT_MESSAGE = "أشارككم حملة «100 مليون صوت من أجل إدخال الكرفانات إلى غزة». شاركوا الرابط وساعدوا الرسالة توصل أبعد:"


def slug(value: str) -> str:
    value = value.strip().lower()
    value = re.sub(r"[^\w-]+", "_", value, flags=re.UNICODE).strip("_")
    return value or "campaign"


def build_url(base_url: str, channel: str, subcampaign: str, campaign: str) -> str:
    parts = urlsplit(base_url)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    query.update({
        "utm_source": slug(channel),
        "utm_medium": "share",
        "utm_campaign": slug(campaign),
        "utm_content": f"{slug(subcampaign)}_{slug(channel)}",
    })
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="طباعة أو حفظ روابط UTM ونصوص المشاركة للحملة.")
    parser.add_argument("--base-url", required=True, help="الرابط الرسمي الأساسي للحملة، مثال: https://example.org/campaign")
    parser.add_argument("--campaign", default="million_voice_caravans", help="اسم الحملة الرئيسي المستخدم في utm_campaign")
    parser.add_argument("--channel", action="append", dest="channels", help="قناة واحدة؛ كرر الخيار لعدة قنوات. الافتراضي: whatsapp,x,telegram,copy")
    parser.add_argument("--subcampaign", action="append", dest="subcampaigns", help="اسم حملة فرعية؛ كرر الخيار لعدة حملات. الافتراضي: general")
    parser.add_argument("--message", default=DEFAULT_MESSAGE, help="نص المشاركة قبل الرابط")
    parser.add_argument("--output", help="مسار ملف JSON أو CSV. عند عدم تحديده، تطبع النتائج في الطرفية.")
    parser.add_argument("--format", choices=("json", "csv"), help="صيغة الإخراج؛ تستنتج من امتداد الملف عند إغفالها")
    args = parser.parse_args()
    parts = urlsplit(args.base_url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        parser.error("--base-url يجب أن يكون رابطاً كاملاً يبدأ بـ http:// أو https://")
    args.channels = args.channels or DEFAULT_CHANNELS
    args.subcampaigns = args.subcampaigns or ["general"]
    if args.output:
        inferred = Path(args.output).suffix.lower().lstrip(".")
        args.format = args.format or (inferred if inferred in ("json", "csv") else None)
        if args.format is None:
            parser.error("حدد --format json أو csv، أو استخدم امتداد .json/.csv للملف")
    return args


def generate(args: argparse.Namespace) -> list[dict[str, str]]:
    records = []
    for subcampaign in args.subcampaigns:
        for channel in args.channels:
            tracked_url = build_url(args.base_url, channel, subcampaign, args.campaign)
            records.append({
                "channel": channel,
                "subcampaign": subcampaign,
                "campaign": args.campaign,
                "url": tracked_url,
                "message": f"{args.message}\n{tracked_url}",
            })
    return records


def main() -> int:
    args = parse_args()
    records = generate(args)
    if not args.output:
        for item in records:
            print(f"[{item['channel']} | {item['subcampaign']}]\nالرابط: {item['url']}\nرسالة المشاركة:\n{item['message']}\n")
        return 0

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if args.format == "json":
        output_path.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    else:
        with output_path.open("w", encoding="utf-8-sig", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=["channel", "subcampaign", "campaign", "url", "message"])
            writer.writeheader()
            writer.writerows(records)
    print(f"تم حفظ {len(records)} رابطاً في: {output_path}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
