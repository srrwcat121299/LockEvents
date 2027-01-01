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
ROWS = 10  # as many events as Rear.kt sends
DEVICES = 2  # and Bluetooth devices
ORDERS = 4  # and orders on their way, which stand before the events
CENTRE, STEP, CARD_HEIGHT = 384, 82, 84  # of the wheel of events; open water and the quay are below
HAS_WEATHER = "((#daily_info_count } 0) ** (#hourly_info_count } 0))"  # in MAML } is >, { is <, ** is and


# --- layout ---

def px(n):
    return f"({n} * #rk)"


def text(x, y, size, exp, more="", font="mipro-demibold", color="#ffffff"):
    """[y] is the baseline: MAML places the top of the line, which is about 1.05 sizes higher in this font."""
    return (f'<Text x="{x if isinstance(x, str) else px(x)}" y="{px(round(y - 1.05 * size, 1))}" size="{px(size)}" '
            f'textExp="{exp}" fontFamily="{font}" color="{color}" enableClip="false" {more}/>\n')


def spring(ms, soft=75, speed="0"):
    """What is left of a movement of 1 after [ms]: it sets off gently and lands gently, as a spring does. With the [speed] of
    the finger, in units a millisecond, comes the way that it still carries on. All is over after 12 times [soft]."""
    over = f"(12 * {soft})"
    left = f"pow(2.71828,(- (max(0,{ms}) / {soft})))"
    return (f"ifelse(({ms} }} {over}),0,((1 + (max(0,{ms}) / {soft})) * {left}))",
            f"ifelse(({ms} }} {over}),0,(({speed} * max(0,{ms})) * {left}))")


def bounce(ms, pace=0.0125, damping=0.68):
    """As spring(), but it goes a little too far and comes back, as the Dynamic Island does when it opens."""
    own = pace * (1 - damping ** 2) ** .5
    return (f"ifelse(({ms} }} 1000),0,(pow(2.71828,(- ({pace * damping:.5f} * {ms}))) * "
            f"(sin((({own:.5f} * {ms}) + 1.5708)) + ({pace * damping / own:.4f} * sin(({own:.5f} * {ms}))))))")


def glass(w, h, radius, fill, edge, weight, more=""):
    """Glass that takes the colour of the river behind it, see river(). [fill] and [edge] are how much of it there is from the
    top to the bottom, 0 to 255: the light comes from above, so the edge shines there and gets lost further down.
    A broad faint edge under a thin one makes it soft."""
    def shader(tag, color, parts):
        stops = "".join(f'<GradientStop color="argb({a},#rear_{color}_r,#rear_{color}_g,#rear_{color}_b)" position="{at}"/>' for at, a in parts)
        return f'<{tag}Shaders><LinearGradient x="0" y="0" x1="0" y1="{h}" tile="clamp">{stops}</LinearGradient></{tag}Shaders>'
    return (f'<Rectangle x="0" y="0" w="{w}" h="{h}" cornerRadiusExp="{radius}" weight="{px(weight)}" strokeAlign="center" {more}>'
            + shader("Fill", "glass", zip((0, 1), fill)) + shader("Stroke", "edge", zip((0, .55, 1), edge)) + "</Rectangle>\n")


def tint(w, h, radius, i, reach, strength, more=""):
    """The colour of the app of order [i], strongest in the corners at the left and gone at [reach] of the width."""
    stops = "".join(f'<GradientStop color="argb({a},#rear_red_{i},#rear_green_{i},#rear_blue_{i})" position="{at}"/>'
                    for at, a in ((0, strength), (reach * .3, round(strength * .62)), (reach, 0), (1, 0)))
    return (f'<Rectangle x="0" y="0" w="{w}" h="{h}" cornerRadiusExp="{radius}" {more}><FillShaders>'
            f'<LinearGradient x="0" y="0" x1="{w}" y1="0" tile="clamp">{stops}</LinearGradient></FillShaders></Rectangle>\n')


def button(name, x, y, w, h, more="", **actions):
    triggers = "".join(f'<Trigger action="{a}">{commands}</Trigger>' for a, commands in actions.items())
    return (f'<Button name="{name}" x="{px(x)}" y="{px(y)}" w="{px(w)}" h="{px(h)}" {more}><Triggers>{triggers}</Triggers></Button>\n')


def let(name, exp, more=""):
    return f'<VariableCommand name="{name}" expression="{exp}" type="number" {more}/>'


