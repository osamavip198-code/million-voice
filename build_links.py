import json
from urllib.parse import quote

base_url = "https://x.com/hashtag/100%D9%85%D9%84%D9%8A%D9%88%D9%86_%D8%B5%D9%88%D8%AA"
campaign = "million_voice_caravans"
branches = ["عام", "جدة", "الرياض"]
channels = ["whatsapp", "x", "telegram", "copy"]

items = []
for b in branches:
    for c in channels:
        content = f"{b}_{c}"
        full_url = f"{base_url}?utm_source={c}&utm_medium=share&utm_campaign={campaign}&utm_content={quote(content)}"
        items.append({
            "branch": b,
            "channel": c,
            "utm_source": c,
            "utm_medium": "share",
            "utm_campaign": campaign,
            "utm_content": content,
            "url": full_url
        })

with open("campaign-links.json", "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=2)

print("COUNT:", len(items))
print(json.dumps(items[:3], ensure_ascii=False, indent=2))
