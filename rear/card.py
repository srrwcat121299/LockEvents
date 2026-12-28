"""Builds the rear screen card: Xiaomi's own hourly weather card (clouds, rain, icons) in a new layout, over Ho Chi Minh
City by the hour and the weather (sky.js) and its people (life.js), with the upcoming events and the apps that have notifications, which this app
provides (Rear.kt).

    python rear/card.py build              rear/out/card.zip, from the weather card on the phone
    python rear/card.py list               the AI cards on the phone, one of which gives up its place
    python rear/card.py install ID         puts the card in the place of AI card ID; the original goes to rear/backup
    python rear/card.py restore ID         puts the original back

After install and restore, remove the card in the phone's rear screen settings and add it again.
Xiaomi's files are for your own phone only: rear/out and rear/backup stay out of git.
"""
import base64, json, re, subprocess, sys, zipfile
from pathlib import Path
from xml.dom import minidom

HERE = Path(__file__).parent
SOURCE, CARD, BACKUP = HERE / "out/weather.zip", HERE / "out/card.zip", HERE / "backup"
CITY = HERE / "out/city.zip"
BROWSERS = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
AI_CARDS = "/storage/emulated/0/Android/data/com.android.thememanager/files/MIUI/.ai_app"
TMP = "/data/local/tmp/rear-card.zip"

LEFT, RIGHT = 328, 944  # the camera is left of 296, on a screen of 976 x 596
ROWS, ROW_TOP, ROW_HEIGHT, ROW_GAP = 3, 270, 68, 6  # as many rows as Rear.kt sends; open water and the quay are below
HAS_WEATHER = "((#daily_info_count } 0) ** (#hourly_info_count } 0))"  # in MAML } is >, { is <, ** is and


# --- layout ---

def px(n):
    return f"({n} * #rk)"


def text(x, y, size, exp, more="", font="mipro-demibold"):
    """[y] is the baseline: MAML places the top of the line, which is about 1.05 sizes higher in this font."""
    return (f'<Text x="{x if isinstance(x, str) else px(x)}" y="{px(round(y - 1.05 * size, 1))}" size="{px(size)}" '
            f'textExp="{exp}" fontFamily="{font}" color="#ffffff" enableClip="false" {more}/>\n')


def weather():
    out = text(RIGHT, 60, 32, "(((#temperature + '°') + ' ') + @daily_description[0])",
               f'name="rear_weather" align="right" w="{px(310)}" ellipsis="true"')
    out += text(RIGHT, 102, 30, "(((@daily_tmp_high[0] + '°/') + @daily_tmp_low[0]) + '°')", 'align="right" alpha="210"')
    for i, x in enumerate((378, 550, 722, 894)):  # each about 100 wide, so the outer ones end where the event cards do
        out += text(x, 203, 26, f"@show_hourly_date_time_{i + 1}_mvyBYpJN", 'align="center" alpha="210"')
        out += (f'<Image srcExp="((\'assets/weather/\' + @show_hourly_weather_type_{i + 1}_mvyBYpJN) + \'.png\')" '
                f'x="{px(x - 30)}" y="{px(212)}" w="{px(44)}" h="{px(44)}" align="center"/>\n')
        out += text(x, 245, 30, f"@show_hourly_temperature_{i + 1}_mvyBYpJN")
    return f'    <Layer frameRate="-1">\n<Group visibility="{HAS_WEATHER}">\n{out}</Group>\n    </Layer>\n'


# After a touch, unless it became a swipe, the row of the date is hidden while the sentence of life.js stands there.
SINCE_TOUCH = "((#time_sys - #touch_begin_time) / 1000)"
SWIPED = " + ".join(f"((#touch_{a} - #touch_begin_{a}) * (#touch_{a} - #touch_begin_{a}))" for a in "xy")
BESIDE_SMOKE = (f"ifelse((({SWIPED}) }} ((576 * #rk) * #rk)),255,(255 * max(0,min(1,max("
                f"(#rear_quiet - ({SINCE_TOUCH} / 0.3)),(({SINCE_TOUCH} - 5) / 0.6))))))")