def weather():
    """The weather of now. A touch brings the next four hours out of it, and another one puts them back."""
    out = text(RIGHT, 60, 32, "(((#temperature + '°') + ' ') + @daily_description[0])",
               f'name="rear_weather" align="right" w="{px(310)}" ellipsis="true"')
    out += text(RIGHT, 102, 30, "(((@daily_tmp_high[0] + '°/') + @daily_tmp_low[0]) + '°')", 'align="right" alpha="210"')
    out += '<Group visibility="(#rear_fan } 0.001)">\n'
    for i, x in enumerate((378, 550, 722, 894)):  # each about 100 wide, so the outer ones end where the event cards do
        # One after the other, the one at the right first, each growing out of the weather of now.
        part = f"max(0,min(1,((#rear_fan * 1.45) - {0.15 * (3 - i):g})))"
        out += (f'<Group x="(({(894 - x) * .4:g} * (1 - {part})) * #rk)" y="(((- 46) * (1 - {part})) * #rk)" w="{px(976)}" h="{px(300)}" pivotX="{px(x)}" '
                f'pivotY="{px(210)}" scaleX="(0.7 + (0.3 * {part}))" scaleY="(0.7 + (0.3 * {part}))" alpha="(255 * {part})">\n')
        out += text(x, 203, 26, f"@show_hourly_date_time_{i + 1}_mvyBYpJN", 'align="center" alpha="210"')
        out += (f'<Image srcExp="((\'assets/weather/\' + @show_hourly_weather_type_{i + 1}_mvyBYpJN) + \'.png\')" '
                f'x="{px(x - 30)}" y="{px(212)}" w="{px(44)}" h="{px(44)}" align="center"/>\n')
        out += text(x, 245, 30, f"@show_hourly_temperature_{i + 1}_mvyBYpJN") + "</Group>\n"
    out += "</Group>\n"
    turn = CLOSE_ORDER + let("rear_fan_from", "#rear_fan") + let("rear_open", "(1 - #rear_open)") + let("rear_open_at", "#time_sys")
    out += button("rear_now", 620, 0, 332, 116, up=turn)
    out += button("rear_hours", LEFT, 160, RIGHT - LEFT, 98, 'visibility="#rear_open"', up=turn)
    return f'    <Layer frameRate="-1">\n<Group visibility="{HAS_WEATHER}">\n{out}</Group>\n    </Layer>\n'


# The order that is open goes back into its card, and the wheel to that card, if it has gone home meanwhile.
CLOSE_ORDER = "".join(let(name, exp, 'condition="#rear_show"') for name, exp in (
    ("rear_show_from", "#rear_shown"), ("rear_show_at", "#time_sys"), ("rear_start", "#rear_pos"),
    ("rear_target", "round((#rear_pos + #rear_away_shown))"), ("rear_soft", "180"), ("rear_speed", "0"), ("rear_let_go", "#time_sys"),
    ("rear_show", "0")))


# After a touch of the sky, unless it became a swipe, the row of the date is hidden while the sentence of life.js stands there.
SINCE_TOUCH = "((#time_sys - #rear_said) / 1000)"
SWIPED = "(" + " + ".join(f"((#touch_{a} - #touch_begin_{a}) * (#touch_{a} - #touch_begin_{a}))" for a in "xy") + ")"
BESIDE_SMOKE = (f"ifelse(((#touch_begin_time == #rear_said) ** ({SWIPED} }} ((576 * #rk) * #rk))),255,(255 * max(0,min(1,max("
                f"(#rear_quiet - ({SINCE_TOUCH} / 0.3)),(({SINCE_TOUCH} - 5) / 0.6))))))")
# Not on the weather, the hours when they are out or the events: as in life.js.
SKY_TOUCHED = ("(! (((#touch_begin_x } (630 * #rk)) ** (#touch_begin_y { (122 * #rk))) || ((#touch_begin_x } (316 * #rk)) ** "
               "(((#touch_begin_y } (262 * #rk)) ** (#touch_begin_y { (506 * #rk))) || "
               "(((#rear_open || #rear_show) ** (#touch_begin_y } (156 * #rk))) ** (#touch_begin_y { (260 * #rk)))))))")


# The events lie on clear glass, so that the river shows through: their words need a shadow to stand out.
SHADOW = 'shadowRadius="5" shadowDx="0" shadowDy="1" shadowColor="#D9080C2C"'


