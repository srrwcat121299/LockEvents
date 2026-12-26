"""Works out CROWD in life.js: who is out in the towns of Viet Nam, hour by hour, in % of the people aged 15 to 64.

    python rear/people.py 4_diary_main.csv

From the diaries of the Vietnam Time Use Survey 2022 (General Statistics Office, World Bank), as found in
github.com/srrwcat121299/Vietnam-time-use-visualization. They do not tell the day of the week. So a weekday is everybody,
and a Sunday those who neither worked nor studied that day, without the way to school with the children.
"""
import csv, re, sys
from collections import Counter, defaultdict

TRAVEL = {1: "work", 2: "work", 3: "work", 4: "work", 5: "work", 7: "school", 9: "school", 6: "market"}  # else "trip"
HOME, SHOP, VEHICLE, PUBLIC = "1", "4", "6", "7"

people = defaultdict(list)
with open(sys.argv[1], encoding="latin-1", newline="") as file:
    for row in csv.DictReader(file):
        if row["Urban_Rural"] == "1":
            people[row["ID"]].append((int(row["BEGIN"]), int(row["END"]), int(row["Q401"]), row["Q403"]))


def is_free(diary):
    return not any(code // 100 in (1, 2, 3, 4, 5, 9) and code % 100 != 98 for _, _, code, _ in diary)


def share(diaries, free):
    """{what: % of the people in each hour from 0 to 23}"""
    out = Counter()
    for begin, end, code, place in (entry for diary in diaries for entry in diary):
        kinds = [TRAVEL.get(code // 100, "trip")] if place == VEHICLE else ["shop"] if place == SHOP else []
        if code // 100 == 13 and place not in (HOME, VEHICLE):
            kinds.append("sport")
        elif place == PUBLIC:
            kinds.append("stroll")
        if code == 1502 and place in (SHOP, PUBLIC):
            kinds.append("eat")
        for hour in range(begin // 60, (end + 59) // 60):
            for kind in kinds:
                out[kind, hour % 24] += min(end, hour * 60 + 60) - max(begin, hour * 60)
    return {kind: [0 if free and kind == "school" else round(out[kind, hour] / 60 / len(diaries) * 100, 1) for hour in range(24)]
            for kind in ("work", "school", "market", "trip", "shop", "eat", "sport", "stroll")}


week, sunday = share(people.values(), False), share([d for d in people.values() if is_free(d)], True)
print(f"// {len(people)} people, {sum(map(is_free, people.values()))} of them free")
for kind in week:
    print(re.sub(r"\b0(?=\.[1-9])|\.0\b|(?<=,) (?=[\d[])", "", f"  {kind}: [{week[kind]}, {sunday[kind]}],"))