# The events lie on clear glass, so that the river shows through: their words need a shadow to stand out.
SHADOW = 'shadowRadius="5" shadowDx="0" shadowDy="1" shadowColor="#D9080C2C"'


def clock_apps_events():
    out = text(LEFT, 104, 98, "formatDate(ifelse(#time_format,'HH:mm','h:mm'),#time_sys)", font="mipro-medium")
    out += f'<Group alpha="{BESIDE_SMOKE}">\n'
    out += text(LEFT, 148, 29, "formatDate('EEEE, dd/MM',#time_sys)")

    out += text(RIGHT, 147, 26, "('+' + int(#rear_app_count - 5))", 'align="right" visibility="(#rear_app_count } 5)"')
    for i in range(5):
        left = f"(((({RIGHT + 8} - ifelse((#rear_app_count }} 5),50,0)) - ((min(#rear_app_count,5) - {i}) * 46))) * #rk)"
        out += (f'<Image srcType="ApplicationIcon" srcExp="@rear_app[{i}]" x="{left}" y="{px(118)}" w="{px(38)}" '
                f'h="{px(38)}" visibility="(#rear_app_count }} {i})"/>\n')
    out += "</Group>\n"

    for i in range(ROWS):
        top = ROW_TOP + i * (ROW_HEIGHT + ROW_GAP)
        mid = top + ROW_HEIGHT / 2
        # A message ("no events", "no permission") has no date: its text starts at the left.
        title_x = f"(ifelse(strIsEmpty(@rear_day[{i}]),{LEFT + 24},454) * #rk)"
        out += f'<Group visibility="(#rear_event_count }} {i})">\n'
        out += (f'<Rectangle x="{px(LEFT)}" y="{px(top)}" w="{px(RIGHT - LEFT)}" h="{px(ROW_HEIGHT)}" '
                f'cornerRadiusExp="{px(24)}" fillColor="#12FFFFFF" strokeColor="#42FFFFFF" weight="{px(1.5)}" strokeAlign="center"/>\n')
        out += text(381, mid - 10, 18, f"@rear_day[{i}]", f'align="center" alpha="215" {SHADOW}')
        out += text(381, mid + 20, 29, f"@rear_date[{i}]", f'align="center" {SHADOW}')
        out += (f'<Rectangle x="{px(426)}" y="{px(mid - 7)}" w="{px(14)}" h="{px(14)}" cornerRadiusExp="{px(7)}" '
                f'fillColor="@rear_color_{i}" visibility="(! strIsEmpty(@rear_day[{i}]))"/>\n')
        out += text(RIGHT - 22, mid + 9, 25, f"@rear_when[{i}]", f'name="rear_when_{i}" align="right" alpha="225" {SHADOW}')
        out += text(title_x, mid + 11, 31, f"@rear_title[{i}]",
                    f'{SHADOW} ellipsis="true" w="((({RIGHT - 42} * #rk) - {title_x}) - #rear_when_{i}.text_width)"')
        out += "</Group>\n"
    return f'  <Group>\n  <Layer frameRate="-1">\n{out}  </Layer>\n  </Group>\n'


VARIABLES = '  <Var name="rk" type="number" expression="(#view_width / 976)"/>\n' + "".join(
    f'  <Var name="rear_{name}" size="{size}" type="string[]" const="true"/>\n'
    for name, size in dict(day=ROWS, date=ROWS, color=ROWS, title=ROWS, when=ROWS, app=5).items()
) + "".join(
    f'  <Var name="rear_{name}_count" type="number" expression="0" const="true"/>\n' for name in ("event", "app")
) + """  <Var name="rear_touch" type="number" expression="0" const="true"/>
  <Var name="rear_quiet" type="number" expression="1" const="true"/>
  <Var name="rear_watch_touch" expression="#touch_begin_time" threshold="1">
    <Trigger>
      <VariableCommand name="rear_quiet" expression="ifelse(((#touch_begin_time - #rear_touch) { 5600),0,1)" type="number"/>
      <VariableCommand name="rear_touch" expression="#touch_begin_time" type="number"/>
    </Trigger>
  </Var>
""" + "".join(f'  <Var name="rear_color_{i}" type="string" expression="@rear_color[{i}]"/>\n' for i in range(ROWS))