def clock_apps():
    out = text(LEFT, 104, 98, "formatDate(ifelse(#time_format,'HH:mm','h:mm'),#time_sys)", font="mipro-medium")
    out += f'<Group alpha="{BESIDE_SMOKE}">\n'
    out += text(LEFT, 148, 29, "formatDate('EEEE, dd/MM',#time_sys)", 'name="rear_today"')
    # Beside the date the batteries of connected devices, which take the place of some app icons.
    left = f"({px(LEFT + 18)} + #rear_today.text_width)"
    for i in range(DEVICES):
        buds = f"eqs(@rear_device_icon[{i}],'buds')"
        out += (f'<Image srcExp="\'assets/city/buds.webp\'" x="{left}" y="{px(118)}" w="{px(40)}" h="{px(40)}" '
                f'visibility="((#rear_device_count }} {i}) ** {buds})"/>\n')
        left = f"({left} + (ifelse({buds},46,0) * #rk))"
        # The codec of headphones stands under their battery, which makes room for it.
        there, codec = f'visibility="(#rear_device_count }} {i})"', f"(! strIsEmpty(@rear_device_codec[{i}]))"
        out += f'<Group y="((ifelse({codec},(- 9),0)) * #rk)" {there}>\n' + text(
            left, 147, 25, f"@rear_device[{i}]", f'name="rear_device_{i}" {SHADOW}', color=f"@rear_device_color_{i}") + "</Group>\n"
        out += text(left, 157, 16, f"@rear_device_codec[{i}]", f'name="rear_device_codec_{i}" {there} alpha="225" {SHADOW}')
        left = f"(({left} + max(#rear_device_{i}.text_width,#rear_device_codec_{i}.text_width)) + {px(12)})"

    out += text(RIGHT, 147, 26, "('+' + int((#rear_app_count - #rear_app_room)))", 'align="right" visibility="(#rear_app_count } #rear_app_room)"')
    for i in range(5):
        left = f"(((({RIGHT + 8} - ifelse((#rear_app_count }} #rear_app_room),50,0)) - ((min(#rear_app_count,#rear_app_room) - {i}) * 46))) * #rk)"
        out += (f'<Image srcType="ApplicationIcon" srcExp="@rear_app[{i}]" x="{left}" y="{px(118)}" w="{px(38)}" '
                f'h="{px(38)}" visibility="(min(#rear_app_count,#rear_app_room) }} {i})"/>\n')
    out += "</Group>\n"

    return out


def events():
    """A wheel that shows three: the event in the middle is large and clear, the ones above and below it are smaller and paler,
    and all end on one line at the right. A swipe turns it as far as its strength carries, by one event at least, and a touch brings another event to the middle. After ten seconds it goes back to the next event."""
    # An order that opens takes the place of the wheel, which steps back a little.
    out = (f'<Group w="{px(976)}" h="{px(596)}" pivotX="{px((LEFT + RIGHT) / 2)}" pivotY="{px(CENTRE)}" scaleX="(1 - (0.06 * #rear_shown))" '
           f'scaleY="(1 - (0.06 * #rear_shown))" alpha="(255 * max(0,(1 - (1.8 * #rear_shown))))">\n')
    for i in range(ROWS):
        away = f"abs(#rear_away_{i})"
        # As in the list of app cards of the rear screen: a card sinks into the depth, slowly at first, and pales on the way.
        size = f"(0.35 + (0.65 * pow(2.71828,(- (0.46 * #rear_deep_{i})))))"
        end = f"max(0,min(1,(3 - (2 * {away}))))"
        fade = f"((255 * max(0,(1 - (0.56 * #rear_deep_{i})))) * (({end} * {end}) * (3 - (2 * {end}))))"
        # A message ("no events", "no permission") has no date: its text starts at the left.
        title_x = f"(ifelse(strIsEmpty(@rear_day[{i}]),24,132) * #rk)"
        w, mid = RIGHT - LEFT, CARD_HEIGHT / 2
        out += (f'<Group x="{px(LEFT)}" y="((({CENTRE - mid:g} + (165 * sin((0.52 * #rear_away_{i})))) * #rk))" w="{px(w)}" h="{px(CARD_HEIGHT)}" '
                f'pivotX="{px(w)}" pivotY="{px(mid)}" scaleX="{size}" scaleY="{size}" alpha="{fade}" '
                f'visibility="((#rear_event_count }} {i}) ** ({away} {{ 1.5))">\n')
        out += glass(px(w), px(CARD_HEIGHT), px(27), (41, 13), (30, 6, 11), 4)
        out += glass(px(w), px(CARD_HEIGHT), px(27), (87, 36), (64, 16, 28), 1, f'alpha="(255 * max(0,(1 - #rear_deep_{i})))"')
        if i < ORDERS:
            out += tint(px(w), px(CARD_HEIGHT), px(27), i, .3, 235, f'visibility="(#rear_order_count }} {i})"')
        out += text(56, mid - 11, 19, f"@rear_day[{i}]", f'align="center" alpha="225" {SHADOW}')
        out += text(56, mid + 23, 32, f"@rear_date[{i}]", f'align="center" {SHADOW}')
        out += (f'<Rectangle x="{px(102)}" y="{px(mid - 8)}" w="{px(16)}" h="{px(16)}" cornerRadiusExp="{px(8)}" '
                f'fillColor="@rear_color_{i}" visibility="((! strIsEmpty(@rear_day[{i}])) ** (#rear_order_count {{= {i}))"/>\n')
        out += text(f"(({w} - (22 / {size})) * #rk)", mid + 10, 26, f"@rear_when[{i}]", f'name="rear_when_{i}" align="right" alpha="230" {SHADOW}')
        out += text(title_x, mid + 12, 34, f"@rear_title[{i}]",
                    f'{SHADOW} ellipsis="true" w="((({w - 50} * #rk) - {title_x}) - #rear_when_{i}.text_width)"')
        out += "</Group>\n"
    out += "</Group>\n" + "".join(order(i) for i in range(ORDERS))
    # A finger stops a wheel that still has far to go; quick swipes one after the other add up.
    # While the finger is on the wheel, Xiaomi's launcher may not take the swipe for one between its cards.
    # One that has all but arrived is no longer to be stopped: else a quick touch after closing an order would not open it again.
    down = let("rear_still", "(((#time_sys - #rear_let_go) } (5 * #rear_soft)) || (abs((#rear_target - #rear_pos)) { 0.1))") + let("rear_speed", "0") + let("rear_last", "#rear_pos") + let("rear_last_at", "#time_sys") + let(
        "rear_page", "round(ifelse(((#time_sys - #rear_let_go) { 10000),max((#rear_pos - 1),min((#rear_pos + 1),#rear_target)),#rear_pos))") + let("rear_base", "#rear_pos") + let("rear_grab", "1") + let("intercept_sys_touch", "1")
    row = f"((#touch_y / #rk) - {CENTRE})"
    tapped = f"(#rear_page + ifelse(({row} {{ (- 46)),(- 1),ifelse(({row} }} 46),1,0)))"
    way = "((#rear_start - #rear_base) + (#rear_speed * 220))"
    thrown = f"(#rear_page + ifelse((abs({way}) {{ 0.2),0,ifelse((abs({way}) {{ 1),ifelse(({way} }} 0),1,(- 1)),round({way}))))"
    aim = f"ifelse(({SWIPED} {{ ((256 * #rk) * #rk)),{tapped},{thrown})"
    up = (let("rear_start", "#rear_pos") + let("rear_target", f"ifelse((#rear_event_count }} 2),{aim},max(0,min((#rear_event_count - 1),{aim})))")
          + let("rear_soft", calm("(#rear_target - #rear_start)"))
          # No faster than it can stop at the target.
          + let("rear_speed", f"max((- {FASTEST}),min({FASTEST},#rear_speed))")
          + let("rear_let_go", "#time_sys") + let("rear_grab", "0") + let("intercept_sys_touch", "0"))
    # A touch opens an order, but not one that only stopped the wheel.
    hit = f"(({SWIPED} {{ ((256 * #rk) * #rk)) ** #rear_still)"
    opens = let("rear_hit", f"ifelse({hit},ifelse((#rear_event_count }} 2),({tapped} - (floor(({tapped} / #rear_event_count)) * #rear_event_count)),{tapped}),(- 1))")
    opens += "".join(let(name, exp, 'condition="((#rear_hit }= 0) ** (#rear_hit { #rear_order_count))"') for name, exp in (
        ("rear_show_from", "#rear_shown"), ("rear_show_at", "#time_sys"), ("rear_show_index", "#rear_hit"), ("rear_show", "1"),
        ("rear_fan_from", "#rear_fan"), ("rear_open_at", "ifelse(#rear_open,#time_sys,#rear_open_at)"), ("rear_open", "0")))
    return out + button("rear_wheel", 316, 262, 640, 244, 'visibility="(! #rear_show)"', down=down, up=opens + up, cancel=up) + button(
        "rear_order_open", 316, 160, 640, 350, 'visibility="#rear_show"', up=CLOSE_ORDER)