# --- the city behind it ---

KINDS = ["clear", "cloud", "over", "rain", "storm", "fog"]
# Xiaomi's weather types 0 to 25 as KINDS: 4-7 are the heavy rains and thunder, 13-17 snow, 18-24 dust and haze (22 hail).
KIND_OF_TYPE = [0, 1, 2, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 5, 5, 5, 5, 4, 5, 5, 3]
# The hours of the pictures on a day with sunrise at 6.13 and sunset at 17.63; real days are stretched to that. Close
# together where the light changes fast. The first one also serves from NIGHT to its own hour.
RISE, SET, NIGHT = 6.13, 17.63, 20.2
TIMES = [4.2, 5.0, 5.6, 6.3, 7.4, 9.5, 12, 15, 16.7, 17.5, 18.2, 19.0]
DAY_MS = 86400000


def of_today(ms):
    """After sunrise the weather app already gives the one of tomorrow, as 30:08."""
    return f"ifelse(({ms} }}= {DAY_MS}),({ms} - {DAY_MS}),{ms})"


SKY = dict(
    rise=f"ifelse((#sunset == 0),360,({of_today('#sunrise')} / 60000))",
    set=f"ifelse((#sunset == 0),1080,({of_today('#sunset')} / 60000))",
    now="((#hour24 * 60) + #minute)",
    up="((#sky_now }= #sky_rise) ** (#sky_now { #sky_set))",
    part="ifelse(#sky_up,((#sky_now - #sky_rise) / (#sky_set - #sky_rise)),"
         "(((#sky_now - #sky_set) + ifelse((#sky_now { #sky_set),1440,0)) / ((1440 - #sky_set) + #sky_rise)))",
    hour=f"ifelse(#sky_up,({RISE} + (#sky_part * {SET - RISE:.2f})),({SET} + (#sky_part * {24 + RISE - SET:.2f})))",
    turn=f"ifelse((#sky_hour }}= {24 + TIMES[0]}),(#sky_hour - 24),#sky_hour)",
    a="int(" + "(" * (len(TIMES) - 2) + " + ".join(
        f"ifelse((#sky_turn }}= {t}),1,0)" + (")" if i else "") for i, t in enumerate(TIMES[1:])) + ")",
    b=f"ifelse((#sky_a == {len(TIMES) - 1}),0,int((#sky_a + 1)))",
    mix="min(1,((#sky_turn - #sky_from[#sky_a]) / #sky_long[#sky_a]))",
    high="((4 * #sky_part) * (1 - #sky_part))",
    # The glow of the sun starts before it rises and stays a while after it has set.
    light="(max(0,min(1,((#sky_turn - 5.2) / 0.9))) * max(0,min(1,((18.5 - #sky_turn) / 0.9))))",
    x="ifelse(#sky_up,(464 + (#sky_part * 344)),ifelse((#sky_turn { 12),464,808))",
    y="ifelse(#sky_up,(345 - (#sky_high * 365)),345)",
    type="num(@daily_weather_type[0])",
    kind="#sky_kinds[#sky_type]",
    weekday="#day_of_week",  # 1 is Sunday
    # Half as strong behind clouds, a glow only in fog, none in rain.
    sun="ifelse((#sky_kind == 0),1,ifelse(((#sky_kind == 1) || (#sky_kind == 5)),0.55,0))",
)


def numbers(name, values):
    return f'  <Var name="{name}" type="number[]" values="{",".join(f"{v:g}" for v in values)}" const="true"/>\n'


SKY_VARIABLES = numbers("sky_kinds", KIND_OF_TYPE) + numbers("sky_from", TIMES) + numbers(
    "sky_long", [b - a for a, b in zip(TIMES, TIMES[1:] + [NIGHT])]
) + "".join(f'  <Var name="sky_{name}" type="number" expression="{exp}"/>\n' for name, exp in SKY.items())


def picture(src, x, y, w, h, more=""):
    return f'    <Image srcExp="{src}" x="{x}" y="{y}" w="{w}" h="{h}" {more}/>\n'