def order(i):
    """Order [i], open: its card grows out of its place in the wheel into a dark panel, as the Dynamic Island does. The sides
    draw in for a moment before all of it swells, a little too far; then the words come, one row after the other. What the
    notification did not tell has no row, and the panel is lower."""
    grown, w = "#rear_shown", RIGHT - LEFT
    has = lambda name: f"(! strIsEmpty(@rear_{name}[{i}]))"
    facts = (("Tài xế", "driver"), ("Điện thoại", "phone"), ("Xe", "ride"), ("Chủ nhóm", "host"))
    first = f"(146 + (30 * {has('more')}))"  # where the notes end
    full = f"(({first} + 26) + (36 * ((({has('driver')} + {has('phone')}) + {has('ride')}) + {has('host')})))"
    width = f"(({w} + (16 * {grown})) - (2 * #rear_pinch))"
    height = f"({CARD_HEIGHT} + (({full} - {CARD_HEIGHT}) * {grown}))"
    card = f"({CENTRE} + (165 * sin((0.52 * max((- 1),min(1,#rear_away_{i}))))))"
    centre = f"({card} + ((336 - {card}) * {grown}))"
    radius = f"((27 + (13 * {grown})) * #rk)"
    wide, high = f"({width} * #rk)", f"({height} * #rk)"
    out = (f'<Group x="(((({LEFT} - (8 * {grown})) + #rear_pinch)) * #rk)" y="(({centre} - ({height} / 2)) * #rk)" w="{wide}" h="{high}" '
           f'alpha="(255 * max(0,min(1,(6 * {grown}))))" visibility="(((#rear_show_index == {i}) ** (#rear_order_count }} {i})) ** ({grown} }} 0.002))">\n')
    out += (f'<Rectangle x="0" y="0" w="{wide}" h="{high}" cornerRadiusExp="{radius}" fillColor="#0B0E1A" '
            f'alpha="(232 * max(0,min(1,(2 * {grown}))))"/>\n')
    out += tint(wide, high, radius, i, .55, 120) + glass(wide, high, radius, (16, 4), (90, 30, 40), 1.5)

    def words(step, bottom, inner):
        """They fade in, and rise by a few pixels, but not before the panel reaches to their baseline [bottom]."""
        here = f"(max(0,min(1,(({grown} - {0.42 + .07 * step:g}) * 4.2))) * max(0,min(1,((({height} - {bottom}) - 6) / 12))))"
        return f'<Group y="{px(f"(14 * (1 - {here}))")}" alpha="(255 * {here})">\n{inner}</Group>\n'

    line = lambda y, size: f"(({y} - {1.05 * size:g}) * #rk)"  # as in text(), for a baseline that is an expression
    right = f"(({width} - 30) * #rk)"
    known = has("arrives")
    out += words(0, 50, text(30, 50, 28, f"@rear_order[{i}]")
                 + text(right, 50, 28, f"@rear_when[{i}]", f'align="right" alpha="225" visibility="{known}"'))
    # Without a time the state is the news.
    out += words(1, f"({first} - 6)", text(30, 106, 46, f"ifelse({known},@rear_arrives[{i}],@rear_when[{i}])")
                 + text(30, 144, 23, f"@rear_note[{i}]", f'alpha="190" ellipsis="true" w="{px(w - 60)}"')
                 + text(30, 173, 23, f"@rear_more[{i}]", f'alpha="190" ellipsis="true" w="{px(w - 60)}" visibility="{has("more")}"'))
    before = "0"
    for step, (label, name) in enumerate(facts, 2):
        y = f"(({first} + 36) + (36 * {before}))"
        fact = (f'<Text x="{px(30)}" y="{line(y, 23)}" size="{px(23)}" textExp="\'{label}\'" fontFamily="mipro-demibold" color="#ffffff" enableClip="false" alpha="150"/>\n'
                f'<Text x="{right}" y="{line(y, 29)}" size="{px(29)}" textExp="@rear_{name}[{i}]" fontFamily="mipro-demibold" color="#ffffff" '
                f'enableClip="false" align="right" ellipsis="true" w="{px(440)}"/>\n')
        out += words(step, y, f'<Group visibility="{has(name)}">\n{fact}</Group>\n')
        before = f"({before} + {has(name)})"
    return out + "</Group>\n"


def clock_apps_events():
    return f'  <Group>\n  <Layer frameRate="-1">\n{clock_apps()}{events()}  </Layer>\n  </Group>\n'


def calm(way):
    """The softness of the spring for so many events, in ms: a long way takes longer. Xiaomi's list takes 64."""
    return f"(180 + (40 * min(6,abs({way}))))"


CALMEST = 420
FASTEST = "(abs((#rear_target - #rear_start)) / #rear_soft)"
LANDING = spring("(#time_sys - #rear_let_go)", "#rear_soft", "#rear_speed")
STEP_MS = "(#time_sys - #rear_last_at)"
# 200 is more than the screen shows, on purpose: for 120 the engine waits 8 whole ms, sees 7 now and then and leaves a picture out.
RATE = "(60 + (140 * #rear_moving))"
# So many events up. The wheel is heavier than the finger: a card that stays under a quick one is gone before it is let go,
# however calm the landing.
PULLED = "((#touch_begin_y - #touch_y) / (250 * #rk))"
VARIABLES = '  <Var name="rk" type="number" expression="(#view_width / 976)"/>\n' + "".join(
    f'  <Var name="rear_{name}" size="{size}" type="string[]" const="true"/>\n'
    for name, size in dict(day=ROWS, date=ROWS, color=ROWS, title=ROWS, when=ROWS, order=ROWS, driver=ROWS, phone=ROWS, ride=ROWS, host=ROWS, arrives=ROWS, note=ROWS, more=ROWS, red=ROWS, green=ROWS, blue=ROWS, app=5, device=DEVICES, device_color=DEVICES, device_icon=DEVICES, device_low=DEVICES, device_codec=DEVICES).items()
) + "".join(
    f'  <Var name="rear_{name}_count" type="number" expression="0" const="true"/>\n' for name in ("event", "app", "device")
) + "".join(  # what the finger has done, for the expressions below
    f'  <Var name="{name}" type="number" expression="{value}" const="true"/>\n' for name, value in dict(
        rear_said=0, rear_quiet=1, rear_open=0, rear_open_at=0, rear_grab=0, rear_base=0, rear_page=0, rear_start=0, rear_target=0, rear_let_go=0, rear_fan_from=0, rear_speed=0, rear_soft=180, rear_last=0, rear_last_at=0, rear_still=1, rear_hit=0, rear_show=0, rear_show_at=0, rear_show_from=0, rear_show_index=0, intercept_sys_touch=0).items()
) + f"""  <Var name="rear_watch_touch" expression="#touch_begin_time" threshold="1">
    <Trigger>
      {let("rear_quiet", f"ifelse({SKY_TOUCHED},ifelse(((#touch_begin_time - #rear_said) {{ 5600),0,1),#rear_quiet)")}
      {let("rear_said", f"ifelse({SKY_TOUCHED},#touch_begin_time,#rear_said)")}
    </Trigger>
  </Var>
""" + "".join(f'  <Var name="rear_{name}" type="number" expression="{exp}"/>\n' for name, exp in dict(
    app_room="(5 - min(3,(#rear_device_count * 2)))",
    low="ifelse((#rear_device_count } 0),num(@rear_device_low[0]),0)",  # the emptiest comes first
    fan=f"(#rear_open + ((#rear_fan_from - #rear_open) * {spring('(#time_sys - #rear_open_at)', 85)[0]}))",
    order_count=" + ".join("(" * (i == 0) * (ORDERS - 1) + f"(! strIsEmpty(@rear_order[{i}]))" + ")" * (i > 0) for i in range(ORDERS)),
    # How far an order is open: it swells when it opens and goes back without a swing.
    shown=f"ifelse(#rear_show,(1 + ((#rear_show_from - 1) * {bounce('(#time_sys - #rear_show_at)')})),(#rear_show_from * {spring('(#time_sys - #rear_show_at)', 58)[0]}))",
    pinch="ifelse(#rear_show,(15 * sin((3.1416 * max(0,min(1,((#time_sys - #rear_show_at) / 240)))))),0)",
    # Three events or more go round and round; two have a first and a last one.
    home="ifelse((#rear_event_count } 2),(floor(((#rear_target / #rear_event_count) + 0.5)) * #rear_event_count),0)",
    pulled=f"(#rear_base + {PULLED})",
    pos="ifelse(#rear_grab,ifelse((#rear_event_count } 2),#rear_pulled,max((- 0.35),min((#rear_event_count - 0.65),#rear_pulled))),"
        f"((#rear_home + ((#rear_target - #rear_home) * {spring('((#time_sys - #rear_let_go) - 10000)', calm('(#rear_target - #rear_home)'))[0]})) + "
        f"(((#rear_start - #rear_target) * {LANDING[0]}) + {LANDING[1]})))",
    # The rear screen shows 120 pictures a second, Xiaomi's card draws 60: enough but for these movements.
    moving=f"(((#rear_grab == 1) || ((#time_sys - max(#rear_open_at,#rear_show_at)) {{ 1100)) || (((#time_sys - #rear_let_go) {{ (12 * #rear_soft)) || "
           f"(((#time_sys - #rear_let_go) }} 9900) ** ((#time_sys - #rear_let_go) {{ {10000 + 12 * CALMEST}))))",
).items()) + f"""  <Var name="rear_finger" expression="(#rear_grab * #time_sys)" threshold="1">
    <Trigger>
      {"".join(let(name, exp, 'condition="(#rear_grab == 1)"') for name, exp in dict(
          rear_speed=f"((#rear_speed * (1 - min(1,({STEP_MS} / 40)))) + ((#rear_pulled - #rear_last) / max(40,{STEP_MS})))",
          rear_last="#rear_pulled", rear_last_at="#time_sys").items())}
    </Trigger>
  </Var>
  <Var name="rear_rate" expression="#rear_moving" threshold="1">
    <Trigger>
      <FrameRateCommand rate="{RATE}" condition="((! eqs(@aod_desk_state,'1')) ** (! #is_pause))"/>
    </Trigger>
  </Var>
""" + "".join(
    f'  <Var name="rear_ahead_{i}" type="number" expression="(({i} - #rear_pos) + (#rear_event_count / 2))"/>\n'
    f'  <Var name="rear_away_{i}" type="number" expression="ifelse((#rear_event_count }} 2),((#rear_ahead_{i} - '
    f'(floor((#rear_ahead_{i} / #rear_event_count)) * #rear_event_count)) - (#rear_event_count / 2)),({i} - #rear_pos))"/>\n'
    f'  <Var name="rear_deep_{i}" type="number" expression="(abs(#rear_away_{i}) * (1 - pow((1 - min(1,abs(#rear_away_{i}))),3)))"/>\n' for i in range(ROWS)
) + '  <Var name="rear_away_shown" type="number" expression="' + " + ".join(
    "(" * (i == 0) * (ORDERS - 1) + f"((#rear_show_index == {i}) * #rear_away_{i})" + ")" * (i > 0) for i in range(ORDERS)) + '"/>\n' + "".join(
    f'  <Var name="rear_{c}_{i}" type="number" expression="ifelse((#rear_order_count }} {i}),num(@rear_{c}[{i}]),0)"/>\n' for i in range(ORDERS) for c in ("red", "green", "blue")
) + "".join(f'  <Var name="rear_color_{i}" type="string" expression="@rear_color[{i}]"/>\n' for i in range(ROWS)
) + "".join(f'  <Var name="rear_device_color_{i}" type="string" expression="@rear_device_color[{i}]"/>\n' for i in range(DEVICES))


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