def both(layer):
    """The picture of the last hour and over it, ever stronger, the one of the next. It needs no animation: so it also
    goes on, once a minute, while the screen is dimmed."""
    src = "((((('assets/city/%s_' + #sky_kind) + '_') + #sky_%s)) + '.webp')"
    full = (0, 0, "#view_width", "#view_height")
    return picture(src % (layer, "a"), *full) + picture(src % (layer, "b"), *full, 'alpha="(255 * #sky_mix)"')


def sprite(name, x, y, w, h, alpha):
    return picture(f"'assets/city/{name}.webp'", f"({x} * #rk)", f"({y} * #rk)", f"({w} * #rk)", f"({h} * #rk)",
                   f'alpha="{alpha}" visibility="({alpha} }} 0)"')


def behind_clouds():
    disc = "(50 + (34 * (1 - #sky_high)))"
    return both("sky") + "".join(
        sprite(name, "(#sky_x - 300)", "(#sky_y - 300)", 600, 600, f"(((255 * #sky_light) * #sky_sun) * {part})")
        for name, part in dict(sun_low="(1 - #sky_high)", sun_high="#sky_high").items()
    ) + sprite("sun", f"(#sky_x - ({disc} / 2))", f"(#sky_y - ({disc} / 2))", disc, disc,
               # High up it is only a glow: its disc would lie under the clock.
               "((((240 * #sky_up) * #sky_sun) * (#sky_kind != 5)) * max(0,min(1,((#sky_y - 150) / 50))))"
    ) + sprite("moon", "(513 + (30 * (1 - #sky_high)))", "(175 - (192 * #sky_high))", 150, 150,
               "((((255 * (1 - #sky_up)) * (1 - #sky_light)) * #sky_sun) * (#sky_kind != 5))")


def before_clouds():
    return "  <Group>\n" + both("city") + sprite(
        "glint", "(#sky_x - 80)", 302, 160, 290, "(((255 * #sky_up) * #sky_sun) * (#sky_kind != 5))"
    ) + '    <Layer frameRate="-1">\n' + sprite(  # lightning strikes Landmark 81 now and then while the screen is lit
        "bolt", 486, 0, 300, 220,
        "ifelse((((#sky_type == 7) ** (! eqs(@aod_desk_state,'1'))) ** ((#time_sys - (int((#time_sys / 4000)) * 4000)) { 170)),255,0)"
    ) + "    </Layer>\n  </Group>\n"


def life():
    """Xiaomi's AI cards draw this way too. In the dimmed state it stands still, but for a new picture each minute."""
    script = (HERE / "life.js").read_text("utf8")
    assert "]]>" not in script
    return ('  <JsCanvas name="rear_life" x="0" y="0" w="#view_width" h="#view_height" frameRate="30" aodRefresh="minute" '
            'aodEnterHold="800">\n' + "".join(f'    <HostVar name="{v}" type="number"/>\n' for v in ("sky_turn", "sky_kind", "sky_type", "sky_now", "sky_weekday"))
            + f"    <Script><![CDATA[\n{script}]]></Script>\n  </JsCanvas>\n")