def river():
    """The colour of the glass over the river, which sky.js has worked out for each picture; the edge is lighter still."""
    with zipfile.ZipFile(CITY) as city:
        light = city.read("river")
    here = lambda c, i: f"#sky_river_{c}[((#sky_kind * {len(TIMES)}) + #sky_{i})]"
    return "".join(
        numbers(f"sky_river_{c}", light[n::3]) + f'  <Var name="rear_glass_{c}" type="number" expression="({here(c, "a")} + (({here(c, "b")} - {here(c, "a")}) * #sky_mix))"/>\n'
        f'  <Var name="rear_edge_{c}" type="number" expression="((#rear_glass_{c} + 255) / 2)"/>\n' for n, c in enumerate("rgb"))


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
    """Xiaomi's AI cards draw this way too. In the dimmed state it stands still, but for a new picture each minute.
    The screen does 120 Hz, but Xiaomi lets a canvas draw 60 times a second at most (persist.jscanvas.max_fps)."""
    script = (HERE / "life.js").read_text("utf8")
    assert "]]>" not in script
    return ('  <JsCanvas name="rear_life" x="0" y="0" w="#view_width" h="#view_height" frameRate="60" aodRefresh="minute" '
            'aodEnterHold="800">\n' + "".join(f'    <HostVar name="{v}" type="number"/>\n' for v in ("sky_turn", "sky_kind", "sky_type", "sky_now", "sky_weekday", "rear_open", "rear_show", "rear_low"))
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
    assert len(pictures) == 2 * len(KINDS) * len(TIMES) + 8, f"{len(pictures)} pictures"
    with zipfile.ZipFile(CITY, "w") as city:
        for name, data in pictures:
            city.writestr("river" if name == "river" else f"assets/city/{name}.webp", base64.b64decode(data))


def binder(name, count, columns):
    variables = "".join(f'<Variable name="{v}" column="{c}" type="string[]"/>' for c, v in columns.items())
    return (f'    <ContentProviderBinder name="rear_{name}" uri="content://app.lockevents.rear/{name}" '
            f'columns="{",".join(columns)}" countName="{count}">{variables}'
            f'<Trigger><FunctionCommand target="handleFrameRate"/></Trigger></ContentProviderBinder>\n')


BINDERS = binder("events", "rear_event_count", dict(
    day="rear_day", date="rear_date", color="rear_color", title="rear_title", when_text="rear_when", app="rear_order",
    **{name: f"rear_{name}" for name in ("driver", "phone", "ride", "host", "arrives", "note", "more", "red", "green", "blue")},
)) + binder("apps", "rear_app_count", dict(icon="rear_app")) + binder("devices", "rear_device_count", dict(
    icon="rear_device_icon", text="rear_device", color="rear_device_color", low="rear_device_low", codec="rear_device_codec"))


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
    xml = xml[:start] + SKY_VARIABLES + river() + behind_clouds() + xml[end:]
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

    # Xiaomi sets its 60 pictures a second again at any news of the weather, also in the middle of a movement.
    start, end = xml.index('<Function name="timerCb">'), xml.index('<Function name="computeCurrentStepId">')
    assert xml.count('rate="60"', start, end) == 2
    xml = xml[:start] + xml[start:end].replace('rate="60"', f'rate="{RATE}"') + xml[end:]

    # When the screen goes dark, the hours and an open order go in and the wheel is back at the next event.
    rest = let("rear_open", "0") + let("rear_open_at", "0") + let("rear_let_go", "0") + let("rear_grab", "0") + "".join(
        let(f"rear_show{part}", "0") for part in ("", "_at", "_from"))
    xml = replace(xml, "  <ExternalCommands>\n", "  <ExternalCommands>\n" + "".join(
        f'    <Trigger action="{action}">{rest}</Trigger>\n' for action in ("enterAod", "pause")))

    # Xiaomi's bug: see of_today. By day it took tomorrow's sunrise for today's and showed the night, and moons by the hours.
    start, end = xml.index('<Function name="computeCurrentStepId">'), xml.index('<Function name="reqApi">')
    suns_of_today = lambda part: re.sub(r"#(?:sunrise|sunset)\b", lambda m: of_today(m[0]), part)
    xml = xml[:start] + suns_of_today(xml[start:end]) + xml[end:]
    xml, found = re.subn(r"\(num\(@hourly_date_time\[\d\]\) \{ #sunrise\) \|\| \(num\(@hourly_date_time\[\d\]\) \}= #sunset\)",
                         lambda m: re.sub(r"num\(@hourly_date_time\[\d\]\)", lambda n: of_today(n[0]), suns_of_today(m[0])), xml)
    assert found == 4, found
    # Another bug of Xiaomi: it asks for 3_light.png (fog), but there is only a 3.png.
    xml, found = re.subn(r"\((\(num\(@hourly_weather_type\[\d\]\) == 0\) \|\| \(num\(@hourly_weather_type\[\d\]\) == 1\))\) \|\| \(num\(@hourly_weather_type\[\d\]\) == 3\)",
                         r"\1", xml)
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
        f'    <BinderCommand name="rear_{name}" command="refresh"/>\n' for name in ("events", "apps", "devices")))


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
                if name != "river":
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