def check_sky():
    """Works the expressions out for each minute of a day, before and after the weather app moves on to tomorrow."""
    def python(exp):
        for a, b in (("}", ">"), ("{", "<"), ("**", " and "), ("ifelse(", "IF("), ("#sky_kinds", "KIND_OF_TYPE"),
                     ("num(@daily_weather_type[0])", "1"), ("#sky_from", "TIMES"), ("#sky_long", "LONG")):
            exp = exp.replace(a, b)
        return re.sub(r"\(\s*\|\|", "(", exp).replace("||", " or ").replace("#", "")
    long = [b - a for a, b in zip(TIMES, TIMES[1:] + [NIGHT])]
    seen = {}
    for minute in range(1440):
        v = dict(IF=lambda c, a, b: a if c else b, TIMES=TIMES, LONG=long, KIND_OF_TYPE=KIND_OF_TYPE, minute=minute % 60,
                 hour24=minute // 60, day_of_week=1, sunset=63480000, sunrise=22080000 + (DAY_MS if minute >= 368 else 0))
        for name, exp in SKY.items():
            v["sky_" + name] = eval(python(exp), {"min": min, "max": max, "int": int}, v)
        assert 0 <= v["sky_mix"] <= 1 and v["sky_a"] in range(len(TIMES)) and 0 <= v["sky_high"] <= 1, (minute, v)
        assert bool(v["sky_up"]) == (368 <= minute < 1058), minute
        seen[minute] = v["sky_a"] + v["sky_mix"]
    assert 5.9 < seen[720] < 6.1 and seen[60] in (0, 12) and 8.5 < seen[1046] < 9.5, (seen[720], seen[60], seen[1046])
    jumps = [m for m in range(1440) if abs((seen[m] - seen[(m - 1) % 1440] + 6) % 12 - 6) > .1]
    assert not jumps, jumps


def draw_city():
    """Makes the pictures anew when sky.js or this file has changed."""
    if CITY.exists() and CITY.stat().st_mtime > max(f.stat().st_mtime for f in (HERE / "sky.js", Path(__file__))):
        return
    browser = next((b for b in BROWSERS if Path(b).exists()), None) or sys.exit("Needs Edge or Chrome to draw the city.")
    page = HERE / "out/sky.html"
    page.parent.mkdir(exist_ok=True)
    page.write_text(f"<meta charset=utf8><body><script>const TIMES={TIMES},KINDS={KINDS};</script>"
                    f"<script>{(HERE / 'sky.js').read_text('utf8')}</script>", "utf8")
    dom = subprocess.run([browser, "--headless=new", "--disable-gpu", f"--user-data-dir={HERE / 'out/browser'}", "--dump-dom",
                          page.as_uri()], capture_output=True, timeout=110).stdout.decode()
    pictures = re.findall(r"^(?:.*<body>)?(\w+) ([\w+/=]{40,})", dom, re.M)
    assert len(pictures) == 2 * len(KINDS) * len(TIMES) + 6, f"{len(pictures)} pictures"
    with zipfile.ZipFile(CITY, "w") as city:
        for name, data in pictures:
            city.writestr(f"assets/city/{name}.webp", base64.b64decode(data))


def binder(name, count, columns):
    variables = "".join(f'<Variable name="{v}" column="{c}" type="string[]"/>' for c, v in columns.items())
    return (f'    <ContentProviderBinder name="rear_{name}" uri="content://app.lockevents.rear/{name}" '
            f'columns="{",".join(columns)}" countName="{count}">{variables}'
            f'<Trigger><FunctionCommand target="handleFrameRate"/></Trigger></ContentProviderBinder>\n')


BINDERS = binder("events", "rear_event_count", dict(
    day="rear_day", date="rear_date", color="rear_color", title="rear_title", when_text="rear_when",
)) + binder("apps", "rear_app_count", dict(icon="rear_app"))


# --- Xiaomi's card, changed ---

def replace(xml, old, new):
    assert xml.count(old) == 1, f"{xml.count(old)} times in the weather card, has Xiaomi changed it? {old}"
    return xml.replace(old, new)


def section(xml, name):
    """The top-level group that Xiaomi's build marks with the name of its source file."""
    start = xml.index(f"<!-- {name}.vue -->")
    return xml.rindex("\n  <Group", 0, start) + 1, xml.index("\n  </Group>\n", start) + len("\n  </Group>\n")


def patch(xml):
    head = xml.index("\n", xml.index('<Var name="scale"')) + 1
    xml = xml[:head] + VARIABLES + xml[head:]

    # Its plain sky goes, and what animated the colours; its clouds drift between ours and the city.
    start = xml.index('    <Var name="watchSkyExpression')
    end = xml.index("  </Group>\n", xml.index('name="light_target"'))
    xml = xml[:start] + SKY_VARIABLES + behind_clouds() + xml[end:]
    xml = replace(xml, '  <Group step_id="#step_id">\n', before_clouds() + life() + '  <Group step_id="#step_id">\n')
    xml = replace(xml, '<Group folmeMode="true" name="cloud_target">', '<Group alpha="130"><Group folmeMode="true" name="cloud_target">')
    cloud = xml.index("    </Group>\n  </Group>\n", xml.index('name="cloud_target"')) + len("    </Group>")
    xml = xml[:cloud] + "</Group>" + xml[cloud:]
    # Its clouds drift for six seconds only, when the weather changes: let them go back and forth.
    xml = replace(xml, 'expression="((- #view_width) * 0.25)"', 'expression="((- #view_width) * 0.45)"')
    xml = replace(xml, 'expression="(((- #view_width) * 0.25) + (60 * #scale))"', 'expression="((- #view_width) * 0.05)"')
    xml = replace(xml, '<FolmeConfig name="folme_config_8" ease="1, 6000"/>',
                  """<FolmeConfig name="folme_config_8" ease="1, 60000" onComplete="'rear_clouds_back'"/>
    <Function name="rear_clouds_back">
      <FolmeCommand target="compute_x_target" config="'rear_clouds_config'" states="'folme_state_7'" command="to"/>
    </Function>
    <FolmeConfig name="rear_clouds_config" ease="1, 60000" onComplete="'folme_oncomplete_8'"/>""")
    # A bright day needs more shade than its night did when the screen is dimmed.
    for old, new in (("* 255) * 0.3)\" folmeMode=\"true\" name=\"aod_bg_target\"", "* 255) * 0.55)\" folmeMode=\"true\" name=\"aod_bg_target\""),
                     ('name="folme_state_0" alpha="(255 * 0.3)"', 'name="folme_state_0" alpha="(255 * 0.55)"')):
        xml = replace(xml, old, new)

    # life.js draws the rain: Xiaomi's leaves out the thunderstorm and would fall twice elsewhere. Its snow stays.
    start = xml.index('<Var name="temp_element_pag_index_XAgiWFKo"')
    end = xml.index("\n", start)
    assert xml.count(",101,", start, end) == 3
    xml = xml[:start] + xml[start:end].replace(",101,", ",(- 1),") + xml[end:]

    # Xiaomi's bug: see of_today. By day it took tomorrow's sunrise for today's and showed the night, and moons by the hours.
    start, end = xml.index('<Function name="computeCurrentStepId">'), xml.index('<Function name="reqApi">')
    suns_of_today = lambda part: re.sub(r"#(?:sunrise|sunset)\b", lambda m: of_today(m[0]), part)
    xml = xml[:start] + suns_of_today(xml[start:end]) + xml[end:]
    xml, found = re.subn(r"\(num\(@hourly_date_time\[\d\]\) \{ #sunrise\) \|\| \(num\(@hourly_date_time\[\d\]\) \}= #sunset\)",
                         lambda m: re.sub(r"num\(@hourly_date_time\[\d\]\)", lambda n: of_today(n[0]), suns_of_today(m[0])), xml)
    assert found == 4, found

    # Its own texts go; the variables they are made from stay.
    start, end = section(xml, "Info")
    xml = xml[:xml.index("    <Layer", start)] + weather() + "  </Group>\n" + xml[end:]
    start, end = section(xml, "NoData")  # a plain sky; its texts would lie under the clock
    xml = xml[:start] + re.sub(r'\n      <Text[^>]*/>', "", xml[start:end]) + xml[end:]
    start, end = section(xml, "Time")
    xml = xml[:start] + clock_apps_events() + xml[end:]

    # The moving weather icon goes in front of the new weather text.
    start, end = section(xml, "Icon")
    icon, found = re.subn(
        r'<Group x="[^"]*" y="[^"]*" align="center" alignV="center">',
        f'<Group x="(({px(RIGHT - 38)}) - min(#rear_weather.text_width,{px(310)}))" y="{px(50)}" align="center" alignV="center">',
        xml[start:end])
    assert found == 1, "weather icon"
    xml = xml[:start] + icon + xml[end:]

    # An AI card has no setting for the city: this is the one the weather app is on.
    assert xml.count(" + @customEditLocalId)\"") == 2
    xml = xml.replace(" + @customEditLocalId)\"", " + '1')\"")

    xml = replace(xml, "  <VariableBinders>\n", "  <VariableBinders>\n" + BINDERS)
    refresh = '    <BinderCommand name="get_weather_daily_info" command="refresh"/>\n'
    return replace(xml, refresh, refresh + "".join(
        f'    <BinderCommand name="rear_{name}" command="refresh"/>\n' for name in ("events", "apps")))


def build():
    if not SOURCE.exists():
        fetch_weather_card()
    check_sky()
    draw_city()
    with zipfile.ZipFile(SOURCE) as source, zipfile.ZipFile(CARD, "w", zipfile.ZIP_DEFLATED) as card:
        for item in source.infolist():
            if item.filename.startswith(("assets/light/", "assets/star/", "assets/elements/101.")):
                continue  # parts of the plain sky, and the rain
            data = source.read(item)
            if item.filename == "manifest.xml":
                data = patch(data.decode().replace("\r\n", "\n")).encode()
                minidom.parseString(data)  # stops here if it is not XML
            card.writestr(item.filename, data)
        with zipfile.ZipFile(CITY) as city:
            for name in city.namelist():
                card.writestr(name, city.read(name), zipfile.ZIP_STORED)
        words = source.read("strings/strings.xml").decode()
        # Short words: they stand where the temperature is, in a column with room for about four letters.
        for name, word in dict(language="vi_VN", sunrise="Mọc", sunset="Lặn", no_data="Không có dữ liệu").items():
            words, found = re.subn(rf'(<string name="{name}">)[^<]*', rf"\g<1>{word}", words)
            assert found == 1, name
        card.writestr("strings/strings_vi_VN.xml", words)
    print(CARD, CARD.stat().st_size, "bytes")


# --- phone ---

def adb(*args):
    done = subprocess.run(["adb", *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if done.returncode or "error:" in done.stderr:
        sys.exit(f"adb {' '.join(args)}\n{done.stdout}{done.stderr}")
    return done.stdout.replace("\r", "")


def pull(remote, local):
    """By way of a copy: adb itself may not read where the themes are."""
    local.parent.mkdir(exist_ok=True)
    try:
        size = int(adb("shell", f"cp '{remote}' {TMP} && chmod 644 {TMP} && stat -c %s {TMP}"))
        adb("pull", TMP, str(local))
    finally:
        adb("shell", f"rm -f {TMP}")
    if local.stat().st_size != size or not zipfile.is_zipfile(local):
        local.unlink()
        sys.exit(f"{remote} did not arrive whole")


def fetch_weather_card():
    cards = json.loads(adb("shell", "settings get secure theme_rear_widget"))["data"]
    weather_card = next((c["path"] for c in cards if c["extra"].get("resName") == "小时天气"), None)
    if not weather_card:
        sys.exit("Add Xiaomi's hourly weather card to the rear screen first.")
    pull(weather_card, SOURCE)


def place(card_id):
    if card_id not in ai_cards():
        sys.exit(f"No AI card {card_id}. There are:\n" + "\n".join(ai_cards()))
    return f"{AI_CARDS}/{card_id}_extracted/rearscreen"


def ai_cards():
    return re.findall(r"^([0-9a-f-]+)_extracted$", adb("shell", f"ls {AI_CARDS}"), re.M)


def write(local, target):
    """Into the existing file, so it keeps its owner and rights."""
    adb("push", str(local), TMP)
    try:
        adb("shell", f"cat {TMP} > '{target}'")
        if int(adb("shell", f"stat -c %s '{target}'")) != local.stat().st_size:
            sys.exit("The card was not written whole: run restore.")
    finally:
        adb("shell", f"rm -f {TMP}")


def install(card_id):
    target, backup = place(card_id), BACKUP / f"{card_id}.zip"
    if not backup.exists():  # a second install must not save our own card as the original
        pull(target, backup)
    write(CARD, target)
    print("Installed. Original:", backup)


def restore(card_id):
    write(BACKUP / f"{card_id}.zip", place(card_id))
    print("Restored.")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["build"]: build()
        case ["list"]: print("\n".join(ai_cards()))
        case ["install", card_id]: install(card_id)
        case ["restore", card_id]: restore(card_id)
        case _: sys.exit(__doc__)
