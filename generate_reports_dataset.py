"""Builds udfix_reports_dataset_2000_with_zone.csv, the training data for mock_model_calibrated.ipynb.

Run with Python 3.8+ (standard library only):  python generate_reports_dataset.py
The seed is fixed, so every run writes the same file. Edit SCENARIOS or the targets below and re-run.

Labeling rules: a label follows from what the report says, never from filler sentences.
- Category is what failed, which decides who fixes it. Water dripping from an aircon is
  "Air Conditioning or Ventilation" and a burnt outlet is "Electrical Issue". "Safety Concern" is only
  for hazards that are the problem themselves: handrails, slippery or broken steps, blocked exits, fire
  equipment, animals that can hurt someone. "Other" is what the facilities office does not fix:
  Wi-Fi, lost items, noise, signs, a person who needs help.
- Mild: the area still works and nobody is at risk.
- Concerning: it gets in the way of using the area or will get worse, but there is no immediate danger.
- Severe: an immediate safety or health risk, someone is already hurt, or the area cannot be used.

Realism lives in the text only. The location is written out in under half of the reports (the form
already asks for zone, floor and room); casing, typos and shorthand vary; and neutral sentences
(timing, thanks, even "ASAP po") are drawn without looking at the severity, so they carry no label signal.
Rows that reuse one description template share a group_id, so the notebook keeps them in one split and
the test split measures new wording of known problems, not copies of training rows.
"""
import collections
import csv
import math
import random
import re
from pathlib import Path

SEED = 7
N_ROWS = 4000
OUT_PATH = Path(__file__).with_name("udfix_reports_dataset_2000_with_zone.csv")

# Same lists as ml-service/app.py, the notebook and ZONES in src/pages/SubmitReport.jsx.
CATEGORIES = [
    "Facility Damage", "Electrical Issue", "Plumbing Issue", "Sanitation Concern", "Classroom Equipment",
    "Air Conditioning or Ventilation", "Safety Concern", "Accessibility Concern", "Other",
]
SEVERITIES = ["Mild", "Concerning", "Severe"]
ZONES = ["Hallway", "Front Stair", "Back Stair", "Restroom", "Classrooms", "Faculty Rooms",
         "Help Desk Room", "Admin Rooms"]

# Share of all reports per category, then the Mild / Concerning / Severe mix inside that category.
TARGETS = {
    "Classroom Equipment": (0.16, (0.55, 0.40, 0.05)),
    "Electrical Issue": (0.15, (0.30, 0.40, 0.30)),
    "Air Conditioning or Ventilation": (0.15, (0.35, 0.52, 0.13)),
    "Plumbing Issue": (0.12, (0.35, 0.45, 0.20)),
    "Sanitation Concern": (0.12, (0.40, 0.45, 0.15)),
    "Facility Damage": (0.12, (0.45, 0.38, 0.17)),
    "Safety Concern": (0.09, (0.15, 0.45, 0.40)),
    "Accessibility Concern": (0.05, (0.25, 0.55, 0.20)),
    "Other": (0.04, (0.65, 0.30, 0.05)),
}
LANGUAGES = {"Taglish": 0.45, "English": 0.40, "Filipino": 0.15}
# Relative report volume per zone, applied among the zones a scenario allows.
ZONE_WEIGHT = {"Classrooms": 5, "Restroom": 3, "Hallway": 3, "Faculty Rooms": 1.5, "Admin Rooms": 1.2,
               "Help Desk Room": 1, "Front Stair": 1.2, "Back Stair": 1.2}
P_MENTION_LOCATION = 0.55   # chance of trying; templates without a slot bring the printed actual rate to ~45%
P_CASUAL = {"Taglish": 0.30, "English": 0.15, "Filipino": 0.10}
P_LOWERCASE, P_TYPO, P_VAGUE_TITLE, P_TITLE_BANG, P_NO_FINAL_PERIOD = 0.20, 0.08, 0.05, 0.04, 0.30
LENGTH_MIX = {"short": 0.30, "medium": 0.50, "long": 0.20}
TOLERANCE = 0.025   # largest allowed gap between an actual share and its target

# Zone groups for scenarios.
CLASS = ["Classrooms"]
OFFICES = ["Faculty Rooms", "Admin Rooms", "Help Desk Room"]
ROOMS = CLASS + OFFICES
CR = ["Restroom"]
HALL = ["Hallway"]
STAIRS = ["Front Stair", "Back Stair"]
INDOOR = ROOMS + HALL
ALL = list(ZONES)

# ---------------------------------------------------------------------------------------------
# Locations. {place} in a template becomes a noun phrase, {loc} an optional " in room 204" phrase.
# One of title or description may name the exact place; the other gets the generic word or nothing.
SPECIFIC = {
    "English": {
        "Classrooms": [("in", "room {room}"), ("in", "rm {room}"), ("in", "classroom {room}"), ("in", "Room {room}")],
        "Restroom": [("in", "the {g} CR on the {f} floor"), ("in", "the {f} floor {g} restroom"),
                     ("in", "the {g} CR"), ("in", "the {f} floor CR")],
        "Hallway": [("in", "the {f} floor hallway"), ("in", "the hallway near room {room}"),
                    ("in", "the corridor outside room {room}"), ("along", "the {f} floor corridor")],
        "Front Stair": [("on", "the front stairs"), ("on", "the front stairway"),
                        ("on", "the front stairs going to the 2nd floor")],
        "Back Stair": [("on", "the back stairs"), ("in", "the back stairwell"), ("on", "the stairs at the back")],
        "Faculty Rooms": [("in", "the {f} floor faculty room"), ("in", "the faculty room on the {f} floor")],
        "Admin Rooms": [("in", "the {f} floor admin office"), ("in", "the admin office on the {f} floor")],
        "Help Desk Room": [("at", "the help desk"), ("in", "the help desk room on the {f} floor")],
    },
    "Taglish": {
        "Classrooms": ["room {room}", "rm {room}", "{room}", "classroom {room}"],
        "Restroom": ["{g} CR sa {f} floor", "CR ng {gt} sa {f} floor", "{f} floor CR", "{g} CR"],
        "Hallway": ["hallway sa {f} floor", "hallway malapit sa room {room}", "tapat ng room {room}",
                    "corridor sa {f} floor"],
        "Front Stair": ["front stairs", "hagdan sa harap", "front stairs papuntang 2nd floor"],
        "Back Stair": ["back stairs", "hagdan sa likod", "likod na hagdan"],
        "Faculty Rooms": ["faculty room sa {f} floor", "faculty sa {f} floor"],
        "Admin Rooms": ["admin office sa {f} floor", "admin sa {f} floor"],
        "Help Desk Room": ["help desk", "help desk sa {f} floor"],
    },
    "Filipino": {
        "Classrooms": ["silid {room}", "room {room}", "silid-aralan {room}"],
        "Restroom": ["palikuran ng mga {gf} sa {ff} palapag", "CR ng mga {gf} sa {ff} palapag", "banyo sa {ff} palapag"],
        "Hallway": ["pasilyo ng {ff} palapag", "pasilyo malapit sa silid {room}", "tapat ng silid {room}"],
        "Front Stair": ["hagdan sa harapan", "hagdanan sa harap"],
        "Back Stair": ["hagdan sa likuran", "hagdanan sa likod"],
        "Faculty Rooms": ["silid ng mga guro sa {ff} palapag", "faculty room sa {ff} palapag"],
        "Admin Rooms": ["opisina ng admin sa {ff} palapag", "admin office sa {ff} palapag"],
        "Help Desk Room": ["help desk", "help desk sa {ff} palapag"],
    },
}
GENERIC = {
    "English": {
        "Classrooms": ["the room", "our classroom", "the classroom"], "Restroom": ["the CR", "the restroom", "the comfort room"],
        "Hallway": ["the hallway", "the corridor"], "Front Stair": ["the stairs", "the stairway"],
        "Back Stair": ["the stairs", "the stairway"], "Faculty Rooms": ["the faculty room"],
        "Admin Rooms": ["the admin office", "the office"], "Help Desk Room": ["the help desk", "the help desk room"],
    },
    "Taglish": {
        "Classrooms": ["room", "classroom", "room namin"], "Restroom": ["CR", "restroom"], "Hallway": ["hallway", "corridor"],
        "Front Stair": ["hagdan", "stairs"], "Back Stair": ["hagdan", "stairs"], "Faculty Rooms": ["faculty room", "faculty"],
        "Admin Rooms": ["admin office", "office"], "Help Desk Room": ["help desk"],
    },
    "Filipino": {
        "Classrooms": ["silid", "silid-aralan"], "Restroom": ["CR", "palikuran", "banyo"], "Hallway": ["pasilyo"],
        "Front Stair": ["hagdan", "hagdanan"], "Back Stair": ["hagdan", "hagdanan"],
        "Faculty Rooms": ["silid ng mga guro", "faculty room"], "Admin Rooms": ["opisina", "admin office"],
        "Help Desk Room": ["help desk"],
    },
}
GENDER_WORDS = {   # restroom gender words: {g}, {gt}, {gf}
    True: {"g_en": ["boys'", "men's"], "g_tl": ["boys'", "boys"], "gt": ["boys", "lalaki"], "gf": ["lalaki"]},
    False: {"g_en": ["girls'", "women's"], "g_tl": ["girls'", "girls"], "gt": ["girls", "babae"], "gf": ["babae"]},
}

# ---------------------------------------------------------------------------------------------
# Extra sentences. NEUTRAL ones are picked without looking at the severity. IMPACT ones always match it.
NEUTRAL = {
    "English": [
        "Noticed it this morning.", "It's been like this since Monday.", "Saw it around 1pm.",
        "I think it's been like this for about a week.", "I reported this before but it's still not fixed.",
        "Thank you!", "Thanks in advance.", "Please check when you can.", "Please fix ASAP.",
        "Not sure if this was already reported.", "Other students noticed it too.", "Just noticed it after lunch.",
        "It was like this yesterday too.", "Sorry if this is the wrong category.",
    ],
    "Taglish": [
        "Napansin ko lang kanina.", "Since Monday pa po ito.", "Kanina pang umaga ganito.",
        "Na-report na namin dati pero wala pa ring nangyayari.", "Thank you po!", "Pa-check naman po.",
        "ASAP po sana.", "Di ko sure kung na-report na ito.", "Napansin din ng ibang students.",
        "Ganito na rin kahapon.", "Sorry po kung mali yung category.", "Salamat po in advance.",
        "Mga 1pm ko napansin.",
    ],
    "Filipino": [
        "Napansin ko ito kaninang umaga.", "Ilang araw na itong ganito.",
        "Naiulat na namin ito dati pero hindi pa naaayos.", "Salamat po.", "Pakitingnan po agad.",
        "Pakiayos po sa lalong madaling panahon.", "Napansin din ito ng ibang estudyante.", "Ganito na rin ito kahapon.",
    ],
}
IMPACT = {
    "English": {
        "Mild": ["It's still usable for now.", "Not urgent, just letting you know.",
                 "It's minor but it's been there for a while.", "No big deal for now, but it should be fixed eventually.",
                 "We can still use it, it's just annoying.", "It doesn't really stop anyone from using the area."],
        "Concerning": ["It's getting worse every day.", "It's really affecting how we use the area.",
                       "A lot of people have complained about it already.", "Please fix it soon before it gets worse.",
                       "It's hard to use the area like this.", "It will probably get worse if nobody fixes it."],
        "Severe": ["Someone could get seriously hurt.", "Nobody can use the area right now.",
                   "It's dangerous, please send someone right away.", "People are being told to stay away from the area.",
                   "This needs attention right now, it's not safe."],
    },
    "Taglish": {
        "Mild": ["Usable pa naman for now.", "Hindi naman urgent, FYI lang po.", "Minor lang pero matagal na kasi.",
                 "Okay pa naman gamitin, medyo nakakainis lang.", "Di naman nakaka-abala masyado pero sana maayos."],
        "Concerning": ["Palala nang palala po.", "Hirap kami gamitin yung area dahil dito.", "Marami na pong nagrereklamo.",
                       "Sana maayos agad bago lumala.", "Lalala pa ito kung hindi maaayos."],
        "Severe": ["Delikado po talaga, baka may masaktan.", "Hindi na po magamit yung area.",
                   "Pakipadala po agad ng tao, hindi safe.", "Pinapalayo na po yung mga tao sa area.",
                   "Kailangan po ito ng aksyon ngayon na."],
    },
    "Filipino": {
        "Mild": ["Nagagamit pa naman ito.", "Hindi naman ito apurahan.", "Maliit na bagay lang pero matagal na.",
                 "Hindi naman ito gaanong nakakaabala."],
        "Concerning": ["Lumalala na ito araw-araw.", "Nahihirapan na kaming gamitin ang lugar.",
                       "Marami nang nagrereklamo tungkol dito.", "Lalala pa ito kung hindi maaayos agad."],
        "Severe": ["Mapanganib ito, maaaring may masaktan.", "Hindi na magamit ang lugar.",
                   "Kailangan ito ng agarang aksyon.", "Pinalalayo na ang mga tao sa lugar."],
    },
}
VAGUE_TITLES = {
    "English": ["Problem here", "Please check", "Maintenance request", "Concern", "Something's wrong", "Need help"],
    "Taglish": ["Pa-check po", "Problema sa area", "Concern lang po", "Paayos po", "Help po"],
    "Filipino": ["Pakitingnan po", "May problema", "Paki-ayos po", "Paalala po"],
}
# Shorthand for casual writers: (pattern, replacements). Each rule fires on 70% of casual reports.
CASUAL = {
    "English": [(r"\bplease\b", ["pls", "plz"]), (r"\bbecause\b", ["bc", "coz"]), (r"\bair ?conditioner\b", ["aircon", "AC"]),
                (r"\bcomfort room\b", ["CR"]), (r"\byou\b", ["u"]), (r"\bthanks\b", ["thx", "ty"])],
    "Taglish": [(r"\bhindi\b", ["di", "hnd", "d"]), (r"\bwala\b", ["wla"]), (r"\byung\b", ["ung", "yong"]),
                (r"\bnaman\b", ["nmn"]), (r"\btalaga\b", ["tlga"]), (r"\bkasi\b", ["kc", "kase"]),
                (r"\bngayon\b", ["ngaun"]), (r"\blang\b", ["lng"]), (r"\bplease\b", ["pls"]), (r"\baircon\b", ["AC", "ac"])],
    "Filipino": [(r"\bhindi\b", ["di", "hnd"]), (r"\bwala\b", ["wla"]), (r"\bngayon\b", ["ngaun"]),
                 (r"\blang\b", ["lng"]), (r"\bkasi\b", ["kc"])],
}

# ---------------------------------------------------------------------------------------------
# Scenario bank. Each language is "title | title // description | description". Titles and
# descriptions of one scenario are mixed freely, so each must stand on its own.
SCENARIOS = []


def S(category, severity, zones, en, tl, fil, w=1.0):
    def split(spec):
        titles, descriptions = spec.split("//")
        return [t.strip() for t in titles.split("|")], [d.strip() for d in descriptions.split("|")]
    SCENARIOS.append({"category": category, "severity": severity, "zones": zones, "w": w,
                      "text": {"English": split(en), "Taglish": split(tl), "Filipino": split(fil)}})


CE, EL, AC, PL = "Classroom Equipment", "Electrical Issue", "Air Conditioning or Ventilation", "Plumbing Issue"
SA, FD, SF, AX, OT = "Sanitation Concern", "Facility Damage", "Safety Concern", "Accessibility Concern", "Other"
M, C, X = "Mild", "Concerning", "Severe"

# ---- scenarios ----

# Classroom Equipment: things in a classroom. Furniture elsewhere is Facility Damage.
S(CE, M, CLASS,
  en="Wobbly armchair{loc} | One of the chairs is wobbly | Uneven chair leg{loc} // One of the armchairs in {place} wobbles because one leg is shorter than the others. | There's an armchair{loc} that rocks back and forth when you sit on it. Still usable but annoying. | A chair near the window keeps wobbling, I think a rubber foot is missing.",
  tl="Umuuga na armchair{loc} | Pa-ayos po ng gumagalaw na upuan | Wobbly chair{loc} // May isang armchair sa {place} na umuuga kasi mas maikli yung isang paa. | Yung upuan malapit sa bintana gumagalaw pag inuupuan, parang nawala yung goma sa paa. | Medyo uga yung isang armchair{loc}, nagagamit pa naman pero nakakainis.",
  fil="Umuugang upuan{loc} | Hindi pantay ang paa ng upuan // May isang upuan sa {place} na umuuga dahil hindi pantay ang mga paa nito. | Gumagalaw ang isang armchair{loc} tuwing inuupuan, mukhang nawala ang goma sa paa.")
S(CE, M, CLASS,
  en="Whiteboard hard to erase{loc} | Stained whiteboard | Whiteboard ghosting{loc} // The whiteboard in {place} has old marker stains that won't come off even with the eraser. | Writing on the whiteboard leaves ghost marks after erasing, it's hard to read the new notes. | Whiteboard{loc} needs cleaning or replacing, the old writing still shows through.",
  tl="Hirap burahin yung whiteboard{loc} | Madumi na whiteboard | Whiteboard may mantsa // Yung whiteboard sa {place} may mga mantsa ng marker na ayaw mabura kahit anong punas. | Pag binura yung sulat sa whiteboard may naiiwan pa ring bakas, hirap basahin. | Sobrang dumi na ng whiteboard{loc}, kita pa rin yung lumang sulat.",
  fil="Mahirap burahin ang whiteboard{loc} | May mantsa ang whiteboard // May mga mantsa ng marker sa whiteboard ng {place} na hindi na matanggal. | Nag-iiwan ng bakas ang mga sulat sa whiteboard kahit binura na, kaya mahirap basahin.")
S(CE, M, CLASS,
  en="Whiteboard supplies missing{loc} | No markers or eraser{loc} | Need markers and eraser // There are no working markers in {place}, all of them are dried out. | The whiteboard eraser is missing{loc} so the prof had to use tissue. | We need new markers and an eraser, the ones in the drawer are empty.",
  tl="Walang marker at eraser{loc} | Kulang yung gamit sa whiteboard{loc} | Pa-request ng marker at eraser // Wala nang gumaganang marker sa {place}, tuyo na lahat. | Nawawala yung eraser ng whiteboard kaya tissue lang gamit ni sir pambura. | Pa-request po ng bagong marker at eraser, ubos na yung nasa drawer.",
  fil="Walang marker at pambura{loc} | Kulang ang gamit sa whiteboard // Wala nang gumaganang marker sa {place} dahil tuyo na ang lahat. | Nawawala ang pambura ng whiteboard kaya tisyu ang ginagamit ng guro.")
S(CE, M, CLASS,
  en="Projector image is bad{loc} | Projector display hard to see | Projector needs maintenance{loc} // The projector in {place} works but the image is blurry and hard to read from the back. | The projector display is really dim, we have to turn off the lights to see the slides. | Projector{loc} shows everything with a yellow tint, still readable though.",
  tl="Pangit yung display ng projector{loc} | Hirap makita yung projector | Pa-maintenance po yung projector{loc} // Gumagana naman yung projector sa {place} pero malabo yung image, di mabasa sa likod. | Sobrang dim ng projector, kailangan pa patayin yung ilaw para makita yung slides. | Naninilaw yung display ng projector{loc}, nababasa pa naman.",
  fil="Hindi malinaw ang projector{loc} | Mahirap makita ang ipinapakita ng projector // Gumagana ang projector sa {place} ngunit malabo ang larawan at hindi mabasa mula sa likod. | Masyadong madilim ang projector kaya kailangang patayin ang ilaw para makita ang presentasyon.")
S(CE, M, CLASS,
  en="Projector remote problem{loc} | Projector remote missing or broken | Need a projector remote // The remote for the projector in {place} is missing, so we have to climb a chair to turn it on. | The projector remote{loc} doesn't work anymore, maybe the batteries are dead. | Can we get a new remote for the projector? The old one is gone.",
  tl="Problema sa remote ng projector{loc} | Nawawala o sira yung remote ng projector | Kailangan ng remote ng projector // Nawawala yung remote ng projector sa {place}, kailangan pa umakyat sa upuan para i-on. | Ayaw na gumana nung remote ng projector{loc}, baka lowbat lang. | Pa-request po ng bagong remote para sa projector, nawala na yung dati.",
  fil="Problema sa remote ng projector{loc} | Kailangan ng remote ng projector // Nawawala ang remote ng projector sa {place} kaya kailangang umakyat sa upuan para buksan ito. | Hindi na gumagana ang remote ng projector{loc}, baka ubos na ang baterya.")
S(CE, M, CLASS,
  en="Loose HDMI cable{loc} | HDMI cable worn out | Display flickers when cable moves // The HDMI cable in {place} is worn out and the screen flickers if you move it. | The HDMI cable{loc} only works if you hold it at a certain angle. | The connector of the HDMI cable is loose, the projector still works if nobody touches it.",
  tl="Maluwag yung HDMI cable{loc} | Sira na HDMI cable | Nagfi-flicker pag ginagalaw yung cable // Luma na yung HDMI cable sa {place}, nagfi-flicker yung screen pag nagalaw. | Gumagana lang yung HDMI cable{loc} pag naka-angle ng tama. | Maluwag yung dulo ng HDMI, okay lang basta walang gagalaw.",
  fil="Maluwag ang HDMI cable{loc} | Luma na ang HDMI cable // Luma na ang HDMI cable sa {place} at kumukurap ang screen kapag nagagalaw ito. | Gumagana lamang ang HDMI cable{loc} kapag hinawakan sa tamang anggulo.")
S(CE, M, CLASS,
  en="Teacher's table drawer broken{loc} | Broken drawer on the teacher's desk | Problem with the desk drawer // The drawer of the teacher's table in {place} is stuck and won't open. | The drawer on the prof's desk{loc} came off its rail and won't close properly. | The teacher's desk drawer handle fell off.",
  tl="Sira yung drawer ng teacher's table{loc} | Sira drawer ng mesa ni sir | Problema sa drawer ng mesa // Ayaw bumukas nung drawer ng teacher's table sa {place}. | Natanggal sa riles yung drawer ng desk ng prof{loc}, di na maisara nang maayos. | Natanggal yung hawakan ng drawer ng teacher's table.",
  fil="Sira ang drawer ng mesa ng guro{loc} | Problema sa drawer ng mesa // Naipit at hindi na mabuksan ang drawer ng mesa ng guro sa {place}. | Natanggal sa riles ang drawer ng mesa ng guro{loc} kaya hindi na maisara nang maayos.")
S(CE, M, CLASS,
  en="Broken writing board on armchair{loc} | Armchair tablet arm loose | One chair's desk part is broken // The writing board of one armchair in {place} is loose and tilts when you write. | One armchair{loc} has a cracked tablet arm, you can still sit but writing is hard. | The desk part of a chair near the door is loose, a screw is missing.",
  tl="Sira yung sulatan ng armchair{loc} | Maluwag yung arm ng upuan | Basag yung patungan ng isang upuan // Maluwag yung sulatan ng isang armchair sa {place}, tumatagilid pag nagsusulat. | May basag yung writing board ng isang armchair{loc}, nauupuan pa pero hirap magsulat. | Yung upuan malapit sa pinto maluwag yung patungan, may kulang na turnilyo.",
  fil="Sira ang sulatan ng upuan{loc} | Maluwag ang patungan ng armchair // Maluwag ang sulatan ng isang armchair sa {place} at tumatagilid kapag sinusulatan. | May lamat ang patungan ng isang armchair{loc}, nauupuan pa ngunit mahirap sumulat.")
S(CE, M, CLASS, w=0.7,
  en="Wall clock problem{loc} | Classroom clock is wrong | Clock needs fixing // The wall clock in {place} stopped, probably needs a new battery. | The clock{loc} is 20 minutes behind and confuses everyone about the time. | Clock in the room has been dead for days.",
  tl="Sira yung wall clock{loc} | Mali yung orasan | Pakiayos yung clock // Huminto na yung wall clock sa {place}, baka kailangan lang ng battery. | Late ng 20 minutes yung orasan{loc}, nalilito kami sa oras. | Ilang araw nang patay yung clock sa room.",
  fil="Sira ang orasan{loc} | Problema sa orasan // Huminto na ang orasan sa {place}, marahil kailangan na ng bagong baterya. | Huli ng dalawampung minuto ang orasan{loc} kaya nalilito ang mga estudyante sa oras.")
S(CE, M, CLASS,
  en="Projector screen damaged{loc} | Old projector screen | Projector screen needs replacing // There's a small tear on the projector screen in {place}, slides still show fine. | The projector screen{loc} has stains in the middle that show on the slides. | The pull-down screen is wrinkled at the bottom but it's usable.",
  tl="Sira yung projector screen{loc} | Luma na yung projector screen | Pakipalitan yung screen // May maliit na punit yung projector screen sa {place}, kita pa naman yung slides. | May mantsa sa gitna ng projector screen{loc}, kita sa slides. | Kulubot yung baba ng screen pero nagagamit pa.",
  fil="Sira ang projector screen{loc} | Luma na ang projector screen // May maliit na punit ang projector screen sa {place} ngunit nakikita pa rin ang presentasyon. | May mantsa sa gitna ng projector screen{loc} na lumalabas sa mga slide.")
S(CE, M, CLASS, w=0.7,
  en="Classroom audio problem{loc} | Speaker and mic quality is bad | Weak classroom speaker // The speaker in {place} is very soft even at full volume. | The mic{loc} works but there's a crackling sound sometimes. | The audio for videos is hard to hear from the back, the speaker seems weak.",
  tl="Problema sa audio{loc} | Pangit yung sound ng speaker at mic | Mahinang speaker // Sobrang hina ng speaker sa {place} kahit naka-max na. | Gumagana yung mic{loc} pero minsan may crackling sound. | Di marinig sa likod yung audio pag may video, mahina yung speaker.",
  fil="Problema sa speaker at mikropono{loc} | Hindi maayos ang tunog // Napakahina ng speaker sa {place} kahit nakataas na ang lakas. | Gumagana ang mikropono{loc} ngunit may kaluskos paminsan-minsan.")
S(CE, M, CLASS,
  en="Vandalized armchairs{loc} | Writing on desks | Graffiti on chairs // Some armchairs in {place} have writing and drawings all over the writing boards. | Someone carved words into a few desks{loc}. | The chairs at the back are covered in pen marks and stickers.",
  tl="May vandal yung mga armchair{loc} | Sinulatan yung mga upuan | May drawing sa desk // May mga sulat at drawing yung ilang armchair sa {place}. | May nag-ukit ng mga salita sa ilang desk{loc}. | Puno ng ballpen marks at stickers yung mga upuan sa likod.",
  fil="May vandalismo sa mga upuan{loc} | Sinulatan ang mga upuan // May mga sulat at guhit ang ilang upuan sa {place}. | May umukit ng mga salita sa ilang mesa{loc}.")
S(CE, M, CLASS, w=0.6,
  en="Squeaky chairs{loc} | Noisy armchairs | Chairs squeak during exams // The armchairs in {place} squeak loudly whenever someone moves. | A few chairs{loc} make a creaking noise, it's distracting during quizzes. | The chairs need oil or something, they squeak a lot.",
  tl="Maingay yung mga upuan{loc} | Lumalangitngit yung armchairs | Ang ingay ng upuan pag quiz // Lumalangitngit yung mga armchair sa {place} pag gumagalaw. | Yung ibang upuan{loc} ang ingay, nakaka-distract pag quiz. | Kailangan na siguro lagyan ng langis yung mga upuan, sobrang ingay.",
  fil="Lumalangitngit ang mga upuan{loc} | Maingay ang mga armchair // Malakas lumangitngit ang mga armchair sa {place} tuwing may gumagalaw. | Nakakaabala ang ingay ng ilang upuan{loc} lalo na kapag may pagsusulit.")
S(CE, M, CLASS, w=0.7,
  en="Classroom TV display problem{loc} | TV screen has defects | TV display not clear // The TV in {place} has a few lines on the screen but it still works. | The classroom TV{loc} has dead pixels in one corner. | The TV display looks greenish, readable but distracting.",
  tl="May problema yung display ng TV{loc} | May sira yung screen ng TV | Di malinaw yung TV // May mga guhit sa screen ng TV sa {place} pero gumagana pa. | May dead pixels yung TV{loc} sa isang gilid. | Medyo greenish yung display ng TV, nababasa pa naman.",
  fil="May problema ang screen ng TV{loc} | Hindi malinaw ang TV // May ilang guhit sa screen ng TV sa {place} ngunit gumagana pa ito. | May mga sirang pixel ang TV{loc} sa isang sulok ng screen.")
S(CE, C, CLASS, w=2,
  en="Projector not turning on{loc} | Projector won't turn on | Dead projector{loc} // The projector in {place} won't turn on at all, the power light doesn't even blink. | We couldn't use the projector{loc} for the whole class, it doesn't power on. | Projector is dead. Our prof had to cancel the presentation.",
  tl="Ayaw mag-on ng projector{loc} | Sira yung projector | Patay yung projector{loc} // Ayaw talaga mag-on nung projector sa {place}, walang ilaw kahit yung power. | Di namin nagamit yung projector{loc} buong klase, ayaw bumukas. | Patay yung projector, na-cancel tuloy yung reporting namin.",
  fil="Hindi bumubukas ang projector{loc} | Sira ang projector // Hindi na bumubukas ang projector sa {place}, wala man lang ilaw ang power. | Hindi namin nagamit ang projector{loc} sa buong klase dahil ayaw nitong bumukas.")
S(CE, C, CLASS, w=1.5,
  en="Projector says no signal{loc} | HDMI port not working{loc} | Laptop won't connect to projector // The projector in {place} turns on but keeps saying no signal with every laptop we tried. | The HDMI port{loc} seems dead, nothing shows on the projector. | None of our laptops can display on the projector, we tried three different ones.",
  tl="No signal yung projector{loc} | Sira yung HDMI port | Ayaw mag-connect ng laptop sa projector // Bumubukas yung projector sa {place} pero laging no signal kahit anong laptop. | Parang patay na yung HDMI port{loc}, walang lumalabas sa projector. | Wala sa mga laptop namin ang nagdi-display, tatlo na sinubukan namin.",
  fil="Walang signal ang projector{loc} | Sira ang HDMI port // Bumubukas ang projector sa {place} ngunit laging walang signal kahit anong laptop ang ikabit. | Mukhang sira ang HDMI port{loc} dahil walang lumalabas sa projector.")
S(CE, C, CLASS,
  en="Projector screen stuck{loc} | Screen won't roll down | Pull-down screen broken // The projector screen in {place} is stuck and won't come down, so we project on the wall. | The pull-down screen{loc} snapped back up and now won't lock. | The screen mechanism is broken, it won't stay down during class.",
  tl="Stuck yung projector screen{loc} | Ayaw bumaba ng screen | Sira yung pull-down screen // Stuck yung projector screen sa {place}, sa pader na lang kami nagpo-project. | Bumalik pataas yung screen{loc} tapos ayaw na mag-lock. | Sira yung screen, ayaw manatili pababa habang may klase.",
  fil="Hindi bumababa ang projector screen{loc} | Sira ang screen ng projector // Naipit ang projector screen sa {place} kaya sa pader na lang nagpo-project. | Sira ang mekanismo ng screen{loc} at hindi ito nananatiling nakababa.")
S(CE, C, CLASS, w=1.5,
  en="Several broken armchairs{loc} | Many chairs are broken | Cracked chair seats{loc} // At least five armchairs in {place} have cracked seats, so some students have to stand. | Many chairs{loc} are broken and we have to borrow from the next room. | Half the armchairs at the back are broken, it's hard to fit the whole class.",
  tl="Daming sirang armchair{loc} | Sira yung mga upuan | Basag yung mga upuan{loc} // Lima na yung armchair sa {place} na basag yung upuan, may mga nakatayo na lang. | Ang daming sirang upuan{loc}, nanghihiram pa kami sa kabilang room. | Kalahati ng armchairs sa likod sira, di kami kasya lahat.",
  fil="Maraming sirang upuan{loc} | Basag ang mga upuan // Lima nang armchair sa {place} ang basag ang upuan kaya may mga estudyanteng nakatayo. | Maraming sirang upuan{loc} kaya nanghihiram pa kami sa kabilang silid.")
S(CE, C, CLASS,
  en="Not enough chairs{loc} | Missing armchairs | Students standing because of missing chairs // There aren't enough chairs in {place} for the whole section, some of us stand every meeting. | About ten armchairs went missing{loc}, maybe moved to another room. | We are 45 in the class but there are only 35 chairs.",
  tl="Kulang yung upuan{loc} | Nawawala yung mga armchair | Nakatayo kami kasi kulang upuan // Kulang yung upuan sa {place}, may nakatayo every meeting. | Mga sampung armchair yung nawala{loc}, baka nilipat sa ibang room. | 45 kami sa class pero 35 lang yung upuan.",
  fil="Kulang ang upuan{loc} | Nawawala ang mga upuan // Kulang ang upuan sa {place} kaya may mga nakatayo tuwing klase. | Halos sampung upuan ang nawawala{loc}, baka inilipat sa ibang silid.")
S(CE, C, CLASS,
  en="Damaged whiteboard{loc} | Whiteboard can't be used properly | Broken whiteboard surface // The whiteboard in {place} has a big crack in the middle, you can't write on that part. | The whiteboard surface{loc} is peeling off and markers don't write on it anymore. | There's a dent and a hole in the board, the prof can only use one side.",
  tl="Sira yung whiteboard{loc} | Di magamit nang maayos yung whiteboard | Sira yung surface ng whiteboard // May malaking crack sa gitna ng whiteboard sa {place}, di na masulatan yung part na yun. | Natutuklap na yung surface ng whiteboard{loc}, di na sumusulat yung marker. | May butas yung board, isang side lang nagagamit ni maam.",
  fil="Sira ang whiteboard{loc} | Hindi magamit nang maayos ang whiteboard // May malaking lamat sa gitna ng whiteboard sa {place} kaya hindi na masulatan ang bahaging iyon. | Natutuklap na ang ibabaw ng whiteboard{loc} at hindi na sumusulat ang marker.")
S(CE, C, CLASS,
  en="Classroom TV not working{loc} | TV won't turn on | Smart TV dead{loc} // The TV in {place} won't turn on, so we can't show our slides. | The smart TV{loc} just shows a black screen even when the light is on. | Our TV for presentations stopped working yesterday.",
  tl="Ayaw bumukas ng TV{loc} | Sira yung TV | Patay yung smart TV // Ayaw bumukas nung TV sa {place}, di namin ma-present yung slides. | Black screen lang yung smart TV{loc} kahit naka-on yung ilaw. | Huminto gumana yung TV namin para sa reporting kahapon.",
  fil="Hindi bumubukas ang TV{loc} | Sira ang TV // Hindi bumubukas ang TV sa {place} kaya hindi maipakita ang presentasyon. | Itim lang ang screen ng TV{loc} kahit nakabukas ang ilaw nito.")
S(CE, C, CLASS,
  en="Mic and speakers not working{loc} | No sound in the classroom | Audio system dead // The mic and speakers in {place} don't work, the prof can't be heard in a big class. | No sound comes out of the speakers{loc}, we couldn't play the video for the lesson. | The wireless mic is dead and the replacement batteries didn't help.",
  tl="Ayaw gumana ng mic at speakers{loc} | Walang sound sa classroom | Sira mic at speaker // Di gumagana yung mic at speakers sa {place}, di marinig si sir sa likod. | Walang lumalabas na sound sa speakers{loc}, di namin napanood yung video. | Patay yung wireless mic, pinalitan na ng battery pero ganun pa rin.",
  fil="Hindi gumagana ang mikropono at speaker{loc} | Walang tunog sa silid // Hindi gumagana ang mikropono at speaker sa {place} kaya hindi marinig ang guro sa likod. | Walang lumalabas na tunog sa speaker{loc} kaya hindi napanood ang video.")
S(CE, C, CLASS,
  en="Classroom computer won't start{loc} | Teacher's PC not booting | Instructor computer stuck on logo // The teacher's computer in {place} won't boot, it's stuck on the logo screen. | The classroom PC{loc} shuts down by itself after a few minutes. | The instructor's computer doesn't turn on, the prof had to use her phone.",
  tl="Ayaw mag-boot ng PC{loc} | Sira yung computer ng teacher | Stuck sa logo yung PC // Ayaw mag-boot nung computer ng teacher sa {place}, stuck lang sa logo. | Namamatay mag-isa yung classroom PC{loc} after ilang minutes. | Di bumubukas yung computer ni maam, phone na lang ginamit niya.",
  fil="Hindi bumubukas ang computer{loc} | Sira ang computer ng guro // Hindi bumubukas ang computer ng guro sa {place} at nakatigil lamang sa logo. | Kusang namamatay ang computer{loc} pagkalipas ng ilang minuto.")
S(CE, C, CLASS,
  en="Armchair with sharp broken edge{loc} | Exposed metal on chair | Chair tore a student's pants // An armchair in {place} has a broken frame with a sharp metal edge sticking out. | A student's pants got torn by an exposed screw on a chair{loc}. | One chair has a jagged metal part under the writing board, someone could get cut.",
  tl="Matulis na bakal sa armchair{loc} | May nakalabas na bakal sa upuan | Nasabit yung pants ng student sa upuan // May armchair sa {place} na sira yung frame, may matulis na bakal na nakalabas. | Napunit yung pants ng classmate ko dahil sa nakalabas na turnilyo sa upuan{loc}. | May matalim na bakal sa ilalim ng sulatan ng isang upuan, baka may masugatan.",
  fil="Matulis na bakal sa upuan{loc} | May nakausling bakal sa armchair // May armchair sa {place} na sira ang frame at may nakausling matulis na bakal. | Napunit ang pantalon ng isang estudyante dahil sa nakausling turnilyo sa upuan{loc}.")
S(CE, X, CLASS,
  en="Ceiling projector hanging loose{loc} | Projector about to fall | Projector mount broken{loc} // The ceiling mount of the projector in {place} is broken and the projector is hanging by its cables above the students. | The projector{loc} is tilting down from the ceiling, one bracket already fell off. | The projector looks like it could drop any minute, we moved the chairs away from under it.",
  tl="Nakabitin na lang yung projector{loc} | Babagsak na yung projector | Sira yung mount ng projector // Sira yung mount ng projector sa {place}, nakabitin na lang sa cables sa taas ng mga upuan. | Nakatagilid na pababa yung projector{loc}, natanggal na yung isang bracket. | Parang babagsak anytime yung projector, inusog namin yung mga upuan sa ilalim.",
  fil="Nakabitin na lamang ang projector{loc} | Babagsak ang projector // Sira ang kinakabitan ng projector sa {place} at nakabitin na lamang ito sa mga kable sa itaas ng mga upuan. | Nakatagilid na pababa ang projector{loc} at natanggal na ang isang bracket.")
S(CE, X, CLASS,
  en="TV about to fall off the wall{loc} | TV mount pulling out of the wall | Wall-mounted TV loose // The wall-mounted TV in {place} is hanging off one bracket and could fall on the front row. | The TV{loc} slipped down on its mount and is tilting over the students' seats. | The TV mount is pulling out of the wall, there's cracked plaster around the screws.",
  tl="Babagsak na yung TV sa pader{loc} | Natatanggal yung mount ng TV | Maluwag yung TV sa wall // Isang bracket na lang humahawak sa TV sa {place}, baka bumagsak sa harap. | Dumulas pababa yung TV{loc} sa mount, nakatagilid na sa taas ng mga upuan. | Natatanggal na sa pader yung kinakabitan ng TV, may crack na sa paligid ng turnilyo.",
  fil="Babagsak ang TV mula sa pader{loc} | Natatanggal ang kinakabitan ng TV // Isang bracket na lamang ang humahawak sa TV sa {place} at maaari itong bumagsak sa unahan. | Dumulas pababa ang TV{loc} sa kinakabitan nito at nakatagilid na sa itaas ng mga upuan.")
S(CE, X, CLASS, w=0.8,
  en="Armchair collapsed, student hurt{loc} | Chair broke while a student was sitting | Student injured by broken chair // An armchair in {place} collapsed while a student was sitting and she hit her head on the floor. | A chair{loc} broke under a classmate and he cut his hand on the frame, he went to the clinic. | A student fell when the chair leg snapped, the other chairs have the same cracks.",
  tl="Bumigay yung armchair, may nasaktan{loc} | Nasira yung upuan habang may nakaupo | Na-injure dahil sa sirang upuan // Bumigay yung armchair sa {place} habang may nakaupo, tumama ulo niya sa sahig. | Nabali yung upuan{loc} habang nakaupo si classmate, nasugatan kamay niya, dinala sa clinic. | Nahulog yung student nung nabali yung paa ng upuan, may crack din yung ibang upuan.",
  fil="Bumigay ang upuan at may nasaktan{loc} | Nasaktan ang estudyante dahil sa sirang upuan // Bumigay ang isang armchair sa {place} habang may nakaupo at tumama ang ulo niya sa sahig. | Nabali ang upuan{loc} habang may nakaupo at nasugatan ang kamay ng estudyante kaya dinala sa klinika.")
S(CE, X, CLASS,
  en="Projector is smoking{loc} | Smoke from the projector | Burning smell from the projector{loc} // The projector in {place} started giving off smoke and a burnt smell in the middle of the lecture. | The projector{loc} made a popping sound and now there's smoke coming from the vents, we unplugged it. | The projector got very hot and started smoking during class.",
  tl="Umuusok yung projector{loc} | May usok sa projector | Amoy sunog yung projector{loc} // Biglang umusok at nangamoy sunog yung projector sa {place} habang may lecture. | Pumutok yung projector{loc} tapos may usok na lumalabas sa vents, binunot na namin. | Sobrang init ng projector tapos umusok habang may klase.",
  fil="Umuusok ang projector{loc} | May usok mula sa projector // Biglang umusok at nangamoy sunog ang projector sa {place} habang may lektyur. | Pumutok ang projector{loc} at may usok na lumalabas sa mga butas nito kaya binunot namin.")
S(CE, X, CLASS,
  en="Cabinet or shelf fell on students{loc} | Heavy furniture fell, someone got hurt | Falling cabinet in the classroom // The steel cabinet in {place} tipped over and hit a student's leg, she's at the clinic. | A shelf{loc} came off the wall with the books and fell on the desks below, one student got hurt. | The tall cabinet at the back fell forward when someone opened it and hit a student's shoulder.",
  tl="May nadaganan ng cabinet o shelf{loc} | Bumagsak yung mabigat na gamit, may nasaktan | Bumagsak yung cabinet o shelf sa classroom // Tumumba yung steel cabinet sa {place} at tumama sa binti ng student, nasa clinic na siya. | Natanggal sa pader yung shelf{loc} kasama yung mga libro, bumagsak sa mga desk, may nasaktan. | Tumumba pa-harap yung mataas na cabinet sa likod nung binuksan, tinamaan yung balikat ng student.",
  fil="May nadaganan ng kabinet o istante{loc} | Bumagsak ang mabigat na gamit at may nasaktan // Tumumba ang bakal na kabinet sa {place} at tumama sa binti ng isang estudyante kaya nasa klinika siya. | Natanggal sa pader ang istante{loc} at bumagsak sa mga mesa sa ilalim, may nasaktang estudyante.")

# Electrical Issue: lights, outlets, switches, wiring, power.
S(EL, M, ALL, w=1.5,
  en="Busted light{loc} | One light is out{loc} | Dead fluorescent tube // One of the lights in {place} is busted and needs to be replaced. | A fluorescent tube{loc} is dead, the rest of the lights are fine. | One bulb is out, it's a little darker on one side but okay.",
  tl="Pundido yung ilaw{loc} | Patay yung isang ilaw | Sira isang fluorescent // Pundido yung isang ilaw sa {place}, pakipalitan po. | May isang fluorescent{loc} na patay na, okay naman yung iba. | Isang ilaw lang yung patay, medyo madilim sa isang side pero okay lang.",
  fil="Pundido ang isang ilaw{loc} | Patay ang isang bombilya // Pundido na ang isang ilaw sa {place} at kailangan nang palitan. | May isang fluorescent{loc} na patay na ngunit maayos naman ang iba.")
S(EL, M, INDOOR + CR,
  en="Flickering light{loc} | Light keeps blinking | One light flickers // One light in {place} flickers every few seconds. | There's a flickering tube light{loc}, kind of distracting but we can still see. | The light above the door blinks on and off sometimes.",
  tl="Nagfi-flicker yung ilaw{loc} | Kumukurap yung ilaw | Pa-check yung blinking na ilaw // May isang ilaw sa {place} na kumukurap every few seconds. | Nagfi-flicker yung isang tube light{loc}, nakaka-distract pero kita pa naman. | Yung ilaw sa may pinto nagpapatay-sindi minsan.",
  fil="Kumukurap ang ilaw{loc} | Patay-sindi ang ilaw // Kumukurap ang isang ilaw sa {place} kada ilang segundo. | May isang ilaw{loc} na patay-sindi, nakakaabala ngunit nakakakita pa rin.")
S(EL, M, ROOMS + CR + HALL,
  en="Light switch needs fixing{loc} | Damaged light switch | Switch cover problem // The light switch in {place} is loose but still works. | The switch cover{loc} is cracked, the switch itself works fine. | The switch plate is hanging off the wall a bit, needs a screw.",
  tl="Pakiayos yung switch{loc} | Sira yung switch ng ilaw | Problema sa cover ng switch // Maluwag yung switch ng ilaw sa {place} pero gumagana pa naman. | Basag yung cover ng switch{loc}, okay pa naman yung switch. | Medyo natatanggal na yung switch plate sa pader, kailangan lang ng turnilyo.",
  fil="Kailangang ayusin ang switch ng ilaw{loc} | Sira ang switch // Maluwag ang switch ng ilaw sa {place} ngunit gumagana pa rin ito. | Basag ang takip ng switch{loc} pero maayos pa ang switch mismo.")
S(EL, M, ROOMS + HALL,
  en="Damaged outlet cover{loc} | Outlet plate broken | Outlet cover needs replacing // The cover of an outlet in {place} is cracked but no wires are showing. | An outlet plate{loc} is broken at the corner, the outlet still works. | One outlet cover is loose and missing a screw.",
  tl="Sira yung cover ng outlet{loc} | Sira yung takip ng saksakan | Palitan yung outlet cover // Basag yung cover ng isang outlet sa {place} pero walang wire na nakalabas. | Sira yung gilid ng takip ng saksakan{loc}, gumagana pa naman. | Maluwag yung cover ng isang outlet, kulang ng turnilyo.",
  fil="Basag ang takip ng saksakan{loc} | Sira ang takip ng outlet // Basag ang takip ng isang saksakan sa {place} ngunit walang nakalabas na kable. | Sira ang gilid ng takip ng saksakan{loc} pero gumagana pa ito.")
S(EL, M, ROOMS + HALL,
  en="Outlet not working{loc} | Dead socket near the window | One outlet has no power // One outlet in {place} has no power, the others work so we just use those. | The socket near the window{loc} doesn't charge anything. | The outlet at the back isn't working, not a big problem since the front ones work.",
  tl="Ayaw gumana ng isang outlet{loc} | Walang kuryente yung saksakan sa may bintana | Patay yung isang socket // May isang outlet sa {place} na walang kuryente, sa iba na lang kami nagcha-charge. | Ayaw mag-charge nung saksakan sa may bintana{loc}. | Di gumagana yung outlet sa likod, okay lang kasi gumagana yung sa harap.",
  fil="Walang kuryente ang isang saksakan{loc} | Sira ang isang outlet // May isang saksakan sa {place} na walang kuryente kaya sa iba na lamang nagcha-charge. | Hindi gumagana ang saksakan malapit sa bintana{loc}.")
S(EL, M, HALL + STAIRS,
  en="Lights always on during the day{loc} | Lights left on all night | Wasted electricity // The lights in {place} are on the whole day even when it's bright outside. | The lights{loc} were still on at night when the building was empty. | The switch for these lights seems stuck, they never turn off.",
  tl="Laging bukas yung ilaw{loc} | Naiwang bukas yung ilaw magdamag | Sayang kuryente // Bukas buong araw yung ilaw sa {place} kahit maliwanag naman sa labas. | Bukas pa rin yung ilaw{loc} kahit gabi na at wala nang tao. | Parang stuck yung switch nito, di na namamatay yung ilaw.",
  fil="Laging nakabukas ang ilaw{loc} | Naiwang bukas ang ilaw // Nakabukas buong araw ang ilaw sa {place} kahit maliwanag sa labas. | Nakabukas pa rin ang ilaw{loc} kahit gabi na at wala nang tao.")
S(EL, M, INDOOR,
  en="Buzzing light fixture{loc} | Light makes a humming noise | Noisy tube light // The light fixture in {place} makes a buzzing sound all day. | One of the lights{loc} hums loudly, it's distracting during quiet work. | There's a humming noise from the lights near the front.",
  tl="Umuugong yung ilaw{loc} | May tunog yung ilaw | Maingay yung tube light // May buzzing sound yung ilaw sa {place} buong araw. | Yung isang ilaw{loc} umuugong, nakaka-distract pag tahimik. | May humming sound galing sa mga ilaw sa harap.",
  fil="Umuugong ang ilaw{loc} | May ingay ang ilaw // May ugong na nanggagaling sa ilaw sa {place} buong araw. | Umuugong nang malakas ang isa sa mga ilaw{loc}, nakakaabala kapag tahimik.")
S(EL, C, ROOMS + HALL, w=1.5,
  en="Half the lights are out{loc} | Too dark, several lights dead | Many busted lights{loc} // Almost half of the lights in {place} are dead, it's too dark to read. | Four tube lights{loc} are out and we have to use phone flashlights to read our notes. | Most of the lights at the back are busted, the whole side is dark.",
  tl="Kalahati ng ilaw patay{loc} | Sobrang dilim, daming pundido | Daming sirang ilaw{loc} // Halos kalahati ng ilaw sa {place} patay na, sobrang dilim para magbasa. | Apat na tube light{loc} yung patay, nagfla-flashlight na lang kami para makabasa. | Halos lahat ng ilaw sa likod pundido, madilim yung buong side.",
  fil="Kalahati ng ilaw ay patay{loc} | Masyadong madilim dahil sa sirang ilaw // Halos kalahati ng mga ilaw sa {place} ay patay na kaya napakadilim para magbasa. | Apat na ilaw{loc} ang patay kaya gumagamit na lamang kami ng flashlight ng cellphone.")
S(EL, C, ROOMS,
  en="No power in the outlets{loc} | All sockets dead | Can't charge laptops // None of the outlets in {place} work, nobody can charge laptops or plug anything in. | All the sockets{loc} stopped working since yesterday, only the lights work. | The outlets have no power at all and we need them for our laptops.",
  tl="Walang kuryente sa outlets{loc} | Patay lahat ng saksakan | Di makapag-charge ng laptop // Walang gumaganang outlet sa {place}, walang makapag-charge o makapagsaksak. | Lahat ng saksakan{loc} patay since kahapon, ilaw lang gumagana. | Walang kuryente sa outlets, kailangan namin para sa mga laptop.",
  fil="Walang kuryente sa mga saksakan{loc} | Patay lahat ng outlet // Wala nang gumaganang saksakan sa {place} kaya hindi makapag-charge ng laptop. | Lahat ng saksakan{loc} ay walang kuryente mula pa kahapon, ilaw lamang ang gumagana.")
S(EL, C, ROOMS + HALL,
  en="Circuit breaker keeps tripping{loc} | Power keeps cutting off | Breaker trips every hour // The breaker for {place} trips several times a day and the power goes out each time. | Power{loc} keeps cutting off whenever the aircon and computers run together. | We have to ask the guard to reset the breaker almost every hour.",
  tl="Laging nagta-trip yung breaker{loc} | Paputol-putol yung kuryente | Nagta-trip ang breaker every hour // Ilang beses sa isang araw nagta-trip yung breaker ng {place}, nawawalan ng kuryente. | Namamatay yung kuryente{loc} pag sabay yung aircon at computers. | Halos every hour pinapa-reset namin sa guard yung breaker.",
  fil="Paulit-ulit na nagta-trip ang breaker{loc} | Paputol-putol ang kuryente // Ilang beses sa isang araw nagta-trip ang breaker ng {place} at nawawalan ng kuryente. | Nawawalan ng kuryente{loc} tuwing sabay na gumagana ang aircon at mga computer.")
S(EL, C, CLASS,
  en="All the lights are flickering{loc} | Lights flicker nonstop | Flickering lights giving headaches // All the lights in {place} flicker nonstop and some of us are getting headaches. | The lights{loc} keep blinking the whole class, it's hard to focus or read. | Constant flickering from the ceiling lights, it gets worse every day.",
  tl="Nagfi-flicker lahat ng ilaw{loc} | Walang tigil kumukurap yung ilaw | Nakakasakit ng ulo yung ilaw // Lahat ng ilaw sa {place} walang tigil kumukurap, sumasakit na ulo ng iba sa amin. | Buong klase kumukurap yung ilaw{loc}, hirap mag-focus at magbasa. | Grabe yung pag-flicker ng ilaw sa ceiling, palala nang palala.",
  fil="Kumukurap ang lahat ng ilaw{loc} | Walang tigil na pagkurap ng ilaw // Walang tigil na kumukurap ang lahat ng ilaw sa {place} at sumasakit na ang ulo ng ilan sa amin. | Kumukurap ang mga ilaw{loc} sa buong klase kaya mahirap magbasa.")
S(EL, C, STAIRS,
  en="No lights{loc} | Stairwell is dark | Stair lights not working // The lights{loc} are all out, it's very dark after 5pm. | The stairwell lights are dead and people use their phones to see the steps. | Lights on the stairs have been out for days, it's hard to see the steps at night.",
  tl="Walang ilaw{loc} | Madilim yung stairwell | Patay ilaw ng hagdan // Patay lahat ng ilaw{loc}, sobrang dilim pag 5pm na. | Patay yung ilaw sa stairwell, nagpo-phone flashlight yung mga tao para makita yung steps. | Ilang araw nang patay yung ilaw sa hagdan, di makita yung baitang pag gabi.",
  fil="Walang ilaw{loc} | Madilim ang hagdanan // Patay ang lahat ng ilaw{loc} kaya napakadilim pagsapit ng alas-singko. | Ilang araw nang patay ang ilaw sa hagdan kaya hindi makita ang mga baitang sa gabi.")
S(EL, C, CR,
  en="No lights{loc} | Restroom lights not working | Dark CR // All the lights{loc} are out, people have to use their phone flashlight inside. | The restroom is completely dark because the lights died. | Lights in the CR have not been working since this morning.",
  tl="Walang ilaw{loc} | Patay ilaw sa CR | Madilim yung CR // Patay lahat ng ilaw{loc}, naka-flashlight na lang pag papasok. | Sobrang dilim sa loob ng CR kasi patay yung ilaw. | Di gumagana yung ilaw sa CR since kaninang umaga.",
  fil="Walang ilaw{loc} | Madilim ang palikuran // Patay ang lahat ng ilaw{loc} kaya kailangang gumamit ng flashlight sa loob. | Napakadilim sa loob ng CR dahil patay ang mga ilaw.")
S(EL, C, ROOMS,
  en="Overloaded extension cord{loc} | Extension cord getting hot | Too many plugs on one outlet // The extension cord in {place} gets warm because too many chargers are plugged in. | The power strip{loc} feels hot after an hour of use. | There's only one outlet so everything is plugged into one extension and it smells a bit warm.",
  tl="Overloaded yung extension{loc} | Umiinit yung extension cord | Daming nakasaksak sa isang outlet // Umiinit yung extension sa {place} kasi ang daming nakasaksak na charger. | Mainit na yung power strip{loc} after isang oras. | Isa lang yung outlet kaya lahat nakasaksak sa isang extension, medyo amoy init na.",
  fil="Umiinit ang extension cord{loc} | Masyadong maraming nakasaksak // Umiinit ang extension cord sa {place} dahil napakaraming charger ang nakasaksak. | Mainit na ang power strip{loc} pagkalipas ng isang oras na paggamit.")
S(EL, C, ROOMS + HALL,
  en="Loose outlet{loc} | Plugs keep falling out of the socket | Socket is loose inside the wall // The outlet in {place} is so loose that plugs fall out by themselves. | The socket{loc} moves inside the wall when you plug something in. | Chargers won't stay plugged in this outlet, it's loose and wobbly.",
  tl="Maluwag yung outlet{loc} | Natatanggal yung plug sa saksakan | Gumagalaw yung saksakan sa pader // Sobrang luwag ng outlet sa {place}, kusang natatanggal yung plug. | Gumagalaw sa loob ng pader yung saksakan{loc} pag nagsasaksak. | Ayaw kumapit ng charger dito sa outlet, maluwag at umuuga.",
  fil="Maluwag ang saksakan{loc} | Natatanggal ang plug sa saksakan // Napakaluwag ng saksakan sa {place} kaya kusang natatanggal ang plug. | Gumagalaw sa loob ng pader ang saksakan{loc} tuwing may isinasaksak.")
S(EL, C, ROOMS,
  en="Power fluctuating{loc} | Lights dimming and computers restarting | Unstable electricity // The power in {place} keeps fluctuating, the lights dim and the computers restart. | Electricity{loc} is unstable today, our PCs shut down twice. | The lights go dim then bright again every few minutes.",
  tl="Pabago-bago yung kuryente{loc} | Nagri-restart yung computers | Hindi stable yung kuryente // Pabago-bago yung kuryente sa {place}, dumidilim yung ilaw tapos nagri-restart yung computers. | Unstable yung kuryente{loc} ngayon, dalawang beses nag-shutdown yung PCs. | Dumidilim tapos lumiliwanag yung ilaw every few minutes.",
  fil="Pabago-bago ang kuryente{loc} | Hindi matatag ang kuryente // Pabago-bago ang kuryente sa {place} kaya dumidilim ang ilaw at nagre-restart ang mga computer. | Dalawang beses nang namatay ang mga computer{loc} dahil sa paputol-putol na kuryente.")
S(EL, C, ROOMS + CR,
  en="Light switch broken{loc} | Can't turn on the lights | Switch does nothing // The light switch in {place} is broken, we can't turn on the lights at all. | Pressing the switch{loc} does nothing, the lights stay off. | The switch got pushed inside the wall and the lights won't turn on.",
  tl="Sira yung switch ng ilaw{loc} | Di mabuksan yung ilaw | Walang nangyayari pag pinindot switch // Sira yung switch sa {place}, di namin mabuksan yung ilaw. | Walang nangyayari pag pinipindot yung switch{loc}, patay pa rin ilaw. | Bumaon sa pader yung switch, ayaw na mag-on ng ilaw.",
  fil="Sira ang switch ng ilaw{loc} | Hindi mabuksan ang ilaw // Sira ang switch sa {place} kaya hindi mabuksan ang ilaw. | Walang nangyayari kapag pinipindot ang switch{loc} at patay pa rin ang ilaw.")
S(EL, X, ROOMS + HALL, w=1.5,
  en="Sparks from outlet{loc} | Outlet sparked when plugging in | Socket sparking{loc} // Sparks came out of the outlet in {place} when someone plugged in a charger. | The socket{loc} sparked and made a popping sound, there's a black mark on it now. | My charger sparked when I plugged it in and the outlet smells burnt.",
  tl="Nag-spark yung outlet{loc} | May lumabas na spark sa saksakan | Nagkikislap yung socket // Nag-spark yung outlet sa {place} nung may nagsaksak ng charger. | Nag-spark at pumutok yung saksakan{loc}, may itim na marka na. | Nag-spark yung charger ko pagsaksak tapos amoy sunog yung outlet.",
  fil="Nagkislap ang saksakan{loc} | May lumabas na kislap sa outlet // May lumabas na kislap sa saksakan sa {place} nang isaksak ang charger. | Nagkislap at pumutok ang saksakan{loc} at may itim na marka na ito.")
S(EL, X, INDOOR,
  en="Burning smell from outlet{loc} | Smoke coming from the outlet | Outlet is melting{loc} // There's a strong burning plastic smell from the outlet in {place} and the cover looks melted. | Smoke came out of the outlet{loc} when a fan was plugged in. | The outlet is hot to the touch and smells like something is burning inside the wall.",
  tl="Amoy sunog yung outlet{loc} | May usok sa saksakan | Natutunaw yung saksakan // Sobrang amoy sunog na plastic yung outlet sa {place}, parang natunaw na yung cover. | May lumabas na usok sa saksakan{loc} nung sinaksak yung electric fan. | Mainit yung saksakan pag hinawakan at amoy may nasusunog sa loob ng pader.",
  fil="Amoy sunog ang saksakan{loc} | May usok sa saksakan // Malakas ang amoy ng nasusunog na plastik mula sa saksakan sa {place} at mukhang natunaw na ang takip. | May lumabas na usok mula sa saksakan{loc} nang isaksak ang bentilador.")
S(EL, X, ALL,
  en="Exposed live wires{loc} | Bare electrical wires | Exposed wiring, very dangerous // There are exposed wires hanging from the ceiling in {place}, low enough to touch. | Bare electrical wires{loc} are sticking out of the wall where the outlet used to be. | The junction box cover is gone and the live wires are exposed.",
  tl="May nakalabas na live wires{loc} | May hubad na wire | Delikadong wire na nakalabas // May mga nakalaylay na wire sa ceiling ng {place}, abot-kamay lang. | May mga hubad na wire{loc} na nakalabas sa pader kung saan dati yung outlet. | Wala na yung takip ng junction box, kita na yung mga live wire.",
  fil="May nakalantad na kable ng kuryente{loc} | Delikadong kable na nakalabas // May mga nakabiting kable mula sa kisame ng {place} na abot-kamay lamang. | May mga hubad na kable{loc} na nakausli sa pader kung saan dating nakalagay ang saksakan.")
S(EL, X, ROOMS + CR + HALL,
  en="Electric shock{loc} | Someone got electrocuted | Got shocked by the electricity{loc} // A student got a strong electric shock from the light switch in {place}. | I got shocked when I touched the outlet{loc}, my hand is still numb. | Someone was electrocuted while plugging in a fan, the outlet has no cover.",
  tl="May nakuryente{loc} | Na-shock sa kuryente | Delikado, may nakuryente{loc} // May student na nakuryente nang malakas sa switch ng ilaw sa {place}. | Na-shock ako nung hinawakan ko yung outlet{loc}, manhid pa rin kamay ko. | May nakuryente habang nagsasaksak ng electric fan, walang takip yung outlet.",
  fil="May nakuryente{loc} | Nakuryente ang isang tao // May estudyanteng nakuryente nang malakas sa switch ng ilaw sa {place}. | Nakuryente ako nang hawakan ko ang saksakan{loc} at manhid pa rin ang aking kamay.")
S(EL, X, INDOOR + CR,
  en="Smoke from light fixture{loc} | Light ballast burning | Ceiling light smoking{loc} // One of the light fixtures in {place} started smoking and there's a burning smell. | The ballast of the light{loc} made a popping sound and now it smells like burnt plastic. | Smoke is coming out of the ceiling light, we turned off the switch.",
  tl="May usok sa ilaw{loc} | Nasusunog yung ballast ng ilaw | Umuusok yung ceiling light // Umusok yung isang ilaw sa {place} at amoy sunog. | Pumutok yung ballast ng ilaw{loc}, amoy sunog na plastic. | May usok na lumalabas sa ilaw sa ceiling, pinatay na namin yung switch.",
  fil="May usok mula sa ilaw{loc} | Nasusunog ang ilaw // Umusok ang isa sa mga ilaw sa {place} at may amoy ng nasusunog. | Pumutok ang ballast ng ilaw{loc} at amoy sunog na plastik.")
S(EL, X, HALL + STAIRS,
  en="Burning smell from electrical panel{loc} | Breaker box is hot and buzzing | Electrical panel smoking // The breaker box{loc} is hot to the touch and smells like burnt plastic. | The electrical panel{loc} is buzzing loudly and smoke is coming out of the gaps. | There's a crackling sound from the breaker panel and the lights nearby keep flickering.",
  tl="Amoy sunog yung electrical panel{loc} | Mainit at umuugong yung breaker box | May usok sa panel // Mainit yung breaker box{loc} at amoy sunog na plastic. | Malakas umugong yung electrical panel{loc} at may usok na lumalabas sa gilid. | May crackling sound sa breaker panel tapos kumukurap yung mga ilaw sa malapit.",
  fil="Amoy sunog ang electrical panel{loc} | Mainit ang breaker box // Mainit ang breaker box{loc} kapag hinawakan at amoy sunog na plastik. | Malakas ang ugong ng electrical panel{loc} at may usok na lumalabas sa gilid.")
S(EL, X, INDOOR, w=0.8,
  en="Whole floor has no power{loc} | Power outage during class | Blackout on our floor // The whole floor lost power, {place} is completely dark and the aircon is off. | There's no electricity{loc} since 8am and the generator didn't kick in. | Total blackout on our floor, classes had to stop and nobody can use the rooms.",
  tl="Walang kuryente buong floor{loc} | Brownout habang may klase | Blackout sa floor namin // Nawalan ng kuryente buong floor, sobrang dilim sa {place} at patay yung aircon. | Walang kuryente{loc} since 8am, di gumana yung generator. | Blackout sa buong floor, tumigil yung klase, walang magamit na room.",
  fil="Walang kuryente sa buong palapag{loc} | Nawalan ng kuryente habang may klase // Nawalan ng kuryente ang buong palapag kaya napakadilim sa {place} at patay ang aircon. | Walang kuryente{loc} mula pa alas-otso at hindi gumana ang generator.")
S(EL, X, INDOOR,
  en="Electrical fire{loc} | Flames from the outlet | Wires caught fire{loc} // Small flames came out of the outlet in {place} and the wall around it turned black, we used the extinguisher. | The wires above the ceiling{loc} caught fire, there's smoke and the lights went out. | The extension cord caught fire and the plastic around it melted before we put it out.",
  tl="May sunog sa kuryente{loc} | May apoy sa saksakan | Nagliyab yung wire{loc} // May lumabas na apoy sa saksakan sa {place}, nangitim yung pader, ginamitan na namin ng extinguisher. | Nagliyab yung mga wire sa taas ng kisame{loc}, mausok at namatay yung ilaw. | Nagliyab yung extension cord at natunaw yung plastic bago namin naapula.",
  fil="May sunog dahil sa kuryente{loc} | May apoy mula sa saksakan // May lumabas na apoy mula sa saksakan sa {place} at nangitim ang pader kaya ginamit namin ang pamatay-sunog. | Nagliyab ang mga kable sa itaas ng kisame{loc} at mausok na ang lugar.")
S(EL, X, STAIRS + HALL,
  en="Railing is electrified{loc} | Electric current on the metal handrail | Shock from touching the rail // People are getting electric shocks when they touch the metal railing{loc}. | I got zapped holding the handrail, there's a wire touching the metal under it. | The metal rail is giving shocks, a student screamed when she touched it.",
  tl="May kuryente yung railing{loc} | Dumadaloy yung kuryente sa bakal na hawakan | Nagsho-shock yung handrail // Nakukuryente yung mga tao pag hinahawakan yung bakal na railing{loc}. | Na-shock ako sa handrail, may wire na nakadikit sa bakal sa ilalim. | May kuryente yung bakal na hawakan, napasigaw yung student nung nahawakan niya.",
  fil="May kuryente ang railing{loc} | Nakukuryente sa bakal na hawakan // Nakukuryente ang mga tao kapag hinahawakan ang bakal na railing{loc}. | Nakuryente ako nang hawakan ko ang railing dahil may kableng nakadikit sa bakal sa ilalim.")

# Air Conditioning or Ventilation: aircon units, fans, exhaust fans, stuffy rooms.
S(AC, M, ROOMS, w=1.5,
  en="Aircon not very cold{loc} | AC is weak | Aircon cooling less than before // The aircon in {place} still works but it's not as cold as before. | The AC{loc} is a bit weak, it takes a long time to cool the room. | Aircon feels weaker this week, probably needs cleaning.",
  tl="Di masyadong malamig yung aircon{loc} | Mahina yung AC | Humina yung lamig ng aircon // Gumagana pa yung aircon sa {place} pero hindi na kasing lamig dati. | Medyo mahina yung AC{loc}, matagal bago lumamig. | Parang humina yung aircon this week, baka kailangan lang linisin.",
  fil="Hindi gaanong malamig ang aircon{loc} | Mahina ang aircon // Gumagana pa ang aircon sa {place} ngunit hindi na kasinlamig ng dati. | Medyo mahina ang aircon{loc} kaya matagal bago lumamig ang silid.")
S(AC, M, ROOMS,
  en="Noisy aircon{loc} | Aircon making a rattling sound | AC hums loudly // The aircon in {place} makes a rattling sound but it still cools fine. | There's a squeaking noise from the AC{loc} every few minutes. | The aircon is noisy, a bit distracting during quiet time.",
  tl="Maingay yung aircon{loc} | May kumakalampag sa aircon | Umuugong yung AC // May kumakalampag sa aircon sa {place} pero malamig pa naman. | May squeaking sound yung AC{loc} every few minutes. | Medyo maingay yung aircon, nakaka-distract pag tahimik.",
  fil="Maingay ang aircon{loc} | May kumakalampag sa aircon // May kumakalampag sa aircon sa {place} ngunit malamig pa rin ito. | May lumalangitngit na tunog mula sa aircon{loc} kada ilang minuto.")
S(AC, M, ROOMS,
  en="Can't adjust the aircon{loc} | Aircon controls not working | Aircon temperature stuck // The remote for the aircon in {place} is missing so nobody can change the temperature. | The AC remote{loc} has no batteries, we can't adjust anything. | The thermostat panel is locked and the aircon is stuck on one setting.",
  tl="Di ma-adjust yung aircon{loc} | Sira yung controls ng aircon | Stuck yung temp ng AC // Nawawala yung remote ng aircon sa {place}, walang makapag-adjust ng temp. | Walang battery yung remote ng AC{loc}, di namin ma-adjust. | Naka-lock yung thermostat, stuck sa isang setting yung aircon.",
  fil="Hindi maayos ang temperatura ng aircon{loc} | Sira ang kontrol ng aircon // Nawawala ang remote ng aircon sa {place} kaya walang makapagpalit ng temperatura. | Walang baterya ang remote ng aircon{loc} kaya hindi ito maayos.")
S(AC, M, ROOMS,
  en="Aircon needs cleaning{loc} | Dirty aircon filter and vents | Aircon not clean // The aircon in {place} has a musty smell for the first few minutes after turning on. | The filter of the AC{loc} looks very dusty, it probably needs cleaning. | Dust comes out of the aircon vents when it starts.",
  tl="Kailangan na linisin yung aircon{loc} | Madumi yung filter at vents ng aircon | Madumi yung AC // May amoy kulob yung aircon sa {place} pag bagong bukas. | Sobrang alikabok na nung filter ng AC{loc}, kailangan na linisin. | May lumalabas na alikabok sa aircon pag inon.",
  fil="Kailangan nang linisin ang aircon{loc} | Marumi ang filter ng aircon // May amoy kulob ang aircon sa {place} sa unang ilang minuto pagkabukas. | Napakaalikabok na ng filter ng aircon{loc} at kailangan nang linisin.")
S(AC, M, ROOMS + HALL,
  en="Electric fan needs fixing{loc} | Problem with the wall fan | Fan not working right // The wall fan in {place} doesn't oscillate anymore, it only blows in one direction. | The electric fan{loc} wobbles and makes a clicking sound but still works. | One of the fans is noisy, it's okay for now.",
  tl="Pakiayos yung electric fan{loc} | May problema yung wall fan | Di maayos yung fan // Di na umiikot yung wall fan sa {place}, isang direksyon lang yung hangin. | Umuuga at may tunog yung electric fan{loc} pero gumagana pa. | Maingay yung isang electric fan, okay lang naman for now.",
  fil="Kailangang ayusin ang bentilador{loc} | May problema ang wall fan // Hindi na umiikot ang wall fan sa {place} kaya iisang direksyon lamang ang hangin. | Umuuga at may tunog ang electric fan{loc} ngunit gumagana pa rin.")
S(AC, M, CR,
  en="Noisy exhaust fan{loc} | Exhaust fan rattling | CR exhaust fan is loud // The exhaust fan{loc} is rattling loudly but still working. | The exhaust fan makes a grinding noise whenever it's on. | Exhaust fan in the restroom is very loud, maybe the blade is loose.",
  tl="Maingay yung exhaust fan{loc} | Kumakalampag yung exhaust | Ang ingay ng exhaust sa CR // Kumakalampag yung exhaust fan{loc} pero gumagana pa. | May grinding sound yung exhaust fan pag naka-on. | Sobrang ingay ng exhaust sa CR, baka maluwag yung elisi.",
  fil="Maingay ang exhaust fan{loc} | Kumakalampag ang exhaust fan // Malakas ang kalampag ng exhaust fan{loc} ngunit gumagana pa rin. | Maingay ang exhaust fan sa CR, marahil maluwag ang elisi nito.")
S(AC, M, ROOMS,
  en="Aircon too cold{loc} | Room is freezing | Aircon stuck on lowest temperature // The aircon in {place} is too cold and there's no way to adjust it. | It's freezing{loc}, everyone brings jackets now. | The AC is set to 16 degrees and the panel doesn't respond.",
  tl="Sobrang lamig ng aircon{loc} | Nagyeyelo kami sa room | Stuck sa pinakamababang temp yung aircon // Sobrang lamig ng aircon sa {place}, di ma-adjust. | Ang lamig{loc}, lahat may dalang jacket na. | Naka-16 degrees yung AC at ayaw gumana nung panel.",
  fil="Masyadong malamig ang aircon{loc} | Napakalamig sa silid // Masyadong malamig ang aircon sa {place} at hindi ito maayos. | Napakalamig{loc} kaya lahat ay may dalang dyaket na.")
S(AC, M, ROOMS,
  en="Aircon dripping a little{loc} | Few drops from the AC | Small aircon leak // The aircon in {place} drips a few drops near the wall, we put a small container under it. | A little water drips from the AC{loc} sometimes, not on anyone's desk. | Minor dripping from the aircon, just a few drops every hour.",
  tl="Konting tulo sa aircon{loc} | May konting patak galing AC | Maliit na leak ng aircon // May konting tulo yung aircon sa {place} malapit sa pader, nilagyan na namin ng lalagyan. | Paminsan-minsan may patak galing sa AC{loc}, wala namang tinatamaan. | Konting tulo lang sa aircon, ilang patak every hour.",
  fil="Kaunting tulo mula sa aircon{loc} | May patak mula sa aircon // May kaunting tulo ang aircon sa {place} malapit sa pader kaya nilagyan namin ng lalagyan. | Paminsan-minsan ay may patak mula sa aircon{loc} ngunit walang natatamaan.")
S(AC, C, ROOMS, w=2,
  en="Aircon not cooling{loc} | AC only blowing warm air | Aircon not cold at all{loc} // The aircon in {place} turns on but only blows warm air, it's really hot inside. | The AC{loc} hasn't been cold for three days, only the fan is running. | Aircon is not cooling at all and we're all sweating in the afternoon.",
  tl="Hindi lumalamig yung aircon{loc} | Mainit na hangin lang sa AC | Walang lamig yung aircon{loc} // Bumubukas yung aircon sa {place} pero mainit na hangin lang lumalabas, sobrang init sa loob. | Tatlong araw nang hindi malamig yung AC{loc}, fan lang umaandar. | Hindi talaga lumalamig yung aircon, pawis na pawis kami pag hapon.",
  fil="Hindi lumalamig ang aircon{loc} | Mainit na hangin lamang ang lumalabas sa aircon // Bumubukas ang aircon sa {place} ngunit mainit na hangin lamang ang lumalabas kaya napakainit sa loob. | Tatlong araw nang hindi lumalamig ang aircon{loc} at bentilador lamang ang gumagana.")
S(AC, C, ROOMS, w=1.5,
  en="Aircon won't turn on{loc} | Dead aircon | AC not working{loc} // The aircon in {place} won't turn on at all, the display is blank. | We tried the remote and the switch but the AC{loc} is completely dead. | Aircon doesn't start anymore, the room gets very hot after lunch.",
  tl="Ayaw bumukas ng aircon{loc} | Patay yung aircon | Sira yung AC{loc} // Ayaw talaga bumukas ng aircon sa {place}, walang display. | Sinubukan na namin remote at switch pero patay talaga yung AC{loc}. | Ayaw na mag-start ng aircon, sobrang init pagdating ng hapon.",
  fil="Hindi bumubukas ang aircon{loc} | Sira ang aircon // Hindi na bumubukas ang aircon sa {place} at walang ilaw ang display. | Sinubukan na namin ang remote at switch ngunit patay talaga ang aircon{loc}.")
S(AC, C, ROOMS, w=1.5,
  en="Aircon leaking water{loc} | Water dripping from AC onto desks | Leaking aircon{loc} // The aircon in {place} is leaking a lot of water onto the desks below it. | Water keeps dripping from the AC{loc} and the floor under it is always wet. | The aircon drain seems clogged, water is running down the wall.",
  tl="Tumutulo yung aircon{loc} | Tumutulo yung tubig ng AC sa desk | Leak yung aircon{loc} // Ang daming tubig na tumutulo sa aircon sa {place}, basa yung mga desk sa ilalim. | Tuloy-tuloy yung tulo ng AC{loc}, laging basa yung sahig. | Parang barado yung drain ng aircon, umaagos na yung tubig sa pader.",
  fil="Tumutulo ang aircon{loc} | Tumutulo ang tubig mula sa aircon // Napakaraming tubig ang tumutulo mula sa aircon sa {place} papunta sa mga mesa sa ilalim. | Tuloy-tuloy ang tulo ng aircon{loc} kaya laging basa ang sahig.")
S(AC, C, ROOMS,
  en="Room is very hot and stuffy{loc} | No ventilation | Windows can't be opened and it's hot // {place} is extremely hot and stuffy, there's no airflow at all. | The windows{loc} are sealed and the fans don't help, it's hard to breathe in the afternoon. | No ventilation in the room, people are sweating and getting tired fast.",
  tl="Sobrang init at kulob{loc} | Walang hangin sa loob | Di mabuksan yung bintana, ang init // Sobrang init at kulob sa {place}, walang hangin talaga. | Sarado yung mga bintana{loc} tapos walang silbi yung fan, hirap huminga pag hapon. | Walang ventilation, pawis na pawis lahat at madaling mapagod.",
  fil="Napakainit at kulob{loc} | Walang bentilasyon // Napakainit at kulob sa {place} at walang dumadaloy na hangin. | Nakasarado ang mga bintana{loc} at walang silbi ang bentilador kaya mahirap huminga sa hapon.")
S(AC, C, ROOMS + HALL,
  en="Ceiling fans not working{loc} | Electric fans broken | No working fans // None of the ceiling fans in {place} work, it's very hot without them. | Both electric fans{loc} stopped working this week. | The fans are all broken and there's no aircon, people are complaining about the heat.",
  tl="Ayaw gumana ng ceiling fans{loc} | Sira yung mga electric fan | Walang gumaganang fan // Walang gumaganang ceiling fan sa {place}, sobrang init. | Parehong sira yung electric fan{loc} this week. | Sira lahat ng fan at walang aircon, reklamo na lahat sa init.",
  fil="Hindi gumagana ang mga bentilador{loc} | Sira ang mga electric fan // Walang gumaganang bentilador sa kisame ng {place} kaya napakainit. | Parehong sira na ang dalawang electric fan{loc} ngayong linggo.")
S(AC, C, CR,
  en="Exhaust fan not working{loc} | No ventilation in the CR | CR is humid and smelly // The exhaust fan{loc} is dead, the restroom gets humid and smells bad. | There's no ventilation in the CR since the exhaust fan stopped. | The exhaust fan won't turn on and the smell stays inside the whole day.",
  tl="Patay yung exhaust fan{loc} | Walang ventilation sa CR | Kulob at mabaho yung CR // Patay yung exhaust fan{loc}, kulob at mabaho na yung CR. | Walang hangin sa CR mula nung nasira yung exhaust. | Ayaw bumukas ng exhaust fan kaya buong araw nandun yung amoy.",
  fil="Sira ang exhaust fan{loc} | Walang bentilasyon sa CR // Hindi gumagana ang exhaust fan{loc} kaya kulob at mabaho na ang palikuran. | Walang bentilasyon sa CR mula nang masira ang exhaust fan.")
S(AC, C, ROOMS,
  en="Aircon keeps turning off{loc} | AC shuts off by itself | Aircon restarts every few minutes // The aircon in {place} turns off by itself every ten minutes and we have to restart it. | The AC{loc} keeps shutting down and blinking an error light. | Aircon stops cooling and turns off randomly during class.",
  tl="Namamatay yung aircon{loc} | Kusang nag-o-off yung AC | Every few minutes nagre-restart aircon // Kusang namamatay yung aircon sa {place} every ten minutes, ino-on ulit namin. | Paulit-ulit nag-shutdown yung AC{loc} tapos may kumikislap na error light. | Biglang humihinto yung aircon habang may klase.",
  fil="Kusang namamatay ang aircon{loc} | Paulit-ulit na nag-o-off ang aircon // Kusang namamatay ang aircon sa {place} kada sampung minuto kaya binubuksan namin ulit. | Paulit-ulit na namamatay ang aircon{loc} at may kumikislap na ilaw ng error.")
S(AC, C, ROOMS,
  en="Bad smell from the aircon{loc} | AC smells like mold | Aircon making people sneeze // The aircon in {place} blows a strong moldy smell and several people keep sneezing. | The AC{loc} smells like something rotten whenever it's on. | Black spots are on the aircon vents and the air smells damp.",
  tl="Mabaho yung aircon{loc} | Amoy amag yung AC | Nakakabahing yung aircon // Amoy amag yung hangin ng aircon sa {place}, bahing nang bahing yung iba. | Amoy bulok yung AC{loc} pag naka-on. | May itim na spots sa vents ng aircon at amoy basa yung hangin.",
  fil="Mabaho ang aircon{loc} | Amoy amag ang aircon // Amoy amag ang hanging lumalabas sa aircon sa {place} at maraming bumabahing. | May itim na mantsa sa mga butas ng aircon{loc} at amoy basa ang hangin.")
S(AC, C, HALL,
  en="Hallway is very hot{loc} | No airflow in the corridor | Stuffy hallway // The hallway{loc} is extremely hot and stuffy, the windows at the end don't open. | There's no airflow in the corridor and people waiting for class are sweating. | The wall fans in the hallway are broken so it's very hot near the rooms.",
  tl="Sobrang init sa hallway{loc} | Walang hangin sa corridor | Kulob yung hallway // Sobrang init at kulob sa hallway{loc}, ayaw bumukas nung bintana sa dulo. | Walang hangin sa corridor, pawis na pawis yung mga naghihintay ng klase. | Sira yung mga wall fan sa hallway kaya sobrang init malapit sa mga room.",
  fil="Napakainit sa pasilyo{loc} | Walang hangin sa pasilyo // Napakainit at kulob sa pasilyo{loc} at hindi bumubukas ang bintana sa dulo. | Walang dumadaloy na hangin sa pasilyo kaya pawisan ang mga naghihintay ng klase.")
S(AC, C, ROOMS,
  en="Aircon making loud banging noise{loc} | AC is extremely loud | Can't hear the lecture because of the aircon // The aircon in {place} makes a loud banging noise every few seconds, we can't hear the prof. | The AC{loc} is so loud we have to turn it off and suffer the heat. | Something inside the aircon is hitting the fan, it's very loud.",
  tl="Kumakalabog yung aircon{loc} | Sobrang ingay ng AC | Di marinig yung lecture dahil sa aircon // Kumakalabog nang malakas yung aircon sa {place}, di namin marinig si sir. | Sobrang ingay ng AC{loc}, pinapatay na lang namin kahit mainit. | May tumatama sa loob ng aircon, ang lakas ng ingay.",
  fil="Kumakalabog ang aircon{loc} | Napakaingay ng aircon // Malakas na kumakalabog ang aircon sa {place} kaya hindi marinig ang guro. | Napakaingay ng aircon{loc} kaya pinapatay na lamang namin kahit mainit.")
S(AC, C, ROOMS,
  en="Aircon has ice on it{loc} | Frozen aircon coils | AC covered in frost // The aircon in {place} has ice building up on the front and it stopped cooling. | There's frost on the AC{loc} and water drips when it melts. | The aircon froze over and now it only blows weak air.",
  tl="May yelo yung aircon{loc} | Nagyeyelo yung coils ng AC | Puro frost yung aircon // May namumuong yelo sa harap ng aircon sa {place}, di na lumalamig. | May frost yung AC{loc} tapos tumutulo pag natutunaw. | Nagyelo yung aircon, mahina na lang hangin na lumalabas.",
  fil="May yelo ang aircon{loc} | Nagyeyelo ang aircon // May namumuong yelo sa harap ng aircon sa {place} at hindi na ito lumalamig. | May yelo ang aircon{loc} at tumutulo kapag natutunaw.")
S(AC, C, CLASS,
  en="Room too hot for afternoon classes{loc} | Aircon too weak for a full class | Students sweating in class // With 40 students inside, {place} gets really hot because the aircon is too weak. | The AC{loc} can't keep up in the afternoon, it feels like 35 degrees inside. | Our classroom is too hot to concentrate, the aircon is running but nothing changes.",
  tl="Sobrang init pag hapon{loc} | Kulang yung aircon para sa class | Pawis na pawis kami sa klase // 40 kami sa {place} kaya sobrang init, kulang yung aircon. | Di kaya ng AC{loc} pag hapon, parang 35 degrees sa loob. | Ang init para mag-focus, naka-on yung aircon pero walang nagbabago.",
  fil="Napakainit sa hapon{loc} | Kulang ang lamig ng aircon // Apatnapu kami sa {place} kaya napakainit dahil kulang ang lamig ng aircon. | Hindi kaya ng aircon{loc} ang init tuwing hapon kaya mahirap mag-isip.")
S(AC, X, ROOMS,
  en="Smoke from the aircon{loc} | Aircon smells like burning | AC unit sparking // Smoke came out of the aircon in {place} and there's a strong burning smell. | The AC{loc} made a loud pop and started smoking, we evacuated the room. | Burning smell from the aircon unit, the wall around it is hot.",
  tl="Umuusok yung aircon{loc} | Amoy sunog yung aircon | Nag-spark yung AC // May usok na lumabas sa aircon sa {place}, amoy sunog talaga. | Pumutok yung AC{loc} tapos umusok, lumabas kami ng room. | Amoy sunog yung aircon unit, mainit yung pader sa paligid.",
  fil="Umuusok ang aircon{loc} | Amoy sunog ang aircon // May usok na lumabas sa aircon sa {place} at malakas ang amoy ng nasusunog. | Pumutok ang aircon{loc} at umusok kaya lumabas kami ng silid.")
S(AC, X, CLASS,
  en="Students fainting from the heat{loc} | Student fainted, no ventilation | Unbearable heat, students dizzy // One student fainted and two got dizzy in {place} because it's extremely hot and the aircon is dead. | The heat{loc} is unbearable, a classmate collapsed and was brought to the clinic. | No aircon and no fans for days, students are feeling sick in class.",
  tl="May nahimatay sa init{loc} | Nahilo yung students, walang hangin | Sobrang init, may nahihilo // May nahimatay at dalawang nahilo sa {place} kasi sobrang init at patay yung aircon. | Hindi na kaya yung init{loc}, may classmate kami na bumagsak at dinala sa clinic. | Ilang araw nang walang aircon at fan, may mga nagkakasakit na sa klase.",
  fil="May nahimatay dahil sa init{loc} | Nahihilo ang mga estudyante // May nahimatay at dalawang nahilo sa {place} dahil napakainit at sira ang aircon. | Hindi na matiis ang init{loc} at may kaklase kaming bumagsak at dinala sa klinika.")
S(AC, X, ROOMS,
  en="Aircon about to fall{loc} | AC unit coming loose | Aircon unit tilting // The aircon unit in {place} is tilting forward and the brackets are bent, it could fall. | The AC{loc} is coming off the wall, there's a gap and it moves when it runs. | The window-type aircon is sagging out of the frame.",
  tl="Babagsak na yung aircon{loc} | Natatanggal yung AC | Nakatagilid yung aircon // Nakatagilid na pa-forward yung aircon sa {place}, baluktot na yung bracket, baka mahulog. | Natatanggal na sa pader yung AC{loc}, gumagalaw pag umaandar. | Lumulubog na palabas sa frame yung window-type aircon.",
  fil="Babagsak ang aircon{loc} | Natatanggal sa pader ang aircon // Nakatagilid na paharap ang aircon sa {place} at baluktot na ang mga bracket kaya maaaring mahulog. | Natatanggal na sa pader ang aircon{loc} at gumagalaw ito kapag umaandar.")
S(AC, X, ROOMS, w=0.7,
  en="Aircon water dripping onto outlet{loc} | AC leak near the extension cord | Water from aircon on electrical socket // Water from the aircon in {place} is dripping straight onto the outlet below it. | The AC leak{loc} reached the extension cord on the floor, we unplugged everything. | Aircon water is running down the wall into the socket.",
  tl="Tumutulo yung aircon sa outlet{loc} | Natutuluan yung extension ng AC | Tubig ng aircon sa saksakan // Tumutulo yung tubig ng aircon sa {place} diretso sa outlet sa ilalim. | Umabot na yung tulo ng AC{loc} sa extension sa sahig, binunot namin lahat. | Umaagos yung tubig ng aircon sa pader papunta sa saksakan.",
  fil="Tumutulo ang aircon sa saksakan{loc} | Tubig ng aircon sa outlet // Tumutulo ang tubig mula sa aircon sa {place} diretso sa saksakan sa ilalim nito. | Umabot na ang tulo ng aircon{loc} sa extension cord sa sahig kaya binunot namin ang lahat.")
S(AC, X, ROOMS,
  en="Gas smell from the aircon{loc} | Aircon leaking refrigerant | People sick from the aircon smell // There's a sharp chemical smell coming from the aircon in {place} and some of us got lightheaded and had headaches. | The AC{loc} is leaking some kind of gas, it smells sweet and strong, we left the room. | After the aircon was serviced it started blowing a chemical smell and one person vomited.",
  tl="Amoy gas yung aircon{loc} | May tumatagas na freon sa aircon | Nahihilo kami sa amoy ng aircon // Sobrang tapang ng amoy kemikal galing sa aircon sa {place}, may nahilo at sumakit ulo. | Parang may tumatagas na gas sa AC{loc}, matapang yung amoy, lumabas na kami ng room. | Pagkatapos i-service yung aircon, amoy kemikal na yung hangin, may nagsuka na.",
  fil="Amoy gas ang aircon{loc} | Tumatagas ang freon ng aircon // Napakatapang ng amoy ng kemikal mula sa aircon sa {place} at may mga nahilo at sumakit ang ulo. | Parang may tumatagas na gas sa aircon{loc} kaya lumabas na kami ng silid.")
S(AC, X, ROOMS + HALL,
  en="Dangerous ceiling fan{loc} | Ceiling fan could hurt someone | Ceiling fan not safe to use // The ceiling fan in {place} is shaking so hard it looks like it will drop on the desks below. | A blade of the ceiling fan{loc} flew off while it was running and hit the wall. | The ceiling fan mount is loose and the whole fan swings when it's on, we turned it off and moved away.",
  tl="Delikadong ceiling fan{loc} | Baka may matamaan yung ceiling fan | Hindi safe yung ceiling fan // Sobrang uga ng ceiling fan sa {place}, parang babagsak sa mga desk sa ilalim. | Lumipad yung isang elisi ng ceiling fan{loc} habang umaandar, tumama sa pader. | Maluwag yung kinakabitan ng ceiling fan, umuugoy buong fan pag naka-on, pinatay namin at lumayo kami.",
  fil="Mapanganib na bentilador sa kisame{loc} | Hindi ligtas ang ceiling fan // Napakalakas ng uga ng bentilador sa kisame ng {place} at mukhang babagsak ito sa mga mesa. | Natanggal at tumilapon ang isang elisi ng bentilador sa kisame{loc} habang umaandar ito.")

# Plumbing Issue: water supply, faucets, toilets, drains, pipes. Faculty rooms have a pantry sink.
S(PL, M, CR + ["Faculty Rooms"], w=1.5,
  en="Dripping faucet{loc} | Faucet won't stop dripping | Leaky tap{loc} // The faucet in {place} keeps dripping even when it's closed tight. | One of the taps{loc} drips nonstop, wasting water. | A faucet is leaking a little, there's always a small drip.",
  tl="Tumutulo yung gripo{loc} | Ayaw tumigil ng tulo ng faucet | Leak yung gripo{loc} // Tumutulo pa rin yung gripo sa {place} kahit sarado na nang mahigpit. | Walang tigil yung tulo ng isang gripo{loc}, sayang tubig. | May konting leak yung isang faucet, laging may patak.",
  fil="Tumutulo ang gripo{loc} | Hindi tumitigil ang tulo ng gripo // Patuloy na tumutulo ang gripo sa {place} kahit mahigpit na itong nakasara. | Walang tigil ang tulo ng isang gripo{loc} kaya nasasayang ang tubig.")
S(PL, M, CR,
  en="Weak water pressure{loc} | Faucet barely has water | Low water flow from the sink // The water from the sink{loc} is very weak, it takes forever to wash your hands. | The faucets in {place} only give a thin stream of water. | Water pressure is low but it still works.",
  tl="Mahina yung tubig{loc} | Halos walang tubig sa gripo | Patak-patak lang yung tubig sa sink // Sobrang hina ng tubig sa lababo{loc}, ang tagal maghugas ng kamay. | Manipis lang na tubig yung lumalabas sa gripo sa {place}. | Mahina yung water pressure pero gumagana pa naman.",
  fil="Mahina ang tubig{loc} | Halos walang lumalabas na tubig sa gripo // Napakahina ng tubig sa lababo{loc} kaya matagal maghugas ng kamay. | Manipis na agos lamang ng tubig ang lumalabas sa gripo sa {place}.")
S(PL, M, CR,
  en="Loose faucet handle{loc} | Faucet handle problem | Broken tap handle // The faucet handle in {place} is loose and spins around but the water still works. | One tap{loc} wobbles when you turn it on. | The handle of the faucet came off, you have to turn it with your fingers.",
  tl="Maluwag yung hawakan ng gripo{loc} | Problema sa handle ng faucet | Sira yung handle ng gripo // Maluwag yung handle ng gripo sa {place}, umiikot lang pero may tubig pa rin. | Umuuga yung isang gripo{loc} pag binubuksan. | Natanggal yung hawakan ng faucet, kailangan pang pihitin gamit daliri.",
  fil="Sira ang hawakan ng gripo{loc} | Problema sa hawakan ng gripo // Maluwag ang hawakan ng gripo sa {place} at umiikot lamang ngunit may tubig pa rin. | Natanggal ang hawakan ng gripo kaya kailangang pihitin gamit ang daliri.")
S(PL, M, CR,
  en="Toilet keeps running{loc} | Flush won't stop | Water always running in the toilet // The toilet in {place} keeps running after you flush, you can hear the water all day. | One toilet{loc} doesn't stop filling, it wastes a lot of water. | The flush tank in the second cubicle never stops running.",
  tl="Tuloy-tuloy yung tubig sa toilet{loc} | Ayaw tumigil ng flush | Laging umaagos yung tubig sa inidoro // Tuloy-tuloy pa rin yung tubig sa inidoro sa {place} kahit tapos na mag-flush. | Ayaw tumigil mag-fill nung isang toilet{loc}, sayang tubig. | Yung flush tank sa pangalawang cubicle walang tigil umaagos.",
  fil="Tuloy-tuloy ang tubig sa inidoro{loc} | Hindi tumitigil ang flush // Patuloy na umaagos ang tubig sa inidoro sa {place} kahit tapos nang mag-flush. | Hindi tumitigil sa pagpuno ang isang inidoro{loc} kaya nasasayang ang tubig.")
S(PL, M, CR,
  en="Slow draining sink{loc} | Sink drains slowly | Water stays in the sink // The sink in {place} drains very slowly, water stays for a few minutes. | One of the sinks{loc} is partly clogged, it still drains but slowly. | The lavatory takes forever to drain after washing.",
  tl="Mabagal bumaba tubig sa sink{loc} | Medyo barado yung lababo | Naiipon yung tubig sa sink // Mabagal bumaba yung tubig sa lababo sa {place}, ilang minuto bago maubos. | Medyo barado yung isang sink{loc}, bumababa pa naman pero mabagal. | Ang tagal bumaba ng tubig sa lababo pagkatapos maghugas.",
  fil="Mabagal bumaba ang tubig sa lababo{loc} | Bahagyang barado ang lababo // Napakabagal bumaba ng tubig sa lababo sa {place} at ilang minuto bago maubos. | Bahagyang barado ang isa sa mga lababo{loc} kaya mabagal ang pagbaba ng tubig.")
S(PL, M, HALL,
  en="Drinking fountain problem{loc} | Water fountain barely works | Drinking fountain needs checking // The drinking fountain{loc} only gives a weak trickle of water. | Water from the fountain in {place} comes out warm. | The drinking fountain button is hard to press and the flow is weak.",
  tl="Problema sa drinking fountain{loc} | Halos di gumagana yung fountain | Pa-check yung drinking fountain // Patak-patak lang yung tubig sa drinking fountain{loc}. | Mainit yung lumalabas na tubig sa fountain sa {place}. | Matigas pindutin yung drinking fountain tapos mahina pa yung tubig.",
  fil="Problema sa inuman{loc} | Pakitingnan ang drinking fountain // Patak-patak lamang ang tubig na lumalabas sa inuman{loc}. | Mainit ang tubig na lumalabas sa drinking fountain sa {place}.")
S(PL, M, CR,
  en="Bidet spray leaking{loc} | Health faucet drips | Bidet hose loose // The bidet spray in one cubicle{loc} leaks a little at the hose. | The health faucet in {place} drips onto the floor slowly. | The bidet hose connection is loose, it still works.",
  tl="Tumutulo yung bidet{loc} | May leak yung health faucet | Maluwag yung hose ng bidet // May konting leak yung bidet sa isang cubicle{loc} sa may hose. | Tumutulo nang dahan-dahan yung health faucet sa {place}. | Maluwag yung kabit ng hose ng bidet, gumagana pa naman.",
  fil="Tumutulo ang bidet{loc} | May tagas ang health faucet // May kaunting tagas ang bidet sa isang cubicle{loc} sa may hose. | Dahan-dahang tumutulo ang health faucet sa {place} papunta sa sahig.")
S(PL, C, CR, w=2,
  en="Clogged toilet{loc} | Toilet won't flush | Toilet bowl blocked{loc} // The toilet in {place} is clogged and the water rises up to the rim when you flush. | One toilet{loc} is blocked, nobody can use that cubicle. | The toilet won't flush properly, it's been clogged since yesterday.",
  tl="Barado yung toilet{loc} | Ayaw mag-flush ng inidoro | Barado ang bowl{loc} // Barado yung inidoro sa {place}, umaakyat yung tubig hanggang gilid pag nag-flush. | Barado yung isang toilet{loc}, walang makagamit nung cubicle. | Ayaw mag-flush nang maayos, barado since kahapon.",
  fil="Barado ang inidoro{loc} | Hindi nagpa-flush ang inidoro // Barado ang inidoro sa {place} at umaakyat ang tubig hanggang gilid kapag nag-flush. | Barado ang isang inidoro{loc} kaya walang makagamit ng cubicle na iyon.")
S(PL, C, CR,
  en="Clogged sink{loc} | Sink not draining | Lavatory blocked with water // The sink in {place} is completely clogged and full of dirty water. | Water doesn't go down the sink{loc} at all anymore. | The sink is blocked, people can't wash their hands there.",
  tl="Barado yung lababo{loc} | Ayaw bumaba ng tubig sa sink | Puno ng tubig yung lababo // Barado talaga yung lababo sa {place}, puno ng maruming tubig. | Hindi na bumababa yung tubig sa sink{loc}. | Barado yung lababo, di makapaghugas ng kamay doon.",
  fil="Barado ang lababo{loc} | Hindi bumababa ang tubig sa lababo // Tuluyang barado ang lababo sa {place} at puno ito ng maruming tubig. | Hindi na bumababa ang tubig sa lababo{loc}.")
S(PL, C, CR, w=1.5,
  en="No water in the CR{loc} | Faucets and toilets have no water | Water supply cut in the restroom // There's no water at all in {place}, the faucets and flush are dry. | The restroom{loc} has had no water since this morning. | No running water, people can't flush or wash their hands.",
  tl="Walang tubig sa CR{loc} | Walang tubig sa gripo at inidoro | Putol yung tubig sa restroom // Walang tubig talaga sa {place}, tuyo yung gripo at flush. | Walang tubig sa restroom{loc} since kaninang umaga. | Walang tubig, di makapag-flush o makapaghugas ng kamay.",
  fil="Walang tubig sa palikuran{loc} | Walang tubig sa gripo at inidoro // Walang tubig sa {place} at tuyo ang mga gripo at flush. | Wala nang tubig sa palikuran{loc} mula pa kaninang umaga.")
S(PL, C, CR,
  en="Broken toilet flush{loc} | Flush handle broken | Toilet can't be flushed // The flush handle in {place} is broken so the toilet can't be flushed. | The flush button{loc} got stuck inside and nothing happens. | People use a pail to flush because the flush is broken.",
  tl="Sira yung flush{loc} | Sira hawakan ng flush | Di ma-flush yung inidoro // Sira yung hawakan ng flush sa {place}, di ma-flush yung inidoro. | Bumaon yung flush button{loc}, walang nangyayari. | Tabo at timba na lang ginagamit pang-flush kasi sira yung flush.",
  fil="Sira ang flush{loc} | Hindi ma-flush ang inidoro // Sira ang hawakan ng flush sa {place} kaya hindi ma-flush ang inidoro. | Timba na lamang ang ginagamit pang-flush dahil sira ang flush.")
S(PL, C, CR,
  en="Pipe leaking under the sink{loc} | Puddle under the sink | Leaking sink pipe // The pipe under the sink in {place} is leaking and there's a puddle on the floor. | Water drips from the pipe under the sink{loc} every time someone uses it. | The sink pipe is leaking, the floor is always wet near the sinks.",
  tl="Tumutulo yung tubo sa ilalim ng sink{loc} | May baha sa ilalim ng lababo | Leak yung tubo ng lababo // May tulo yung tubo sa ilalim ng lababo sa {place}, may naipong tubig sa sahig. | Tumutulo yung tubo sa ilalim ng sink{loc} tuwing may gagamit. | Leak yung tubo ng sink, laging basa yung sahig sa may lababo.",
  fil="Tumutulo ang tubo sa ilalim ng lababo{loc} | May tubig sa ilalim ng lababo // May tagas ang tubo sa ilalim ng lababo sa {place} at may naipong tubig sa sahig. | Tumutulo ang tubo sa ilalim ng lababo{loc} tuwing may gumagamit nito.")
S(PL, C, CR,
  en="Floor drain clogged{loc} | Water pooling on the CR floor | Drain backed up // The floor drain in {place} is clogged and water pools around it. | Water doesn't go down the floor drain{loc}, there's a big puddle. | The drain is blocked and the floor stays flooded after cleaning.",
  tl="Barado yung floor drain{loc} | Naiipon yung tubig sa sahig ng CR | Ayaw bumaba ng tubig sa drain // Barado yung floor drain sa {place}, naiipon yung tubig. | Hindi bumababa yung tubig sa floor drain{loc}, may malaking puddle. | Barado yung drain, laging baha yung sahig pagkatapos maglinis.",
  fil="Barado ang floor drain{loc} | Naiipon ang tubig sa sahig // Barado ang floor drain sa {place} kaya naiipon ang tubig sa paligid nito. | Hindi bumababa ang tubig sa floor drain{loc} kaya may malaking lawa ng tubig.")
S(PL, C, HALL + ROOMS,
  en="Leaking pipe in the ceiling{loc} | Water dripping from the ceiling | Ceiling leak{loc} // Water is dripping from a pipe in the ceiling of {place}, we put a pail under it. | There's a leak in the ceiling{loc}, the stain is getting bigger every day. | Water keeps dripping from above even when it's not raining, probably a pipe.",
  tl="May tulo sa ceiling{loc} | Tumutulo yung tubig sa kisame | Leak sa ceiling{loc} // May tumutulong tubig galing sa tubo sa kisame ng {place}, nilagyan na namin ng timba. | May leak sa ceiling{loc}, palaki nang palaki yung mantsa. | Tumutulo pa rin kahit hindi umuulan, baka tubo.",
  fil="May tulo mula sa kisame{loc} | Tumutulo ang tubig mula sa kisame // May tumutulong tubig mula sa tubo sa kisame ng {place} kaya nilagyan namin ng timba. | Tumutulo pa rin ang tubig mula sa itaas kahit hindi umuulan, marahil sa tubo.")
S(PL, C, CR,
  en="Bidet spraying everywhere{loc} | Broken health faucet | Bidet won't shut off // The bidet in {place} is broken and sprays water all over the cubicle. | The health faucet{loc} won't shut off, water runs nonstop onto the floor. | The bidet hose burst, the cubicle floor is always flooded.",
  tl="Sira yung bidet, tumatalsik{loc} | Sira yung health faucet | Ayaw mamatay ng bidet // Sira yung bidet sa {place}, tumatalsik yung tubig sa buong cubicle. | Ayaw mamatay ng health faucet{loc}, tuloy-tuloy yung tubig sa sahig. | Pumutok yung hose ng bidet, laging baha yung cubicle.",
  fil="Sira ang bidet{loc} | Hindi mapatay ang health faucet // Sira ang bidet sa {place} at tumatalsik ang tubig sa buong cubicle. | Hindi mapatay ang health faucet{loc} kaya tuloy-tuloy ang tubig sa sahig.")
S(PL, C, HALL,
  en="Drinking fountain not working{loc} | No water from the fountain | Water fountain broken // The drinking fountain{loc} has no water at all. | The water fountain in {place} is broken and there's no other drinking water nearby. | The fountain button is stuck and nothing comes out.",
  tl="Sira yung drinking fountain{loc} | Walang tubig sa fountain | Ayaw gumana ng water fountain // Walang tubig talaga sa drinking fountain{loc}. | Sira yung water fountain sa {place}, walang ibang mapag-inuman malapit. | Stuck yung button ng fountain, walang lumalabas.",
  fil="Sira ang inuman{loc} | Walang tubig sa drinking fountain // Walang tubig na lumalabas sa inuman{loc}. | Sira ang drinking fountain sa {place} at walang ibang mapag-inuman sa malapit.")
S(PL, X, CR + HALL,
  en="Burst pipe, water flooding{loc} | Pipe burst | Flooding from a broken pipe{loc} // A pipe burst in {place} and water is spraying out and flooding the floor. | Water is gushing from a broken pipe{loc}, the floor is flooded and it's reaching the rooms. | The main pipe broke and water is everywhere, people are slipping.",
  tl="Pumutok yung tubo, bumabaha{loc} | Pumutok ang tubo | Baha dahil sa sirang tubo{loc} // Pumutok yung tubo sa {place}, bumubulwak yung tubig at bumabaha na. | Lumalabas yung tubig sa sirang tubo{loc}, baha na hanggang sa mga room. | Pumutok yung main pipe, tubig everywhere, may mga nadudulas na.",
  fil="Pumutok ang tubo at bumabaha{loc} | Pumutok ang tubo // Pumutok ang tubo sa {place} at bumubulwak ang tubig kaya bumabaha na. | Bumubulwak ang tubig mula sa sirang tubo{loc} at umaabot na sa mga silid.")
S(PL, X, CR,
  en="Toilet overflowing{loc} | Sewage on the CR floor | Toilet overflowed with dirty water // The toilet in {place} overflowed and dirty water with waste is all over the floor. | Sewage is coming up from the toilet and floor drain{loc}, the smell is terrible. | The toilet keeps overflowing, nobody can go inside the restroom.",
  tl="Umaapaw yung inidoro{loc} | May dumi sa sahig ng CR | Umapaw yung toilet // Umapaw yung inidoro sa {place}, kalat yung maruming tubig at dumi sa sahig. | Umaakyat yung dumi galing sa toilet at floor drain{loc}, sobrang baho. | Paulit-ulit umaapaw yung toilet, walang makapasok sa CR.",
  fil="Umaapaw ang inidoro{loc} | May dumi sa sahig ng palikuran // Umapaw ang inidoro sa {place} at kalat sa sahig ang maruming tubig at dumi. | Umaakyat ang dumi mula sa inidoro at floor drain{loc} at napakabaho.")
S(PL, X, CR, w=0.8,
  en="No water in all restrooms | Whole building has no water | Every CR is out of water // None of the restrooms in the building have water, every toilet and sink is dry. | The whole building has no water since morning, all the CRs are unusable. | No water in any CR on both floors, people are leaving campus to use the restroom. | The water is out in the whole building, even the faculty CR is dry, and some classes were sent home early.",
  tl="Walang tubig sa lahat ng CR | Walang tubig buong building | Lahat ng CR walang tubig // Walang tubig sa lahat ng CR sa building, tuyo lahat ng inidoro at lababo. | Walang tubig buong building since umaga, di magamit lahat ng CR. | Walang tubig sa kahit anong CR sa dalawang floor, lumalabas pa ng campus para mag-CR. | Wala talagang tubig buong building, pati CR ng faculty tuyo, pinauwi na nang maaga yung ibang klase.",
  fil="Walang tubig sa lahat ng palikuran | Walang tubig sa buong gusali // Walang tubig ang lahat ng palikuran sa gusali at tuyo ang lahat ng inidoro at lababo. | Walang tubig ang buong gusali mula kaninang umaga kaya hindi magamit ang lahat ng CR. | Wala nang tubig sa buong gusali, pati ang CR ng mga guro ay tuyo, kaya pinauwi nang maaga ang ilang klase.")
S(PL, X, HALL + ROOMS,
  en="Water leaking onto the lights{loc} | Ceiling leak dripping into light fixture | Water coming through the light // Water from a leaking pipe is dripping through the light fixture in {place}. | The ceiling leak{loc} is pouring into the lights and they started flickering. | Water is running down the wall right next to the outlets and the lights.",
  tl="Tumutulo yung tubig sa ilaw{loc} | Pumapasok yung tulo sa ilaw | Tubig galing sa ilaw // Tumutulo yung tubig galing sa tubo papunta sa ilaw sa {place}. | Pumapasok yung tulo sa ceiling{loc} sa mga ilaw, nagfi-flicker na. | Umaagos yung tubig sa pader katabi ng outlet at ilaw.",
  fil="Tumutulo ang tubig sa ilaw{loc} | Pumapasok ang tulo sa ilaw // Tumutulo ang tubig mula sa tumatagas na tubo papasok sa ilaw sa {place}. | Pumapasok sa mga ilaw ang tulo mula sa kisame{loc} at kumukurap na ang mga ito.")
S(PL, X, HALL + STAIRS,
  en="Sewage leaking{loc} | Sewer pipe broke | Raw sewage on the floor{loc} // A sewer pipe broke{loc} and dirty water with waste is spreading across the floor. | Sewage is leaking from the pipe in the wall and the smell is making people sick. | The drain line burst and sewage is running across the floor toward the rooms.",
  tl="Tumatagas yung imburnal{loc} | Pumutok yung tubo ng dumi | May dumi ng tao sa sahig{loc} // Pumutok yung tubo ng imburnal{loc}, kumakalat yung maruming tubig na may dumi sa sahig. | Tumatagas yung dumi galing sa tubo sa pader, nasusuka na yung mga tao sa amoy. | Pumutok yung drain line, umaagos yung dumi papunta sa mga room.",
  fil="Tumatagas ang imburnal{loc} | Pumutok ang tubo ng dumi // Pumutok ang tubo ng imburnal{loc} at kumakalat ang maruming tubig na may dumi sa sahig. | Tumatagas ang dumi mula sa tubo sa pader at nasusuka na ang mga tao sa amoy.")
S(PL, X, ROOMS + HALL,
  en="Water pouring from the ceiling{loc} | Flooded from a pipe above | Ceiling pipe broke, water everywhere // Water is pouring from the ceiling of {place} like a faucet and the floor is flooded. | A pipe above the ceiling{loc} broke, water is coming down on the desks and we had to leave. | The floor is ankle deep in water from a pipe upstairs, our things got wet.",
  tl="Bumubuhos yung tubig galing kisame{loc} | Binaha galing sa tubo sa taas | Pumutok yung tubo sa ceiling, baha // Parang gripo na bumubuhos yung tubig galing sa kisame ng {place}, baha na yung sahig. | Pumutok yung tubo sa taas ng ceiling{loc}, bumubuhos sa mga desk kaya lumabas kami. | Hanggang bukung-bukong na yung tubig sa sahig galing sa tubo sa taas, basa lahat ng gamit namin.",
  fil="Bumubuhos ang tubig mula sa kisame{loc} | Binaha dahil sa tubo sa itaas // Bumubuhos ang tubig mula sa kisame ng {place} at baha na ang sahig. | Pumutok ang tubo sa itaas ng kisame{loc} at bumubuhos ang tubig sa mga mesa kaya lumabas kami.")
S(PL, X, HALL,
  en="Unsafe drinking water{loc} | Drinking fountain water is contaminated | Bad water from the fountain // The water from the drinking fountain{loc} is brown and smells like rust, two students got stomach aches after drinking it. | Several people got sick after drinking from the fountain in {place}, the water looks cloudy. | There are small worms in the water from the drinking fountain.",
  tl="Hindi safe yung inuming tubig{loc} | Kontaminado yung tubig sa fountain | Madumi yung tubig sa drinking fountain // Kulay brown at amoy kalawang yung tubig sa drinking fountain{loc}, dalawang student sumakit tiyan after uminom. | Ilang tao nagkasakit pagkatapos uminom sa fountain sa {place}, malabo yung tubig. | May maliliit na uod sa tubig galing sa drinking fountain.",
  fil="Hindi ligtas ang inuming tubig{loc} | Marumi ang tubig sa inuman // Kulay kape at amoy kalawang ang tubig sa inuman{loc} at sumakit ang tiyan ng dalawang estudyante. | Ilang tao ang nagkasakit matapos uminom sa inuman sa {place} dahil malabo ang tubig.")

# Sanitation Concern: trash, dirt, smells, pests, restroom supplies.
S(SA, M, INDOOR + STAIRS, w=1.5,
  en="Trash bin is full{loc} | Garbage bin needs emptying | Full trash can // The trash bin in {place} is full and people are leaving trash beside it. | The garbage can{loc} hasn't been emptied since yesterday. | Trash bin is almost overflowing, please empty it.",
  tl="Puno na yung basurahan{loc} | Pakitapon po yung basura | Puno yung trash can // Puno na yung basurahan sa {place}, sa tabi na lang nilalagay yung basura. | Hindi pa natatapon yung laman ng basurahan{loc} since kahapon. | Malapit nang umapaw yung trash bin, pakitapon po.",
  fil="Puno na ang basurahan{loc} | Kailangang itapon ang basura // Puno na ang basurahan sa {place} kaya sa tabi na lamang inilalagay ang basura. | Hindi pa naitatapon ang laman ng basurahan{loc} mula pa kahapon.")
S(SA, M, CR, w=1.5,
  en="No soap{loc} | Soap dispenser empty | Out of hand soap // The soap dispenser{loc} is empty, we can't wash our hands properly. | There's no hand soap in {place} again. | All the soap dispensers in the restroom are empty.",
  tl="Walang sabon{loc} | Ubos yung soap dispenser | Walang hand soap // Ubos na yung soap dispenser{loc}, di makapaghugas ng kamay nang maayos. | Wala na namang sabon sa {place}. | Ubos lahat ng sabon sa restroom.",
  fil="Walang sabon{loc} | Ubos ang sabon sa dispenser // Ubos na ang sabon sa dispenser{loc} kaya hindi makapaghugas ng kamay nang maayos. | Wala na namang sabon sa {place}.")
S(SA, M, CR,
  en="No toilet paper{loc} | Tissue dispenser empty | Out of tissue // There's no toilet paper in any of the cubicles{loc}. | The tissue dispenser in {place} has been empty for two days. | No tissue in the restroom, please refill.",
  tl="Walang tissue{loc} | Ubos yung tissue sa dispenser | Walang toilet paper // Walang tissue sa lahat ng cubicle{loc}. | Dalawang araw nang ubos yung tissue sa {place}. | Walang tissue sa CR, pa-refill po.",
  fil="Walang tisyu{loc} | Ubos ang tisyu sa dispenser // Walang tisyu sa lahat ng cubicle{loc}. | Dalawang araw nang ubos ang tisyu sa {place}.")
S(SA, M, INDOOR + STAIRS,
  en="Floor needs sweeping{loc} | Dusty floor | Dirty floor // The floor in {place} is dusty and has dried mud from shoes. | Nobody has swept the floor{loc} for a few days, there's dust and paper everywhere. | The floor is dirty, it needs mopping.",
  tl="Pakiwalis po yung sahig{loc} | Maalikabok yung sahig | Madumi yung floor // Maalikabok yung sahig sa {place} at may natuyong putik galing sa sapatos. | Ilang araw nang hindi nawawalisan yung sahig{loc}, puro alikabok at papel. | Madumi yung floor, kailangan na i-mop.",
  fil="Kailangang walisan ang sahig{loc} | Maalikabok ang sahig // Maalikabok ang sahig sa {place} at may tuyong putik mula sa sapatos. | Ilang araw nang hindi nawawalisan ang sahig{loc} kaya puno ng alikabok at papel.")
S(SA, M, CLASS,
  en="Food left on desks{loc} | Leftover food and cups | Snack wrappers everywhere // There's leftover food and empty cups on the desks in {place} from the previous class. | Snack wrappers and plastic cups were left all over the room{loc}. | The last class left food on the chairs, it's starting to smell.",
  tl="May naiwang pagkain sa desk{loc} | Kalat na cups at pagkain | Puro balat ng snacks // May naiwang pagkain at cups sa mga desk sa {place} galing sa previous class. | Kalat yung balat ng snacks at plastic cups sa buong room{loc}. | Nag-iwan ng pagkain yung last class sa mga upuan, medyo nangangamoy na.",
  fil="May naiwang pagkain sa mga mesa{loc} | Kalat ang balat ng pagkain // May mga naiwang pagkain at baso sa mga mesa sa {place} mula sa naunang klase. | Kalat ang balat ng pagkain at plastik na baso sa buong silid{loc}.")
S(SA, M, INDOOR,
  en="Slight bad smell from the trash{loc} | Trash smells a bit | Smelly bin // There's a slight bad smell from the trash bin in {place}. | The bin{loc} smells a little because of food waste. | It smells a bit near the trash can, maybe it needs a new liner.",
  tl="Medyo mabaho yung basurahan{loc} | May konting amoy yung trash | Nangangamoy yung bin // Medyo mabaho yung basurahan sa {place}. | May konting amoy yung bin{loc} kasi may tirang pagkain. | Medyo nangangamoy malapit sa trash can, baka kailangan palitan yung plastic.",
  fil="Bahagyang mabaho ang basurahan{loc} | May kaunting amoy ang basura // May bahagyang mabahong amoy mula sa basurahan sa {place}. | May kaunting amoy ang basurahan{loc} dahil sa tirang pagkain.")
S(SA, M, INDOOR + STAIRS,
  en="Cobwebs on the ceiling{loc} | Dusty corners | Spider webs everywhere // There are cobwebs on the ceiling corners in {place}. | The corners{loc} are dusty and full of spider webs. | The ceiling fan and corners have a lot of dust and webs.",
  tl="May agiw sa ceiling{loc} | Maalikabok yung mga sulok | Daming sapot // Daming agiw sa mga sulok ng ceiling sa {place}. | Maalikabok at puro sapot yung mga sulok{loc}. | Puro alikabok at agiw yung ceiling fan at mga sulok.",
  fil="May agiw sa kisame{loc} | Maalikabok ang mga sulok // Maraming agiw sa mga sulok ng kisame sa {place}. | Maalikabok at puno ng sapot ang mga sulok{loc}.")
S(SA, M, ROOMS,
  en="A few ants{loc} | Small ants around | Ants showing up // There are some small ants near the table in {place}, probably from food crumbs. | Ants are walking along the window sill{loc}. | A few ants keep showing up near the trash bin.",
  tl="May langgam{loc} | May maliliit na langgam | Laging may langgam // May mga maliliit na langgam malapit sa mesa sa {place}, baka dahil sa mumo. | May mga langgam na naglalakad sa bintana{loc}. | Laging may konting langgam malapit sa basurahan.",
  fil="May langgam{loc} | May maliliit na langgam // May mga maliliit na langgam malapit sa mesa sa {place}, marahil dahil sa mumo ng pagkain. | May mga langgam na gumagapang sa bintana{loc}.")
S(SA, C, CR, w=1.5,
  en="Dirty restroom{loc} | CR smells like urine | Unflushed toilets and dirty floor // {place} is very dirty, the floor is wet and it smells strongly of urine. | The toilets{loc} haven't been cleaned, some are unflushed and there's trash on the floor. | The restroom is so dirty people avoid using it.",
  tl="Sobrang dumi ng CR{loc} | Amoy ihi yung CR | May hindi na-flush at madumi yung sahig // Sobrang dumi ng {place}, basa yung sahig at amoy ihi talaga. | Di nalinis yung mga inidoro{loc}, may hindi na-flush at kalat yung basura. | Sobrang dumi ng restroom, iniiwasan na ng mga tao.",
  fil="Napakarumi ng palikuran{loc} | Amoy ihi ang CR // Napakarumi ng {place}, basa ang sahig at malakas ang amoy ng ihi. | Hindi nalinis ang mga inidoro{loc} at may mga hindi na-flush.")
S(SA, C, ROOMS + CR,
  en="Cockroaches{loc} | Cockroaches everywhere | Roaches near the cabinet{loc} // There are a lot of cockroaches in {place}, especially near the trash bin. | Cockroaches come out of the cabinet{loc} every afternoon. | We keep seeing roaches crawling on the floor and walls.",
  tl="May ipis{loc} | Ang daming ipis | May ipis sa cabinet{loc} // Ang daming ipis sa {place}, lalo na malapit sa basurahan. | Lumalabas yung mga ipis sa cabinet{loc} tuwing hapon. | Lagi kaming nakakakita ng ipis na gumagapang sa sahig at pader.",
  fil="May ipis{loc} | Napakaraming ipis // Napakaraming ipis sa {place}, lalo na malapit sa basurahan. | Lumalabas ang mga ipis mula sa kabinet{loc} tuwing hapon.")
S(SA, C, INDOOR + STAIRS,
  en="Overflowing trash with flies{loc} | Garbage overflowing and smelly | Flies around the trash // The trash bins in {place} are overflowing and there are flies everywhere. | Garbage{loc} is spilling out of the bins and it smells really bad. | Trash hasn't been collected for days, the smell reaches the rooms.",
  tl="Umaapaw yung basura, may langaw{loc} | Umaapaw at mabaho yung basura | Daming langaw sa basurahan // Umaapaw yung basurahan sa {place}, ang daming langaw. | Nagkalat na yung basura{loc} galing sa bins at sobrang baho. | Ilang araw nang hindi nakokolekta yung basura, abot na sa mga room yung amoy.",
  fil="Umaapaw ang basura at may langaw{loc} | Umaapaw at mabaho ang basura // Umaapaw ang mga basurahan sa {place} at napakaraming langaw. | Ilang araw nang hindi nakokolekta ang basura kaya umaabot na sa mga silid ang amoy.")
S(SA, C, ROOMS + CR,
  en="Mold growing{loc} | Black mold spreading | Moldy spots // There's black mold growing on the wall in {place}, it's spreading. | The ceiling{loc} has mold spots and it smells damp. | Mold is growing in the corner near the window.",
  tl="May amag{loc} | Kumakalat yung itim na amag | Inaamag na // May itim na amag sa pader ng {place}, kumakalat na. | May mga spots ng amag yung ceiling{loc}, amoy basa. | Inaamag na yung sulok malapit sa bintana.",
  fil="May amag{loc} | Kumakalat ang maitim na amag // May maitim na amag sa pader ng {place} at kumakalat na ito. | May mga batik ng amag ang kisame{loc} at amoy basa.")
S(SA, C, HALL + CR,
  en="Strong sewer smell{loc} | Foul smell in the hallway | Smells like sewage // There's a strong sewer smell in {place} the whole day. | It smells like sewage{loc}, people cover their noses when passing. | The bad smell seems to come from the drain and it's getting worse.",
  tl="Amoy imburnal{loc} | Sobrang baho sa hallway | Amoy kanal // Amoy imburnal sa {place} buong araw. | Amoy kanal{loc}, nagtatakip ng ilong yung mga dumadaan. | Parang galing sa drain yung baho at palala nang palala.",
  fil="Amoy imburnal{loc} | Mabahong amoy sa pasilyo // Malakas ang amoy ng imburnal sa {place} buong araw. | Amoy kanal{loc} kaya nagtatakip ng ilong ang mga dumaraan.")
S(SA, C, ROOMS + HALL,
  en="Rats in the area{loc} | Rat problem | Signs of rats // I saw a rat running along the wall in {place}. | There are rat droppings near the cabinet{loc}. | A mouse came out from under the shelf during class.",
  tl="May daga{loc} | Problema sa daga | May senyales ng daga // May nakita akong daga na tumatakbo sa gilid ng pader sa {place}. | May ipot ng daga malapit sa cabinet{loc}. | May lumabas na daga sa ilalim ng shelf habang may klase.",
  fil="May daga{loc} | May dumi ng daga // May nakita akong dagang tumatakbo sa gilid ng pader sa {place}. | May dumi ng daga malapit sa kabinet{loc}.")
S(SA, C, STAIRS,
  en="Garbage left{loc} | Trash piled at the stairwell | Stairs are dirty // Bags of garbage have been left{loc} for days. | Trash is piling up{loc}, it's starting to smell. | Someone keeps leaving food trash on the stairs.",
  tl="May iniwang basura{loc} | Tambak yung basura sa stairwell | Madumi yung hagdan // Ilang araw nang may iniwang supot ng basura{loc}. | Tumatambak yung basura{loc}, nangangamoy na. | May laging nag-iiwan ng basura ng pagkain sa hagdan.",
  fil="May iniwang basura{loc} | Nakatambak ang basura sa hagdanan // Ilang araw nang may iniwang supot ng basura{loc}. | Nakatambak ang basura{loc} at nangangamoy na.")
S(SA, C, HALL + STAIRS,
  en="Stray cats inside the building{loc} | Cat poop on the floor | Cats peeing in the corridor // Stray cats are sleeping{loc} and leaving poop on the floor. | There's cat poop and pee{loc}, it smells really bad in the morning. | Cats keep coming inside and making a mess near the stairs.",
  tl="May mga pusang gala sa loob{loc} | May tae ng pusa sa sahig | Umiihi yung pusa sa corridor // May mga pusang gala na natutulog{loc} at nag-iiwan ng dumi sa sahig. | May tae at ihi ng pusa{loc}, sobrang baho pag umaga. | Laging pumapasok yung mga pusa at nagkakalat malapit sa hagdan.",
  fil="May mga pusang gala sa loob{loc} | May dumi ng pusa sa sahig // May mga pusang gala na natutulog{loc} at nag-iiwan ng dumi sa sahig. | May dumi at ihi ng pusa{loc} at napakabaho tuwing umaga.")
S(SA, C, ["Faculty Rooms"],
  en="Ants all over the pantry{loc} | Ant infestation in the faculty room | Ants in the food cabinet // Ants are all over the pantry area in {place}, even inside the food cabinet. | There's an ant trail from the window to the coffee table{loc}. | Ants got into our food and the water dispenser area.",
  tl="Puro langgam yung pantry{loc} | Daming langgam sa faculty | May langgam sa food cabinet // Puro langgam yung pantry sa {place}, pati sa loob ng food cabinet. | May pila ng langgam galing bintana papunta sa coffee table{loc}. | Pinasok ng langgam yung pagkain namin at yung area ng water dispenser.",
  fil="Puno ng langgam ang pantry{loc} | Maraming langgam sa silid ng mga guro // Puno ng langgam ang pantry sa {place}, pati sa loob ng kabinet ng pagkain. | Pinasok ng langgam ang aming pagkain at ang lugar ng water dispenser.")
S(SA, X, ROOMS + HALL,
  en="Rat infestation{loc} | Rats on the desks | Rats everywhere, droppings on tables{loc} // There are several rats in {place} and droppings on the desks and chairs every morning. | Rats ran over people's bags{loc} and chewed through food and papers. | It's a rat infestation, they come out even during class and there's urine on the tables.",
  tl="Pinamumugaran ng daga{loc} | May daga sa mga desk | Daming daga, may ipot sa mesa{loc} // Ang daming daga sa {place}, may ipot sa mga desk at upuan tuwing umaga. | Dinaanan ng daga yung mga bag namin{loc}, ngatngat yung pagkain at papel. | Pinamumugaran na talaga ng daga, lumalabas kahit may klase, may ihi pa sa mga mesa.",
  fil="Pinamumugaran ng daga{loc} | Maraming daga sa mga mesa // Maraming daga sa {place} at may dumi sa mga mesa at upuan tuwing umaga. | Dinaanan ng mga daga ang aming mga bag{loc} at nginatngat ang pagkain at papel.")
S(SA, X, INDOOR + STAIRS,
  en="Dead animal smell{loc} | Something dead in the ceiling | Rotting smell{loc} // There's a very strong rotting smell in {place}, probably a dead rat in the ceiling. | The smell of a dead animal{loc} is so bad people are getting nauseous. | Flies are coming out of the ceiling and the smell is unbearable.",
  tl="Amoy patay na hayop{loc} | May patay sa ceiling | Amoy bulok{loc} // Sobrang lakas ng amoy bulok sa {place}, baka may patay na daga sa ceiling. | Sobrang baho ng amoy ng patay na hayop{loc}, nasusuka na yung iba. | May mga langaw na lumalabas sa ceiling at hindi na matiis yung amoy.",
  fil="Amoy patay na hayop{loc} | May patay na hayop sa kisame // Napakalakas ng amoy ng nabubulok sa {place}, marahil may patay na daga sa kisame. | Napakabaho ng amoy ng patay na hayop{loc} kaya nasusuka na ang ilan.")
S(SA, X, CR,
  en="Feces and vomit all over the CR{loc} | Restroom is a health hazard | CR covered in dirt and vomit // There's feces and vomit all over the floor and walls of {place}, nobody can use it. | The restroom{loc} has human waste smeared on the floor, it's a health hazard. | Someone was sick in the CR and it was never cleaned, flies everywhere.",
  tl="Puno ng dumi at suka yung CR{loc} | Delikado sa kalusugan yung CR | Kalat yung suka at dumi sa CR // May dumi at suka sa sahig at pader ng {place}, walang makagamit. | May dumi ng tao na kalat sa sahig ng restroom{loc}, delikado sa health. | May nagsuka sa CR at hindi nalinis, ang daming langaw.",
  fil="Puno ng dumi at suka ang palikuran{loc} | Mapanganib sa kalusugan ang CR // May dumi at suka sa sahig at pader ng {place} kaya walang makagamit. | May dumi ng tao na kalat sa sahig ng palikuran{loc} at mapanganib ito sa kalusugan.")
S(SA, X, ROOMS, w=0.7,
  en="Mold making people sick{loc} | Heavy mold, people coughing | Room full of mold // Black mold has covered a big part of the wall in {place} and several people have been coughing and wheezing. | A student with asthma had an attack because of the mold{loc}. | The mold is everywhere and the air smells so damp that people get headaches.",
  tl="Nagkakasakit dahil sa amag{loc} | Daming amag, inuubo yung mga tao | Puno ng amag yung room // Natakpan na ng itim na amag yung malaking parte ng pader sa {place}, inuubo at hinihingal na yung iba. | Inatake ng hika yung classmate ko dahil sa amag{loc}. | Amag everywhere at sobrang amoy basa, sumasakit ulo ng mga tao.",
  fil="Nagkakasakit dahil sa amag{loc} | Maraming amag at inuubo ang mga tao // Natakpan na ng maitim na amag ang malaking bahagi ng pader sa {place} at marami nang inuubo. | Inatake ng hika ang isang estudyante dahil sa amag{loc}.")
S(SA, X, INDOOR,
  en="Maggots in the trash{loc} | Worms crawling out of the garbage | Flies and maggots near food // The trash bin in {place} has maggots crawling out of it and onto the floor. | There are maggots and swarms of flies around the garbage{loc}, right where people eat. | Old food in the bins rotted and now there are worms on the floor and the smell is unbearable.",
  tl="May uod sa basurahan{loc} | Gumagapang yung uod galing basura | Daming langaw at uod malapit sa pagkain // May mga uod na gumagapang palabas ng basurahan sa {place} hanggang sahig. | Puro uod at langaw sa basura{loc}, malapit pa naman kung saan kumakain yung mga tao. | Nabulok yung pagkain sa basurahan, may uod na sa sahig at hindi na matiis yung baho.",
  fil="May uod sa basurahan{loc} | Gumagapang ang mga uod mula sa basura // May mga uod na gumagapang palabas ng basurahan sa {place} hanggang sa sahig. | Napakaraming uod at langaw sa basura{loc} na malapit pa naman sa kainan.")
S(SA, X, INDOOR,
  en="Bats in the ceiling{loc} | Bat droppings falling on people | Bat and bird droppings everywhere // There are bats living in the ceiling of {place} and their droppings keep falling on the floor and on people. | Piles of bat droppings{loc}, the smell is strong and people are coughing. | Birds and bats got inside through a hole in the ceiling and there are droppings on the floor every morning.",
  tl="May paniki sa kisame{loc} | Nahuhulog yung ipot ng paniki sa tao | Puro ipot ng ibon at paniki // May mga paniki na nakatira sa kisame ng {place}, nahuhulog yung ipot sa sahig at sa tao. | Tambak na yung ipot ng paniki{loc}, sobrang baho at may mga inuubo na. | Nakapasok yung mga ibon at paniki sa butas ng kisame, may ipot sa sahig tuwing umaga.",
  fil="May mga paniki sa kisame{loc} | Nahuhulog ang dumi ng paniki // May mga paniking nakatira sa kisame ng {place} at nahuhulog ang kanilang dumi sa sahig at sa mga tao. | Nakatambak na ang dumi ng paniki{loc} at may mga inuubo na dahil sa amoy.")
S(SA, X, CLASS,
  en="Bed bugs in the armchairs{loc} | Students getting bitten by bed bugs | Bed bug infestation // There are bed bugs in the armchairs in {place}, several students have itchy red bites on their arms and legs. | We found bed bugs in the seams of the chairs{loc} and they've spread to our bags. | Students keep getting bitten in class, we saw the bugs crawling on the chairs.",
  tl="Pinamumugaran ng surot yung upuan{loc} | Kinakagat ng surot yung mga students | Surot infestation sa classroom // Pinamumugaran ng surot yung mga upuan sa {place}, maraming student ang may makating pantal sa braso at binti. | May nakita kaming surot sa tahi ng mga upuan{loc}, nakapasok na sa mga bag namin. | Lagi kaming kinakagat habang may klase, may nakita kaming gumagapang na surot sa upuan.",
  fil="May surot sa mga upuan{loc} | Kinakagat ng surot ang mga estudyante // Pinamumugaran ng surot ang mga upuan sa {place} at maraming estudyante ang may makating pantal. | May nakita kaming surot sa mga tahi ng upuan{loc} at nakapasok na ito sa aming mga bag.")

# Facility Damage: walls, ceilings, floors, doors, windows, roofs, and furniture outside classrooms.
S(FD, M, INDOOR + STAIRS + CR,
  en="Peeling paint{loc} | Paint coming off the wall | Wall paint chipping // The paint on the wall in {place} is peeling off in a few spots. | Paint is flaking off near the door{loc}. | The wall paint is chipping, it doesn't look nice but it's not a big deal.",
  tl="Natutuklap yung pintura{loc} | Natatanggal yung pintura sa pader | Nagbabakbak yung pintura // Natutuklap yung pintura sa pader ng {place} sa ilang parte. | Nagbabakbak yung pintura malapit sa pinto{loc}. | Natatanggal yung pintura ng pader, pangit tingnan pero hindi naman malaking problema.",
  fil="Natutuklap ang pintura{loc} | Nababakbak ang pintura sa pader // Natutuklap ang pintura sa pader ng {place} sa ilang bahagi. | Nababakbak ang pintura malapit sa pinto{loc}.")
S(FD, M, INDOOR,
  en="Water stain on the ceiling{loc} | Old stain on the ceiling board | Brown spot on the ceiling // There's a brown water stain on the ceiling in {place}, but it's dry. | The ceiling board{loc} has an old stain from a past leak, no dripping now. | A ceiling panel has a big stain, it looks bad but it's dry.",
  tl="May mantsa ng tubig sa ceiling{loc} | Lumang mantsa sa kisame | Brown spot sa ceiling // May brown na mantsa ng tubig sa ceiling ng {place}, tuyo naman. | May lumang mantsa yung ceiling board{loc} galing sa dating leak, wala nang tulo. | May malaking mantsa sa isang ceiling panel, pangit tingnan pero tuyo.",
  fil="May mantsa ng tubig sa kisame{loc} | Lumang mantsa sa kisame // May kulay-kapeng mantsa ng tubig sa kisame ng {place} ngunit tuyo na ito. | May lumang mantsa ang kisame{loc} mula sa dating tagas ngunit wala nang tulo.")
S(FD, M, INDOOR + CR,
  en="Cracked floor tile{loc} | Broken tile on the floor | Chipped tile near the door // A floor tile in {place} is cracked but still flat. | There's a chipped tile near the door{loc}, it's not loose. | One tile has a crack across it, nobody tripped so far.",
  tl="Basag yung tile sa sahig{loc} | May sirang tile | May bitak yung tile malapit sa pinto // May basag na tile sa sahig ng {place} pero pantay pa naman. | May bitak na tile malapit sa pinto{loc}, hindi naman maluwag. | May crack sa isang tile, wala pa namang natatapilok.",
  fil="Basag ang tile sa sahig{loc} | May sirang tile // May basag na tile sa sahig ng {place} ngunit pantay pa rin ito. | May bitak na tile malapit sa pinto{loc} ngunit hindi naman maluwag.")
S(FD, M, ROOMS + CR,
  en="Door needs repair{loc} | Problem with the door | Door squeaks and sticks // The door of {place} squeaks loudly every time someone comes in. | The door{loc} rubs on the floor and is hard to close. | The hinge of the door needs oil, it's very noisy.",
  tl="Pakiayos yung pinto{loc} | May problema yung pinto | Maingay at sumasayad yung pinto // Ang ingay ng pinto ng {place} tuwing may papasok. | Sumasayad sa sahig yung pinto{loc}, hirap isara. | Kailangan na lagyan ng langis yung bisagra, sobrang ingay.",
  fil="Kailangang ayusin ang pinto{loc} | May problema ang pinto // Malakas lumangitngit ang pinto ng {place} tuwing may pumapasok. | Sumasayad sa sahig ang pinto{loc} kaya mahirap isara.")
S(FD, M, ROOMS + CR,
  en="Loose door knob{loc} | Door handle wobbly | Doorknob came loose // The door knob of {place} is loose and turns a lot before the door opens. | The door handle{loc} is wobbly, one screw is missing. | The knob almost came off when I opened the door.",
  tl="Maluwag yung doorknob{loc} | Umuuga yung hawakan ng pinto | Natatanggal yung doorknob // Maluwag yung doorknob ng {place}, ang daming ikot bago bumukas. | Umuuga yung hawakan ng pinto{loc}, kulang ng isang turnilyo. | Muntik matanggal yung doorknob nung binuksan ko.",
  fil="Maluwag ang doorknob{loc} | Umuuga ang hawakan ng pinto // Maluwag ang doorknob ng {place} at maraming ikot bago bumukas. | Umuuga ang hawakan ng pinto{loc} dahil kulang ng isang turnilyo.")
S(FD, M, ROOMS + HALL,
  en="Window won't close or lock{loc} | Window lock problem | Window needs fixing // One window in {place} doesn't close all the way, there's a small gap. | The window lock{loc} is broken so it can't be latched. | The window slides open by itself because the latch is missing.",
  tl="Ayaw sumara o mag-lock ng bintana{loc} | Problema sa lock ng bintana | Pakiayos yung bintana // May isang bintana sa {place} na hindi sumasara nang buo, may maliit na siwang. | Sira yung lock ng bintana{loc}, di ma-lock. | Kusang bumubukas yung bintana kasi wala yung trangka.",
  fil="Hindi maisara nang maayos ang bintana{loc} | Problema sa kandado ng bintana // May isang bintana sa {place} na hindi sumasara nang buo at may maliit na puwang. | Sira ang kandado ng bintana{loc} kaya hindi ito maisara nang mahigpit.")
S(FD, M, INDOOR,
  en="Holes in the wall{loc} | Nail holes and tape marks | Scratched wall // There are nail holes and tape marks all over the wall in {place}. | The wall{loc} has scratches and small holes from old posters. | Someone drilled holes in the wall and left them.",
  tl="May butas sa pader{loc} | Daming butas ng pako at tape | Gasgas yung pader // Daming butas ng pako at marka ng tape sa pader ng {place}. | May mga gasgas at maliliit na butas yung pader{loc} galing sa lumang posters. | May nag-drill ng butas sa pader tapos iniwan lang.",
  fil="May butas sa pader{loc} | Maraming butas ng pako sa pader // Maraming butas ng pako at marka ng tape sa pader ng {place}. | May mga gasgas at maliliit na butas ang pader{loc} mula sa mga lumang poster.")
S(FD, M, OFFICES,
  en="Broken office furniture{loc} | Office chair or desk needs repair | Damaged furniture in the office // One of the office chairs in {place} keeps sinking down. | The swivel chair{loc} lost a wheel. | A desk drawer in {place} is off its track, the desk is still usable.",
  tl="Sira yung gamit sa office{loc} | Pakiayos yung upuan o mesa sa office | Sirang furniture sa office // May isang office chair sa {place} na laging bumababa. | Natanggal yung gulong ng swivel chair{loc}. | Natanggal sa riles yung drawer ng mesa sa {place}, nagagamit pa naman yung mesa.",
  fil="Sirang kasangkapan sa opisina{loc} | Kailangang ayusin ang upuan sa opisina // May isang upuan sa {place} na laging bumababa. | Natanggal ang gulong ng swivel chair{loc}.")
S(FD, M, ROOMS,
  en="Window covering broken{loc} | Blinds and curtains need fixing | Damaged blinds or curtain // The blinds in {place} are broken, some slats fell off. | The curtain rod{loc} came off on one side. | The window blinds won't go up anymore, the cord snapped.",
  tl="Sira yung blinds o kurtina{loc} | Pakiayos yung blinds at kurtina | Sira yung tabing sa bintana // Sira yung blinds sa {place}, may mga natanggal na slats. | Natanggal yung isang dulo ng curtain rod{loc}. | Ayaw na tumaas ng blinds, napigtas yung tali.",
  fil="Sira ang blinds o kurtina{loc} | Kailangang ayusin ang tabing sa bintana // Sira ang blinds sa {place} at may mga natanggal na piraso. | Natanggal ang isang dulo ng kurtina{loc}.")
S(FD, M, CR, w=0.6,
  en="Cracked mirror{loc} | Mirror is loose | Broken mirror corner // The mirror{loc} has a crack in one corner. | The mirror above the sink is a bit loose but still on the wall. | There's a small crack on the restroom mirror.",
  tl="May lamat yung salamin{loc} | Maluwag yung salamin | Basag yung gilid ng salamin // May lamat yung salamin{loc} sa isang sulok. | Medyo maluwag yung salamin sa taas ng lababo pero nakakabit pa. | May maliit na crack yung salamin sa CR.",
  fil="May lamat ang salamin{loc} | Maluwag ang salamin // May lamat ang salamin{loc} sa isang sulok. | Bahagyang maluwag ang salamin sa itaas ng lababo ngunit nakakabit pa.")
S(FD, C, ROOMS + CR,
  en="Door won't lock{loc} | Broken door lock | Lock is broken, room can't be secured // The lock of {place} is broken so it can't be locked at night. | The door{loc} doesn't lock anymore, we can't leave our things. | The key won't turn and the room has been left open since Monday.",
  tl="Ayaw mag-lock ng pinto{loc} | Sira yung lock ng pinto | Sira lock, di ma-secure yung room // Sira yung lock ng {place}, di ma-lock pag gabi. | Hindi na nagla-lock yung pinto{loc}, di kami makapag-iwan ng gamit. | Ayaw umikot ng susi, bukas na yung room since Monday.",
  fil="Hindi ma-lock ang pinto{loc} | Sira ang kandado ng pinto // Sira ang kandado ng {place} kaya hindi ito ma-lock sa gabi. | Hindi na nagla-lock ang pinto{loc} kaya hindi kami makapag-iwan ng gamit.")
S(FD, C, ROOMS + HALL + STAIRS,
  en="Cracked window glass{loc} | Window has a long crack | Glass pane cracked // A window glass in {place} has a long crack across it. | The window pane{loc} cracked after the storm, it's still in the frame. | There's a crack spreading across the glass, it might break soon.",
  tl="May lamat yung salamin ng bintana{loc} | Mahabang crack sa bintana | Basag yung glass pane // May mahabang lamat yung salamin ng bintana sa {place}. | Nagka-crack yung salamin ng bintana{loc} after nung bagyo, nasa frame pa naman. | Kumakalat yung crack sa salamin, baka mabasag na.",
  fil="May lamat ang salamin ng bintana{loc} | Mahabang bitak sa bintana // May mahabang lamat ang salamin ng bintana sa {place}. | Nagkaroon ng bitak ang salamin ng bintana{loc} pagkatapos ng bagyo.")
S(FD, C, INDOOR + CR,
  en="Sagging ceiling board{loc} | Ceiling panel bending down | Water-damaged ceiling // A ceiling board in {place} is sagging in the middle, it looks soft from water damage. | The ceiling panel{loc} is bending down and has a gap. | Part of the ceiling is bulging, we're worried it will come down.",
  tl="Lumulundo yung ceiling board{loc} | Bumabagsak na yung ceiling panel | Sira yung kisame dahil sa tubig // May lumulundong ceiling board sa {place}, parang lumambot dahil sa tubig. | Bumabaluktot pababa yung ceiling panel{loc}, may siwang na. | Umuumbok yung parte ng kisame, natatakot kami na bumagsak.",
  fil="Lumulundo ang kisame{loc} | Bumabaluktot ang ceiling panel // May lumulundong bahagi ng kisame sa {place} na mukhang lumambot dahil sa tubig. | Bumabaluktot pababa ang ceiling panel{loc} at may puwang na.")
S(FD, C, INDOOR,
  en="Floor tiles popping up{loc} | Lifted tiles | Tiles cracking and rising // Several floor tiles in {place} have popped up and are raised in the middle. | The tiles{loc} are lifting and cracking, there's a bump in the floor. | A row of tiles came loose, they move when you step on them.",
  tl="Umaangat yung tiles{loc} | Nakaangat yung mga tile | Bumubukol yung sahig // Umangat at bumukol yung ilang tiles sa sahig ng {place}. | Umaangat at nababasag yung tiles{loc}, may umbok sa sahig. | May isang hilera ng tiles na maluwag, gumagalaw pag tinapakan.",
  fil="Umaangat ang mga tile sa sahig{loc} | Nakaangat ang mga tile // Umangat at umumbok ang ilang tile sa sahig ng {place}. | Maluwag ang isang hanay ng tile at gumagalaw kapag tinatapakan.")
S(FD, C, ROOMS + HALL,
  en="Roof leaking when it rains{loc} | Rainwater coming in | Leak from the roof{loc} // Every time it rains, water drips from the ceiling in {place} and we have to move the chairs. | Rainwater leaks in through the ceiling{loc}, there are three pails on the floor now. | The roof leaks during heavy rain and the floor gets wet.",
  tl="Tumutulo pag umuulan{loc} | Pumapasok yung ulan | Leak sa bubong{loc} // Tuwing umuulan, tumutulo sa ceiling ng {place}, kailangan namin ilipat yung mga upuan. | Pumapasok yung tubig-ulan sa ceiling{loc}, tatlong timba na nasa sahig. | Tumutulo yung bubong pag malakas ulan, nababasa yung sahig.",
  fil="Tumutulo kapag umuulan{loc} | Tumatagas ang bubong // Tuwing umuulan ay tumutulo mula sa kisame ng {place} kaya inililipat namin ang mga upuan. | Pumapasok ang tubig-ulan sa kisame{loc} at tatlong timba na ang nasa sahig.")
S(FD, C, CR,
  en="Cubicle door broken{loc} | Stall door won't close | Toilet cubicle door problem // The cubicle door{loc} is broken and won't close, no privacy at all. | The lock on the stall door is gone, people have to hold it shut. | Two cubicle doors are off their hinges.",
  tl="Sira yung pinto ng cubicle{loc} | Ayaw sumara ng pinto ng cubicle | Problema sa pinto ng cubicle // Sira yung pinto ng cubicle{loc}, ayaw sumara, walang privacy. | Wala nang lock yung pinto ng cubicle, kailangan pang hawakan. | Dalawang pinto ng cubicle natanggal na sa bisagra.",
  fil="Sira ang pinto ng cubicle{loc} | Hindi sumasara ang pinto ng cubicle // Sira ang pinto ng cubicle{loc} at hindi sumasara kaya walang privacy. | Wala nang kandado ang pinto ng cubicle kaya kailangan pang hawakan.")
S(FD, C, INDOOR + STAIRS,
  en="Crack in the wall getting bigger{loc} | Wall crack spreading | Long crack on the wall // There's a long crack on the wall in {place} and it looks longer than last month. | The crack{loc} runs from the window to the floor now. | The wall crack keeps getting wider, please have someone look at it.",
  tl="Lumalaki yung crack sa pader{loc} | Kumakalat yung bitak sa pader | Mahabang crack sa wall // May mahabang crack sa pader ng {place}, mas mahaba na kaysa last month. | Umaabot na yung crack{loc} mula bintana hanggang sahig. | Palapad nang palapad yung bitak sa pader, pakitingnan po.",
  fil="Lumalaki ang bitak sa pader{loc} | Kumakalat ang bitak // May mahabang bitak sa pader ng {place} na mas mahaba na kaysa noong nakaraang buwan. | Umaabot na ang bitak{loc} mula sa bintana hanggang sa sahig.")
S(FD, C, ROOMS,
  en="Door is jammed{loc} | Can't open the door | Door stuck shut // The door of {place} is jammed and we couldn't get in for our class. | The door{loc} got stuck and the guard had to force it open. | The door frame is warped and the door won't open without kicking it.",
  tl="Stuck yung pinto{loc} | Di mabuksan yung pinto | Naipit yung pinto // Na-stuck yung pinto ng {place}, di kami makapasok para sa klase. | Na-stuck yung pinto{loc}, pinilit buksan ng guard. | Baluktot na yung frame ng pinto, ayaw bumukas kung hindi sisipain.",
  fil="Naipit ang pinto{loc} | Hindi mabuksan ang pinto // Naipit ang pinto ng {place} kaya hindi kami makapasok para sa klase. | Naipit ang pinto{loc} at kinailangang pilitin ng guwardiya para mabuksan.")
S(FD, X, INDOOR + CR,
  en="Ceiling collapsed{loc} | Ceiling board fell down | Part of the ceiling fell // Part of the ceiling in {place} collapsed and pieces fell on the floor. | A ceiling board{loc} fell during class and barely missed a student. | The ceiling came down after the rain, there's debris everywhere and the area is closed.",
  tl="Bumagsak yung kisame{loc} | Nahulog yung ceiling board | Gumuho yung parte ng ceiling // Bumagsak yung parte ng kisame sa {place}, kalat yung piraso sa sahig. | Nahulog yung ceiling board{loc} habang may klase, muntik matamaan yung student. | Bumagsak yung kisame after ng ulan, kalat yung debris at sarado na yung area.",
  fil="Bumagsak ang kisame{loc} | Nahulog ang ceiling board // Bumagsak ang bahagi ng kisame sa {place} at kalat ang mga piraso sa sahig. | Nahulog ang ceiling board{loc} habang may klase at muntik nang matamaan ang isang estudyante.")
S(FD, X, ROOMS + HALL + STAIRS,
  en="Shattered window glass{loc} | Broken glass everywhere | Window glass fell out // A window in {place} shattered and there's broken glass all over the floor. | The glass pane{loc} fell out and shards are on the floor and on the desks. | The window broke during the wind and pieces are still hanging from the frame.",
  tl="Nabasag yung salamin ng bintana{loc} | Kalat yung bubog | Nahulog yung salamin ng bintana // Nabasag yung bintana sa {place}, kalat yung bubog sa sahig. | Nahulog yung salamin{loc}, may bubog sa sahig at sa mga desk. | Nabasag yung bintana dahil sa hangin, may nakabitin pang piraso sa frame.",
  fil="Nabasag ang salamin ng bintana{loc} | Kalat ang bubog // Nabasag ang bintana sa {place} at kalat ang bubog sa sahig. | Nahulog ang salamin ng bintana{loc} at may mga bubog sa sahig at mga mesa.")
S(FD, X, INDOOR + STAIRS,
  en="Big crack after the earthquake{loc} | Wall looks like it will collapse | Structural crack in the column // After the earthquake there's a wide crack in the wall of {place} and pieces of concrete fell. | The column{loc} has a deep crack and you can see the steel bars. | The wall is separating from the ceiling, people are scared to stay inside.",
  tl="Malaking crack after ng lindol{loc} | Parang guguho yung pader | May bitak yung poste // After ng lindol may malapad na crack sa pader ng {place}, may nahulog na semento. | May malalim na bitak yung poste{loc}, kita na yung bakal. | Humihiwalay na yung pader sa kisame, takot na yung mga tao manatili sa loob.",
  fil="Malaking bitak pagkatapos ng lindol{loc} | Mukhang guguho ang pader // Pagkatapos ng lindol ay may malapad na bitak sa pader ng {place} at may nahulog na semento. | May malalim na bitak ang poste{loc} at kita na ang bakal sa loob.")
S(FD, X, ROOMS + CR,
  en="Door fell off its hinges{loc} | Heavy door about to fall | Door came off the frame // The door of {place} fell off its top hinge and is leaning, it could fall on someone. | The heavy wooden door{loc} came off the frame when a student opened it. | The door is hanging by one hinge, we're keeping people away from it.",
  tl="Natanggal sa bisagra yung pinto{loc} | Babagsak na yung pinto | Natanggal sa frame yung pinto // Natanggal yung taas na bisagra ng pinto ng {place}, nakasandal na, baka bumagsak sa tao. | Natanggal sa frame yung mabigat na pinto{loc} nung binuksan ng student. | Isang bisagra na lang yung humahawak sa pinto, pinapalayo namin yung mga tao.",
  fil="Natanggal sa bisagra ang pinto{loc} | Babagsak ang pinto // Natanggal ang itaas na bisagra ng pinto ng {place} at nakasandal na ito kaya maaaring bumagsak sa tao. | Natanggal sa frame ang mabigat na pinto{loc} nang buksan ito ng isang estudyante.")
S(FD, X, INDOOR,
  en="Hole in the floor{loc} | Floor gave way | Collapsed floor section // Part of the floor in {place} gave way and there's a hole big enough for a foot to go through. | The floor{loc} sank and broke open, a student's foot went through it this morning. | There's a hole where the floor tiles collapsed, we put chairs around it.",
  tl="May butas sa sahig{loc} | Bumigay yung sahig | Gumuho yung parte ng sahig // Bumigay yung parte ng sahig sa {place}, may butas na kasya yung paa. | Lumubog at nabutas yung sahig{loc}, may student na lumusot yung paa kaninang umaga. | May butas sa sahig kung saan gumuho yung tiles, nilagyan namin ng upuan sa paligid.",
  fil="May butas sa sahig{loc} | Bumigay ang sahig // Bumigay ang bahagi ng sahig sa {place} at may butas na kasya ang isang paa. | Lumubog at nabutas ang sahig{loc} at may estudyanteng lumusot ang paa kaninang umaga.")
S(FD, X, ROOMS + HALL,
  en="Roof blown off{loc} | Rain pouring in, roof damaged | Big hole in the roof{loc} // The storm blew off part of the roof over {place} and rain is pouring inside. | There's a big hole in the roof{loc}, the ceiling is soaked and starting to fall. | Roof sheets were torn off by the wind, the area floods every time it rains and can't be used.",
  tl="Natanggal yung bubong{loc} | Bumubuhos yung ulan sa loob, sira yung bubong | Malaking butas sa bubong{loc} // Natangay ng bagyo yung parte ng bubong sa taas ng {place}, bumubuhos yung ulan sa loob. | May malaking butas sa bubong{loc}, basang-basa na yung kisame at nagsisimulang bumagsak. | Natanggal ng hangin yung yero ng bubong, binabaha yung lugar tuwing umuulan at di na magamit.",
  fil="Natanggal ang bubong{loc} | Malaking butas sa bubong // Tinangay ng bagyo ang bahagi ng bubong sa itaas ng {place} at bumubuhos ang ulan sa loob. | May malaking butas sa bubong{loc} kaya basang-basa na ang kisame at nagsisimula nang bumagsak.")
S(FD, X, ROOMS + HALL,
  en="Glass door shattered{loc} | Student cut by broken glass door | Broken glass panel on the door // The glass door of {place} shattered when someone pushed it and a student got cuts on his arm. | The glass panel of the door{loc} broke into pieces, glass is all over the entrance and a student cut her foot. | A broken glass door is still hanging in the frame with sharp edges, someone already got cut.",
  tl="Nabasag yung glass door{loc} | Nasugatan yung student sa basag na pinto | Basag yung salamin ng pinto // Nabasag yung glass door ng {place} nung may tumulak, nasugatan yung braso ng isang student. | Nadurog yung salamin ng pinto{loc}, kalat yung bubog sa pasukan, may nasugatan sa paa. | Nakasabit pa yung basag na salamin sa pinto, matatalim yung gilid, may nasugatan na.",
  fil="Nabasag ang pintong salamin{loc} | Nasugatan dahil sa basag na pinto // Nabasag ang pintong salamin ng {place} nang may tumulak dito at nasugatan ang braso ng isang estudyante. | Nadurog ang salamin ng pinto{loc} at kalat ang bubog sa pasukan, may nasugatan sa paa.")

# Safety Concern: hazards that are the problem themselves.
S(SF, M, HALL + STAIRS + ROOMS,
  en="Fire extinguisher tag expired{loc} | Extinguisher needs inspection | Old fire extinguisher // The inspection tag on the fire extinguisher in {place} expired last year. | The fire extinguisher{loc} looks old and the gauge is near the red part. | The extinguisher is still there but nobody has checked it in a long time.",
  tl="Expired na yung tag ng fire extinguisher{loc} | Kailangan i-check yung extinguisher | Luma na yung fire extinguisher // Expired na last year yung inspection tag ng fire extinguisher sa {place}. | Mukhang luma na yung fire extinguisher{loc}, malapit na sa pula yung gauge. | Nandun pa naman yung extinguisher pero matagal nang hindi nache-check.",
  fil="Paso na ang tag ng fire extinguisher{loc} | Kailangang suriin ang fire extinguisher // Paso na noong nakaraang taon ang inspection tag ng fire extinguisher sa {place}. | Mukhang luma na ang fire extinguisher{loc} at malapit na sa pula ang gauge.")
S(SF, M, HALL + STAIRS,
  en="Exit sign not lit{loc} | Exit sign light is off | Exit sign light busted // The exit sign{loc} is not lit, you can still read it in the daytime. | The light inside the exit sign{loc} is off, it might need a new battery. | The exit sign above the stairs door has a dead bulb.",
  tl="Patay yung ilaw ng exit sign{loc} | Hindi umiilaw yung exit sign | Pundido yung exit sign // Hindi nakailaw yung exit sign{loc}, nababasa pa naman pag araw. | Patay yung ilaw sa loob ng exit sign{loc}, baka kailangan ng bagong battery. | Pundido yung ilaw ng exit sign sa taas ng pinto ng hagdan.",
  fil="Patay ang ilaw ng exit sign{loc} | Hindi umiilaw ang exit sign // Hindi nakailaw ang exit sign{loc} ngunit nababasa pa rin sa araw. | Patay ang ilaw sa loob ng exit sign{loc}, marahil kailangan ng bagong baterya.")
S(SF, M, HALL + CR,
  en="Curled floor mat{loc} | Doormat edge sticking up | Floor mat slides around // The edge of the floor mat{loc} is curled up, people catch their shoes on it sometimes. | The doormat at the entrance slides when you step on it. | The rubber mat is folded at one corner.",
  tl="Nakatupi yung floor mat{loc} | Nakaangat yung gilid ng doormat | Dumudulas yung mat // Nakaangat yung gilid ng floor mat{loc}, minsan nasasabit yung sapatos. | Dumudulas yung doormat sa entrance pag tinatapakan. | Nakatupi yung isang sulok ng rubber mat.",
  fil="Nakatupi ang floor mat{loc} | Nakaangat ang gilid ng doormat // Nakaangat ang gilid ng floor mat{loc} kaya minsan ay sumasabit ang sapatos. | Dumudulas ang doormat sa pasukan kapag tinatapakan.")
S(SF, C, STAIRS, w=1.5,
  en="Loose stair handrail{loc} | Handrail wobbles | Railing is shaking // The handrail{loc} wobbles a lot when you hold it going down. | A section of the railing is loose, the bolts at the bottom are missing. | The stair rail shakes when people lean on it, it feels unsafe.",
  tl="Maluwag yung handrail{loc} | Umuuga yung hawakan sa hagdan | Gumagalaw yung railing // Sobrang uga ng handrail{loc} pag kumakapit ka pababa. | May parte ng railing na maluwag, nawawala yung mga bolt sa baba. | Gumagalaw yung railing ng hagdan pag sinasandalan, parang hindi safe.",
  fil="Maluwag ang hawakan ng hagdan{loc} | Umuuga ang railing // Malakas umuga ang hawakan{loc} kapag kumakapit pababa. | May bahagi ng railing na maluwag dahil nawawala ang mga bolt sa ibaba.")
S(SF, C, HALL + CR + STAIRS, w=1.5,
  en="Slippery floor{loc} | Wet floor with no sign | Floor is very slippery // The floor{loc} is wet and very slippery, there's no wet floor sign. | Water keeps collecting on the floor and people almost slipped twice today. | The newly mopped floor is slippery and there's no warning sign.",
  tl="Madulas yung sahig{loc} | Basa yung sahig, walang sign | Sobrang dulas ng floor // Basa at sobrang dulas ng sahig{loc}, walang wet floor sign. | Laging may naiipong tubig sa sahig, dalawang beses na may muntik madulas ngayon. | Bagong mop yung sahig at madulas, walang babala.",
  fil="Madulas ang sahig{loc} | Basa ang sahig at walang babala // Basa at napakadulas ng sahig{loc} at walang karatulang nagbababala. | Laging may naiipong tubig sa sahig at dalawang beses nang may muntik madulas ngayong araw.")
S(SF, C, HALL + STAIRS,
  en="Fire exit blocked{loc} | Emergency exit blocked by chairs | Boxes blocking the exit // The fire exit{loc} is blocked by stacked chairs and boxes. | Old furniture is piled in front of the emergency exit, you can't open the door fully. | The exit path is blocked by stored tables.",
  tl="Harang yung fire exit{loc} | May nakaharang na upuan sa emergency exit | Daming box sa exit // May nakaharang na mga upuan at box sa fire exit{loc}. | May tambak na lumang furniture sa harap ng emergency exit, di mabuksan nang buo yung pinto. | Harang yung daanan papuntang exit dahil sa mga nakatambak na mesa.",
  fil="Nakaharang ang fire exit{loc} | May nakaharang sa emergency exit // Nakaharang ang mga nakasalansan na upuan at kahon sa fire exit{loc}. | May nakatambak na lumang kasangkapan sa harap ng emergency exit kaya hindi mabuksan nang buo ang pinto.")
S(SF, C, HALL + STAIRS + ROOMS,
  en="Missing fire extinguisher{loc} | Fire extinguisher gone | No extinguisher on the floor // The fire extinguisher{loc} is missing, only the empty bracket is left. | There's no fire extinguisher anywhere near {place}. | Someone took the fire extinguisher and it hasn't been replaced.",
  tl="Nawawala yung fire extinguisher{loc} | Wala na yung extinguisher | Walang fire extinguisher sa floor // Nawawala yung fire extinguisher{loc}, bracket na lang natira. | Walang fire extinguisher kahit saan malapit sa {place}. | May kumuha ng fire extinguisher at hindi pa napapalitan.",
  fil="Nawawala ang fire extinguisher{loc} | Walang fire extinguisher // Nawawala ang fire extinguisher{loc} at ang lalagyan na lamang ang natira. | Walang fire extinguisher saanman malapit sa {place}.")
S(SF, C, STAIRS,
  en="Stair edges need repair{loc} | Worn and loose stair nosing | Stair steps slippery at the edges // The anti-slip strips on the steps{loc} are worn off and the edges are slippery. | The metal nosing on one step is loose and sticks up a bit. | The edges of the steps are smooth and people slip when it rains.",
  tl="Pakiayos yung gilid ng baitang{loc} | Upod at maluwag yung stair nosing | Madulas yung dulo ng steps // Upod na yung anti-slip strips sa mga baitang{loc}, madulas na yung gilid. | Maluwag yung bakal sa dulo ng isang baitang, medyo nakaangat. | Makinis na yung gilid ng steps, nadudulas yung mga tao pag umuulan.",
  fil="Kailangang ayusin ang gilid ng mga baitang{loc} | Upod at maluwag ang gilid ng baitang // Upod na ang mga anti-slip sa mga baitang{loc} kaya madulas na ang mga gilid. | Maluwag ang bakal sa gilid ng isang baitang at bahagyang nakaangat.")
S(SF, C, ROOMS + HALL + STAIRS,
  en="Bees or wasps nesting nearby{loc} | Beehive or wasp nest | Bees flying inside // There's a wasp nest right outside the window of {place} and some come inside. | A beehive is growing near the window{loc}, students are scared to open it. | Bees keep flying in through the vents.",
  tl="May pugad ng bubuyog o putakti{loc} | May beehive malapit | Pumapasok yung bubuyog // May bahay ng putakti sa labas ng bintana ng {place}, may pumapasok sa loob. | Lumalaki yung beehive malapit sa bintana{loc}, takot na buksan ng students. | Laging may pumapasok na bubuyog sa vents.",
  fil="May pugad ng putakti o bubuyog{loc} | May bahay-pukyutan sa malapit // May pugad ng putakti sa labas ng bintana ng {place} at may pumapasok sa loob. | Lumalaki ang bahay-pukyutan malapit sa bintana{loc} kaya takot nang buksan ito.")
S(SF, C, HALL + STAIRS,
  en="Emergency lights not working{loc} | No emergency lights during brownout | Emergency lamp dead // During the brownout the emergency lights{loc} didn't turn on, it was completely dark. | The emergency lamp{loc} doesn't work when we press the test button. | Emergency lights are dead, people had to use phones to find the stairs.",
  tl="Ayaw gumana ng emergency lights{loc} | Walang emergency light nung brownout | Patay yung emergency lamp // Nung nag-brownout hindi bumukas yung emergency lights{loc}, sobrang dilim. | Ayaw gumana nung emergency lamp{loc} pag pinindot yung test button. | Patay yung emergency lights, nag-phone flashlight yung mga tao para mahanap yung hagdan.",
  fil="Hindi gumagana ang emergency lights{loc} | Walang emergency light noong brownout // Noong nagka-brownout ay hindi bumukas ang emergency lights{loc} kaya napakadilim. | Hindi gumagana ang emergency lamp{loc} kapag pinipindot ang test button.")
S(SF, X, STAIRS, w=1.2,
  en="Broken stair step{loc} | Step is cracked and loose | Missing part of a step // One of the steps{loc} is cracked and a piece of it is loose, it moves when you step on it. | Part of a step broke off{loc} and there's a gap people can fall into. | The concrete edge of a step crumbled, someone almost fell this morning.",
  tl="Sira yung baitang{loc} | Basag at maluwag yung step | May kulang na parte yung baitang // May basag na baitang{loc}, gumagalaw pag tinatapakan. | Natanggal yung parte ng baitang{loc}, may butas na pwedeng kahulugan. | Gumuho yung gilid ng semento ng baitang, may muntik nang mahulog kanina.",
  fil="Sira ang baitang{loc} | Basag at maluwag ang baitang // May basag na baitang{loc} na gumagalaw kapag tinatapakan. | Natanggal ang bahagi ng baitang{loc} at may puwang na maaaring kahulugan.")
S(SF, X, STAIRS + HALL + CR, w=1.2,
  en="Student slipped and got hurt{loc} | Someone fell on the wet floor | Injury from slippery floor // A student slipped on the wet floor{loc} and hurt her ankle, she couldn't walk. | Someone fell down a few steps because they were wet, he was brought to the clinic. | Two people already slipped here today, one hit his head.",
  tl="May nadulas at nasaktan{loc} | May nahulog dahil basa yung sahig | Na-injure dahil madulas // May student na nadulas sa basang sahig{loc}, napilay yung paa, di makalakad. | May nahulog sa ilang baitang kasi basa, dinala sa clinic. | Dalawa na yung nadulas dito ngayon, yung isa tumama ulo.",
  fil="May nadulas at nasaktan{loc} | May nahulog dahil basa ang sahig // May estudyanteng nadulas sa basang sahig{loc} at napilay ang paa kaya hindi makalakad. | Dalawa na ang nadulas dito ngayong araw at ang isa ay tumama ang ulo.")
S(SF, X, HALL + ROOMS,
  en="Fire alarm system not working{loc} | Fire alarm or smoke detector dead | Alarm didn't go off // The fire alarm{loc} didn't sound at all during the fire drill. | The smoke detector in {place} doesn't respond to the test button and the light is off. | When there was smoke from the pantry, the alarm didn't go off.",
  tl="Sira yung fire alarm system{loc} | Patay yung fire alarm o smoke detector | Hindi tumunog yung alarm // Hindi tumunog yung fire alarm{loc} nung fire drill. | Walang response yung smoke detector sa {place} pag pinindot yung test, patay yung ilaw. | Nung may usok galing sa pantry, hindi tumunog yung alarm.",
  fil="Sira ang fire alarm{loc} | Hindi gumagana ang alarma sa sunog // Hindi tumunog ang fire alarm{loc} noong fire drill. | Hindi tumutugon ang smoke detector sa {place} kapag pinipindot ang test button.")
S(SF, X, ROOMS + HALL + CR,
  en="Snake inside the building{loc} | There's a snake | Snake spotted near the door{loc} // A snake was seen inside {place}, everyone moved out and nobody can find where it went. | There's a snake{loc} under the cabinet, about a meter long. | Students saw a snake near the door and ran out.",
  tl="May ahas sa loob{loc} | May ahas | May nakitang ahas malapit sa pinto{loc} // May nakitang ahas sa loob ng {place}, lumabas lahat at di na makita kung saan napunta. | May ahas{loc} sa ilalim ng cabinet, mga isang metro. | May nakitang ahas yung mga student malapit sa pinto, nagtakbuhan.",
  fil="May ahas sa loob{loc} | May nakitang ahas // May nakitang ahas sa loob ng {place} kaya lumabas ang lahat at hindi na makita kung saan ito napunta. | May ahas{loc} sa ilalim ng kabinet na halos isang metro ang haba.")
S(SF, X, HALL + STAIRS,
  en="Fire exit locked with chain{loc} | Emergency exit padlocked | Exit door chained shut // The fire exit door{loc} is locked with a chain and padlock, nobody can get out that way. | The emergency exit is padlocked from the outside. | We tried the fire exit and it's chained shut, in a fire there's only one way out.",
  tl="Naka-kadena yung fire exit{loc} | Naka-padlock yung emergency exit | Nakakandado yung exit // Naka-kadena at padlock yung pinto ng fire exit{loc}, walang makakalabas dun. | Naka-padlock yung emergency exit mula sa labas. | Sinubukan namin yung fire exit, naka-kadena, iisa lang daanan pag may sunog.",
  fil="Nakakadena ang fire exit{loc} | Nakakandado ang emergency exit // Nakakadena at nakakandado ang pinto ng fire exit{loc} kaya walang makakalabas doon. | Nakakandado mula sa labas ang emergency exit.")
S(SF, X, STAIRS,
  en="Handrail came off{loc} | Missing section of the railing | Railing fell off, someone almost fell // A whole section of the handrail{loc} came off and is lying on the steps. | Part of the railing is gone and there's an open drop on the side. | The rail broke when a student leaned on it, he almost fell over the side.",
  tl="Natanggal yung handrail{loc} | Kulang na parte ng railing | Natanggal yung railing, may muntik mahulog // Natanggal yung buong parte ng handrail{loc}, nasa baitang na lang. | Wala na yung parte ng railing, may bukas na bangin sa gilid. | Nabali yung railing nung sumandal yung student, muntik siyang mahulog sa gilid.",
  fil="Natanggal ang hawakan ng hagdan{loc} | Kulang ang bahagi ng railing // Natanggal ang isang buong bahagi ng hawakan{loc} at nakalapag na lamang sa baitang. | Nabali ang railing nang sumandal ang isang estudyante at muntik na siyang mahulog.")
S(SF, X, ["Faculty Rooms"], w=0.6,
  en="Gas smell in the pantry{loc} | LPG leak | Strong gas smell // There's a strong gas smell in the pantry of {place}, we think the LPG tank is leaking. | The smell of gas{loc} is getting stronger, we turned everything off and went out. | The LPG hose near the stove looks cracked and it smells like gas.",
  tl="Amoy gas sa pantry{loc} | May leak yung LPG | Malakas amoy gas // Sobrang amoy gas sa pantry ng {place}, baka may leak yung LPG. | Lumalakas yung amoy gas{loc}, pinatay namin lahat at lumabas kami. | Parang may bitak yung hose ng LPG malapit sa stove, amoy gas.",
  fil="Amoy gas sa pantry{loc} | May tagas ang LPG // Malakas ang amoy ng gas sa pantry ng {place} at maaaring may tagas ang tangke ng LPG. | Lumalakas ang amoy ng gas{loc} kaya pinatay namin ang lahat at lumabas kami.")
S(SF, X, INDOOR + STAIRS, w=0.6,
  en="Small fire in the trash bin{loc} | Smoke from a trash can | Something is burning // A trash bin{loc} caught fire, probably from a cigarette, and there's smoke in the area. | Smoke is coming from the garbage can in {place}, we poured water but it's still smoking. | There was a small fire near the bins and the smoke alarm didn't go off.",
  tl="May sunog sa basurahan{loc} | May usok sa trash can | May nasusunog // Nagliyab yung basurahan{loc}, baka dahil sa sigarilyo, mausok yung area. | May usok galing sa basurahan sa {place}, binuhusan na ng tubig pero umuusok pa. | May maliit na sunog malapit sa basurahan at hindi tumunog yung smoke alarm.",
  fil="May sunog sa basurahan{loc} | May usok mula sa basurahan // Nagliyab ang basurahan{loc}, marahil dahil sa sigarilyo, at mausok ang lugar. | May usok mula sa basurahan sa {place} at binuhusan na ng tubig ngunit umuusok pa rin.")
S(SF, X, STAIRS,
  en="Stampede on the stairs{loc} | People pushed and fell on the stairs | Dangerous crowding on the stairs // During dismissal the stairs{loc} got so crowded that people were pushed and a few fell down the steps. | Students got trampled on the stairs when everyone rushed down at the same time, one was crying in pain. | It's dangerously crowded on the stairs after classes, someone tripped and others stepped on him.",
  tl="Nagkagulo sa hagdan{loc} | May naitulak at nahulog sa hagdan | Delikadong siksikan sa hagdan // Pag-uwian sobrang siksikan sa hagdan{loc}, may naitulak at ilang nahulog sa baitang. | May mga natapakan sa hagdan nung sabay-sabay bumaba lahat, may umiiyak sa sakit. | Delikado yung siksikan sa hagdan after class, may nadapa tapos natapakan pa ng iba.",
  fil="Nagkagulo sa hagdan{loc} | May naitulak at nahulog sa hagdan // Sa oras ng uwian ay napakasikip sa hagdan{loc} kaya may naitulak at ilang nahulog sa mga baitang. | May mga natapakan sa hagdan nang sabay-sabay na bumaba ang lahat at may umiiyak sa sakit.")
S(SF, X, HALL + CR,
  en="Open hole in the walkway{loc} | Uncovered drain or manhole | Missing drain cover // The cover of the drain pit{loc} is missing and there's a deep open hole in the walkway. | Someone took the metal grate off the floor drain, a student's leg went in and got scraped. | There's an open manhole with no barrier and it's very dark there at night.",
  tl="May bukas na butas sa daanan{loc} | Walang takip yung drain o manhole | Nawawala yung takip ng drain // Nawawala yung takip ng drain pit{loc}, may malalim na butas sa daanan. | May kumuha ng bakal na takip ng floor drain, nahulog yung paa ng student at nagasgas. | May bukas na manhole na walang harang, sobrang dilim pa doon pag gabi.",
  fil="May bukas na butas sa daanan{loc} | Walang takip ang drain o manhole // Nawawala ang takip ng drain{loc} kaya may malalim na butas sa daanan. | May kumuha ng bakal na takip ng floor drain at nahulog ang paa ng isang estudyante.")
S(SF, X, INDOOR + CR,
  en="Fumes from cleaning chemicals{loc} | Chemical spill | Toxic fumes in the area // Someone mixed cleaning chemicals{loc} and the fumes are making people lightheaded and cough. | There's a chemical spill on the floor of {place} and the smell is burning our eyes. | A sharp smell like bleach filled the area, two people vomited and everyone was told to go out.",
  tl="Usok ng kemikal na panlinis{loc} | May natapong kemikal | Nakakalasong usok sa area // May naghalo ng panlinis{loc} at nahihilo at inuubo na yung mga tao sa usok. | May natapong kemikal sa sahig ng {place}, mahapdi sa mata yung amoy. | Napuno ng amoy na parang bleach yung area, dalawang nagsuka at pinalabas kami.",
  fil="Usok mula sa kemikal na panlinis{loc} | May natapong kemikal // May naghalo ng mga panlinis{loc} at nahihilo at inuubo na ang mga tao dahil sa usok. | May natapong kemikal sa sahig ng {place} at mahapdi sa mata ang amoy.")

# Accessibility Concern: anything blocking wheelchair or mobility access.
S(AX, M, HALL + ROOMS,
  en="Braille sign problem{loc} | Room signs not readable by touch | Missing or worn braille signs // The braille plate on the room sign{loc} is missing. | The tactile signs in {place} are worn and hard to read by touch. | Some room signs don't have braille, which makes it hard for blind students.",
  tl="Problema sa braille sign{loc} | Di mabasa sa hawak yung room signs | Kulang o upod na braille signs // Nawawala yung braille plate sa room sign{loc}. | Upod na yung tactile signs sa {place}, hirap basahin sa hawak. | Walang braille yung ibang room signs, mahirap para sa mga bulag na students.",
  fil="Problema sa braille ng karatula{loc} | Upod o nawawalang braille // Nawawala ang braille sa karatula ng silid{loc}. | Upod na ang mga tactile sign sa {place} kaya mahirap basahin sa pamamagitan ng paghawak.")
S(AX, M, HALL + CR,
  en="PWD sign problem{loc} | Accessibility signs need fixing | Missing or faded PWD sign // The PWD sign{loc} is faded and hard to see. | The sign pointing to the ramp is missing so visitors don't know where to go. | The accessible CR sign fell off the door.",
  tl="Problema sa PWD sign{loc} | Pakiayos yung mga accessibility sign | Kupas o nawawalang PWD sign // Kupas na yung PWD sign{loc}, hirap makita. | Nawawala yung sign papuntang ramp kaya di alam ng mga bisita kung saan dadaan. | Natanggal sa pinto yung sign ng PWD CR.",
  fil="Problema sa PWD sign{loc} | Kupas o nawawalang karatula para sa PWD // Kupas na ang PWD sign{loc} kaya mahirap makita. | Nawawala ang karatulang tumuturo sa rampa kaya hindi alam ng mga bisita kung saan dadaan.")
S(AX, C, HALL, w=1.5,
  en="Ramp blocked{loc} | Wheelchair ramp blocked by boxes | Ramp used as storage // The wheelchair ramp{loc} is blocked by boxes and stacked chairs. | Someone parked carts on the ramp, a student in a wheelchair couldn't get through. | The ramp is always used for storage so it can't be used.",
  tl="Harang yung ramp{loc} | May nakaharang na box sa ramp | Ginagawang storage yung ramp // May nakaharang na mga box at upuan sa wheelchair ramp{loc}. | May nag-park ng cart sa ramp, di nakadaan yung student na naka-wheelchair. | Laging tambakan yung ramp kaya di magamit.",
  fil="Nakaharang ang rampa{loc} | May nakaharang na kahon sa rampa // May nakaharang na mga kahon at upuan sa rampa para sa wheelchair{loc}. | May nakaparadang kariton sa rampa kaya hindi nakadaan ang estudyanteng naka-wheelchair.")
S(AX, C, HALL,
  en="Ramp is hard to use{loc} | Ramp not wheelchair friendly | Problem with the ramp // The ramp{loc} is too steep for a wheelchair user to go up without help. | There's no handrail along the ramp, people on crutches struggle. | The ramp surface is uneven and the wheelchair keeps getting stuck.",
  tl="Hirap gamitin yung ramp{loc} | Hindi wheelchair friendly yung ramp | May problema yung ramp // Sobrang tarik ng ramp{loc}, di kaya ng naka-wheelchair umakyat nang walang tulong. | Walang hawakan sa gilid ng ramp, hirap yung mga naka-saklay. | Hindi pantay yung ramp, laging naiipit yung wheelchair.",
  fil="Mahirap gamitin ang rampa{loc} | May problema ang rampa // Masyadong matarik ang rampa{loc} para sa naka-wheelchair na umakyat nang walang tulong. | Walang hawakan sa gilid ng rampa kaya nahihirapan ang mga naka-saklay.")
S(AX, C, HALL, w=1.5,
  en="Elevator not working{loc} | Elevator out of order | Lift broken again // The elevator{loc} has been out of order for three days, students in wheelchairs can't get to the 2nd floor. | The lift doesn't respond when you press the button. | The elevator is broken again and my classmate on crutches has to climb the stairs.",
  tl="Sira yung elevator{loc} | Out of order yung elevator | Sira na naman yung lift // Tatlong araw nang sira yung elevator{loc}, di makaakyat sa 2nd floor yung mga naka-wheelchair. | Ayaw gumana ng lift pag pinindot yung button. | Sira na naman yung elevator, umaakyat pa ng hagdan yung classmate kong naka-saklay.",
  fil="Sira ang elevator{loc} | Hindi gumagana ang elevator // Tatlong araw nang sira ang elevator{loc} kaya hindi makaakyat sa ikalawang palapag ang mga naka-wheelchair. | Hindi gumagana ang elevator kapag pinindot ang buton.")
S(AX, C, CR,
  en="PWD cubicle not usable{loc} | Accessible toilet problem | No proper PWD stall // There's no accessible stall{loc}, the cubicles are too small for a wheelchair. | The grab bar in the PWD cubicle is broken and hanging. | The PWD toilet is locked and used as a storage room.",
  tl="Di magamit yung PWD cubicle{loc} | Problema sa PWD toilet | Walang maayos na PWD stall // Walang accessible na cubicle{loc}, masyadong maliit para sa wheelchair. | Sira at nakalaylay yung grab bar sa PWD cubicle. | Naka-lock yung PWD toilet at ginagawang bodega.",
  fil="Hindi magamit ang cubicle para sa PWD{loc} | Problema sa palikuran para sa PWD // Walang cubicle{loc} na kasya ang wheelchair. | Sira at nakabitin na ang hawakan sa cubicle para sa PWD.")
S(AX, C, ROOMS + CR,
  en="Entrance not wheelchair accessible{loc} | Wheelchair can't get through the door | Door hard to use for wheelchair users // The doorway of {place} is too narrow for a wheelchair to pass. | The door{loc} is so heavy that a student in a wheelchair can't open it alone. | There's a high step at the entrance with no ramp.",
  tl="Hindi accessible yung pasukan para sa wheelchair{loc} | Di makadaan yung wheelchair sa pinto | Hirap sa pinto yung naka-wheelchair // Masyadong makitid yung pinto ng {place} para sa wheelchair. | Sobrang bigat ng pinto{loc}, di kaya buksan mag-isa ng naka-wheelchair. | May mataas na step sa pasukan at walang ramp.",
  fil="Hindi madaanan ng wheelchair ang pasukan{loc} | Mahirap sa pinto ang naka-wheelchair // Masyadong makitid ang pinto ng {place} para madaanan ng wheelchair. | Napakabigat ng pinto{loc} kaya hindi ito mabuksan nang mag-isa ng naka-wheelchair.")
S(AX, C, CLASS,
  en="Class on 2nd floor, no way up for wheelchair | Student can't reach the classroom | No accessible route to our room // Our class is on the 2nd floor and our classmate in a wheelchair can't get up there. | A student on crutches has to climb the stairs every day to reach our room. | There's no ramp or working lift to reach our classroom upstairs.",
  tl="Nasa 2nd floor yung klase, di makaakyat yung naka-wheelchair | Di makarating sa room yung student | Walang accessible na daan papunta sa room // Nasa 2nd floor yung klase namin, di makaakyat yung classmate naming naka-wheelchair. | Umaakyat araw-araw ng hagdan yung student na naka-saklay para makarating sa room namin. | Walang ramp o gumaganang lift papunta sa classroom namin sa taas.",
  fil="Nasa ikalawang palapag ang klase at hindi makaakyat ang naka-wheelchair | Walang madaanan ang naka-wheelchair // Nasa ikalawang palapag ang aming klase at hindi makaakyat ang kaklase naming naka-wheelchair. | Araw-araw umaakyat ng hagdan ang estudyanteng naka-saklay para makarating sa aming silid.")
S(AX, X, HALL,
  en="Elevator stuck with someone inside{loc} | Student trapped in the elevator | Lift stopped between floors // The elevator{loc} stopped between floors with a student in a wheelchair inside. | Someone is trapped in the lift and the alarm button doesn't work. | The elevator got stuck with two people inside for over twenty minutes.",
  tl="Na-stuck yung elevator, may tao sa loob{loc} | May na-trap sa elevator | Huminto yung lift sa pagitan ng floors // Huminto yung elevator{loc} sa pagitan ng floors, may student na naka-wheelchair sa loob. | May na-trap sa lift at hindi gumagana yung alarm button. | Na-stuck yung elevator na may dalawang tao sa loob nang mahigit twenty minutes.",
  fil="Naipit ang elevator at may tao sa loob{loc} | May nakulong sa elevator // Huminto ang elevator{loc} sa pagitan ng mga palapag at may estudyanteng naka-wheelchair sa loob. | May nakulong sa elevator at hindi gumagana ang alarm button.")
S(AX, X, HALL,
  en="Ramp collapsed{loc} | Wheelchair user fell on the broken ramp | Ramp edge broken off // Part of the ramp{loc} collapsed and a student in a wheelchair tipped over. | The edge of the ramp broke off and a wheelchair wheel went over it, the student got hurt. | The ramp is cracked in half and nobody in a wheelchair can use it safely.",
  tl="Gumuho yung ramp{loc} | Natumba yung naka-wheelchair sa sirang ramp | Nabasag yung gilid ng ramp // Gumuho yung parte ng ramp{loc}, natumba yung student na naka-wheelchair. | Nabasag yung gilid ng ramp at nahulog yung gulong ng wheelchair, nasaktan yung student. | Nahati yung ramp, wala nang naka-wheelchair na makagamit nang ligtas.",
  fil="Gumuho ang rampa{loc} | Natumba ang naka-wheelchair sa sirang rampa // Gumuho ang bahagi ng rampa{loc} at natumba ang estudyanteng naka-wheelchair. | Nabasag ang gilid ng rampa at nahulog ang gulong ng wheelchair kaya nasaktan ang estudyante.")
S(AX, X, HALL + STAIRS,
  en="Wheelchair user stuck upstairs during evacuation | No way down for a wheelchair in an emergency | PWD student trapped on the 2nd floor // During the fire drill the elevator was turned off and a student in a wheelchair was left on the 2nd floor with no way down. | When the alarm went off, nobody could bring our classmate in a wheelchair down the stairs, there's no evacuation chair. | In an emergency the wheelchair users upstairs are stuck, the only way down is the stairs.",
  tl="Na-stuck sa taas yung naka-wheelchair nung evacuation | Walang paraan pababa ang naka-wheelchair pag emergency | Naiwan sa 2nd floor yung PWD student // Nung fire drill pinatay yung elevator at naiwan sa 2nd floor yung student na naka-wheelchair, walang mababaan. | Nung tumunog yung alarm walang makapagbaba sa classmate naming naka-wheelchair, walang evacuation chair. | Pag may emergency, stuck yung mga naka-wheelchair sa taas, hagdan lang ang daan pababa.",
  fil="Naiwan sa itaas ang naka-wheelchair noong paglikas | Walang paraan pababa ang naka-wheelchair kapag may emerhensiya // Noong fire drill ay pinatay ang elevator kaya naiwan sa ikalawang palapag ang estudyanteng naka-wheelchair. | Nang tumunog ang alarma ay walang makapagbaba sa kaklase naming naka-wheelchair dahil walang evacuation chair.")
S(AX, X, HALL + STAIRS,
  en="Blind student fell{loc} | No tactile warning before the steps | Visually impaired student injured // A blind student fell{loc} because there's no tactile strip or warning before the first step. | The guide path for visually impaired students ends right at the stairs, a student tripped and hurt his knee. | A student with low vision walked into the open stair edge and fell, there's no railing or marking there.",
  tl="Nahulog yung bulag na student{loc} | Walang tactile warning bago ang hagdan | Nasaktan yung visually impaired na student // Nahulog yung bulag na student{loc} kasi walang tactile strip o babala bago yung unang baitang. | Hanggang hagdan lang yung guide path para sa visually impaired, natapilok yung student at nasaktan yung tuhod. | Yung student na malabo ang mata dumiretso sa gilid ng hagdan at nahulog, walang railing o marka doon.",
  fil="Nahulog ang bulag na estudyante{loc} | Walang babala bago ang hagdan para sa may kapansanan sa paningin // Nahulog ang isang bulag na estudyante{loc} dahil walang tactile strip o babala bago ang unang baitang. | Nagtatapos mismo sa hagdan ang guide path para sa may kapansanan sa paningin kaya natapilok at nasaktan ang estudyante.")

# Other: not a building or equipment problem.
S(OT, M, ROOMS + HALL, w=1.5,
  en="Slow Wi-Fi{loc} | Weak wifi signal | Internet keeps disconnecting // The Wi-Fi in {place} is very slow, pages barely load. | The wifi signal{loc} is weak, it drops every few minutes. | Can't connect to the school wifi from the back of the room, it works near the door.",
  tl="Mabagal yung wifi{loc} | Mahina yung signal ng wifi | Laging nadi-disconnect yung internet // Sobrang bagal ng wifi sa {place}, halos di mag-load. | Mahina yung wifi signal{loc}, nawawala every few minutes. | Di maka-connect sa school wifi sa likod ng room, sa may pinto lang may signal.",
  fil="Mabagal ang wifi{loc} | Mahina ang signal ng wifi // Napakabagal ng wifi sa {place} at halos hindi mag-load ang mga pahina. | Mahina ang signal ng wifi{loc} at nawawala kada ilang minuto.")
S(OT, M, ALL,
  en="Item left behind{loc} | Lost and found | Someone left their things{loc} // Someone left a blue umbrella in {place}, I gave it to the guard. | A tumbler and a jacket were left{loc} after the last class. | There's a bag left on a chair since this morning, nobody came back for it.",
  tl="May naiwang gamit{loc} | Lost and found po | May nakalimutang gamit{loc} // May naiwang asul na payong sa {place}, binigay ko sa guard. | May naiwang tumbler at jacket{loc} pagkatapos ng huling klase. | May bag na naiwan sa upuan since kaninang umaga, walang bumalik.",
  fil="May naiwang gamit{loc} | May nakalimutang gamit // May naiwang asul na payong sa {place} at ibinigay ko ito sa guwardiya. | May naiwang bag sa upuan{loc} mula pa kaninang umaga at walang bumalik para kunin ito.")
S(OT, M, HALL + ROOMS,
  en="Room sign problem{loc} | Wrong or missing room sign | Confusing signs // The room number sign{loc} is wrong, it says a different number than the schedule. | The sign on the door fell off so people keep going to the wrong room. | The directional signs on this floor are confusing for visitors.",
  tl="Problema sa room sign{loc} | Mali o nawawalang sign ng room | Nakakalitong signs // Mali yung room number sign{loc}, iba sa nakalagay sa schedule. | Natanggal yung sign sa pinto kaya laging naliligaw yung mga tao. | Nakakalito yung mga direction signs sa floor na ito para sa mga bisita.",
  fil="Problema sa karatula ng silid{loc} | Mali o nawawalang karatula // Mali ang numero sa karatula ng silid{loc} at iba ito sa nakasulat sa iskedyul. | Natanggal ang karatula sa pinto kaya laging naliligaw ang mga tao.")
S(OT, M, HALL,
  en="Old posters on the bulletin board{loc} | Messy bulletin board | Outdated announcements // The bulletin board{loc} is full of old posters from last semester. | Announcements on the board are outdated and covering the new ones. | The bulletin board is messy, nobody can find the current schedules.",
  tl="Luma na yung posters sa bulletin board{loc} | Magulo yung bulletin board | Outdated na announcements // Puno ng lumang posters galing last sem yung bulletin board{loc}. | Luma na yung mga announcement sa board, natatakpan yung mga bago. | Magulo yung bulletin board, di mahanap yung current schedule.",
  fil="Luma na ang mga poster sa bulletin board{loc} | Magulo ang bulletin board // Puno ng mga lumang poster mula noong nakaraang semestre ang bulletin board{loc}. | Luma na ang mga anunsyo sa board at natatakpan ang mga bago.")
S(OT, M, HALL + OFFICES,
  en="Water dispenser empty{loc} | No drinking water in the dispenser | Water gallon needs replacing // The water dispenser{loc} has been empty since yesterday. | The gallon on the dispenser in {place} is empty, please replace it. | There are no cups beside the water dispenser and the gallon is almost empty.",
  tl="Ubos yung tubig sa dispenser{loc} | Walang tubig sa water dispenser | Palitan na yung galon // Walang laman yung water dispenser{loc} since kahapon. | Ubos na yung galon sa dispenser sa {place}, pakipalitan po. | Walang cups sa tabi ng water dispenser at malapit nang maubos yung galon.",
  fil="Ubos ang tubig sa dispenser{loc} | Walang inuming tubig // Walang laman ang water dispenser{loc} mula pa kahapon. | Ubos na ang galon sa dispenser sa {place}, pakipalitan po.")
S(OT, C, ROOMS + HALL,
  en="No Wi-Fi for days{loc} | Internet is down | School wifi not working // There's been no Wi-Fi in {place} since Monday and we have online quizzes. | The internet{loc} is completely down, nobody can submit their work on the LMS. | The access point light is off and no one can connect.",
  tl="Ilang araw nang walang wifi{loc} | Down yung internet | Ayaw gumana ng school wifi // Walang wifi sa {place} since Monday, may online quiz pa naman kami. | Down talaga yung internet{loc}, walang makapag-submit sa LMS. | Patay yung ilaw ng access point, walang maka-connect.",
  fil="Ilang araw nang walang wifi{loc} | Walang internet // Walang wifi sa {place} mula pa noong Lunes at may online na pagsusulit kami. | Tuluyang walang internet{loc} kaya walang makapagpasa sa LMS.")
S(OT, C, CLASS + OFFICES,
  en="Loud construction noise{loc} | Drilling next door during class | Noise from renovation // The construction noise outside {place} is so loud we can't hear the lecture. | Workers are drilling next door{loc} during class hours. | The renovation on the other side of the wall has been noisy all week.",
  tl="Sobrang ingay ng construction{loc} | May nagda-drill habang may klase | Maingay dahil sa renovation // Sobrang ingay ng construction sa labas ng {place}, di marinig yung lecture. | May nagda-drill sa katabi{loc} habang class hours. | Buong linggo nang maingay yung renovation sa kabilang pader.",
  fil="Napakaingay ng konstruksiyon{loc} | May nagbabarena habang may klase // Napakaingay ng konstruksiyon sa labas ng {place} kaya hindi marinig ang lektyur. | May nagbabarena sa katabing silid{loc} habang oras ng klase.")
S(OT, X, ALL,
  en="Medical emergency{loc} | Student needs a nurse ASAP | Need medical help{loc} // A student fainted in {place} and isn't responding well, please send the nurse. | Someone is having a seizure{loc}, we called the guard but please send medical help. | A classmate collapsed and is having trouble breathing.",
  tl="Medical emergency po{loc} | Kailangan ng nurse ASAP | Pakipadala ng medical help{loc} // May student na nahimatay sa {place}, hindi masyadong nagre-respond, pakipadala po ng nurse. | May nagse-seizure{loc}, tinawag na namin guard pero pakipadala po ng medical help. | Bumagsak yung classmate namin at nahihirapang huminga.",
  fil="Medikal na emerhensiya{loc} | Kailangan ng nars // May estudyanteng nahimatay sa {place} at hindi gaanong tumutugon, pakipadala po ang nars. | May inaatake ng seizure{loc}, tinawag na namin ang guwardiya ngunit kailangan ng tulong medikal.")
S(OT, X, ALL,
  en="Stranger harassing students{loc} | Need security right away | Suspicious person following students{loc} // A man who isn't from the school is following female students around {place} and won't leave. | Someone from outside got in and is shouting at students{loc}, please send the guard. | There's a stranger hiding near the CR and taking photos of students, we're scared.",
  tl="May estrangherong nanggugulo sa students{loc} | Kailangan ng guard agad | May kahina-hinalang tao na sumusunod sa students{loc} // May lalaki na hindi taga-school na sinusundan yung mga babaeng student sa {place} at ayaw umalis. | May nakapasok na taga-labas at sinisigawan yung mga student{loc}, pakipadala po ng guard. | May estranghero na nagtatago malapit sa CR at kinukunan ng picture yung mga student, natatakot kami.",
  fil="May estrangherong nanggugulo sa mga estudyante{loc} | Kailangan ng guwardiya agad // May lalaking hindi taga-paaralan na sumusunod sa mga babaeng estudyante sa {place} at ayaw umalis. | May nakapasok na taga-labas at sinisigawan ang mga estudyante{loc}, pakipadala po ng guwardiya.")

# ---- end of scenarios ----


# ---------------------------------------------------------------------------------------------
def check_scenarios():
    for i, sc in enumerate(SCENARIOS):
        assert sc["category"] in CATEGORIES and sc["severity"] in SEVERITIES, f"scenario {i}: bad label"
        assert sc["zones"] and set(sc["zones"]) <= set(ZONES), f"scenario {i}: bad zones {sc['zones']}"
        for lang in LANGUAGES:
            titles, descriptions = sc["text"][lang]
            for text in titles + descriptions:
                assert text, f"scenario {i} ({lang}): empty title or description"
                text.format(loc="", place="x")   # raises on a typo such as {plac}
    for cat, (share, mix) in TARGETS.items():
        assert abs(sum(mix) - 1) < 1e-9, cat
        for sev, p in zip(SEVERITIES, mix):
            if p > 0:
                assert any(s["category"] == cat and s["severity"] == sev for s in SCENARIOS), f"no scenario for {cat} / {sev}"
    assert abs(sum(share for share, _ in TARGETS.values()) - 1) < 1e-9


def make_where(zone, rng):
    floor = rng.choice([1, 2])
    male = rng.random() < 0.5
    words = GENDER_WORDS[male]
    return {"zone": zone, "room": floor * 100 + rng.randint(1, 12), "f": ["1st", "2nd"][floor - 1],
            "ff": ["unang", "ikalawang"][floor - 1], "words": words}


def fill(text, lang, where, specific, rng):
    zone = where["zone"]
    generic = rng.choice(GENERIC[lang][zone])
    if not specific:
        return text.format(loc="", place=generic)
    words = where["words"]
    slots = {"room": where["room"], "f": where["f"], "ff": where["ff"], "gt": rng.choice(words["gt"]),
             "gf": rng.choice(words["gf"]), "g": rng.choice(words["g_en" if lang == "English" else "g_tl"])}
    choice = rng.choice(SPECIFIC[lang][zone])
    prep, phrase = choice if lang == "English" else ("sa", choice)
    phrase = phrase.format(**slots)
    if "{loc}" in text:
        return text.format(loc=f" {prep} {phrase}", place=generic)
    return text.format(loc="", place=phrase)


def capitalize(text):
    return text[:1].upper() + text[1:]


def add_typo(text, rng):
    words = list(re.finditer(r"[A-Za-z]{5,}", text))
    if not words:
        return text
    m = rng.choice(words)
    w, i = m.group(), rng.randrange(1, len(m.group()) - 1)
    kind = rng.randrange(3)
    if kind == 0:
        w = w[:i] + w[i + 1] + w[i] + w[i + 2:]   # swap two letters
    elif kind == 1:
        w = w[:i] + w[i + 1:]                     # drop a letter
    else:
        w = w[:i] + w[i] + w[i:]                  # double a letter
    return text[:m.start()] + w + text[m.end():]


def make_casual(text, lang, rng):
    for pattern, options in CASUAL[lang]:
        if rng.random() < 0.7:
            text = re.sub(pattern, rng.choice(options), text, flags=re.I)
    return text


def make_report(sc_index, lang, rng):
    sc = SCENARIOS[sc_index]
    titles, descriptions = sc["text"][lang]
    d_index = rng.randrange(len(descriptions))
    zones = sc["zones"]
    where = make_where(rng.choices(zones, [ZONE_WEIGHT[z] for z in zones])[0], rng)

    templates = {"title": rng.choice(titles), "description": descriptions[d_index]}
    target = None   # which of the two names the exact place, if any
    if rng.random() < P_MENTION_LOCATION:
        with_slot = [k for k, t in templates.items() if "{" in t]
        target = rng.choice(with_slot) if with_slot else None
    title = capitalize(fill(templates["title"], lang, where, target == "title", rng))
    description = capitalize(fill(templates["description"], lang, where, target == "description", rng))

    length = rng.choices(list(LENGTH_MIX), list(LENGTH_MIX.values()))[0]
    extras, neutral = [], []
    if length != "short":   # medium adds one sentence, long adds two; at most one of them is an impact sentence
        if rng.random() < (0.35 if length == "medium" else 0.5):
            extras.append(rng.choice(IMPACT[lang][sc["severity"]]))
        neutral = rng.sample(NEUTRAL[lang], (1 if length == "medium" else 2) - len(extras))
    description = " ".join([description] + extras + neutral)

    if rng.random() < P_VAGUE_TITLE:
        title = rng.choice(VAGUE_TITLES[lang])
        target = None if target == "title" else target
    if rng.random() < P_CASUAL[lang]:
        title, description = make_casual(title, lang, rng), make_casual(description, lang, rng)
    if rng.random() < P_TYPO:
        for _ in range(rng.choice([1, 2])):
            description = add_typo(description, rng)
    if rng.random() < P_LOWERCASE:
        title, description = title.lower(), description.lower()
    if description.endswith(".") and rng.random() < P_NO_FINAL_PERIOD:
        description = description[:-1]
    if rng.random() < P_TITLE_BANG:
        title += "!!"

    return {"title": title, "description": description, "zone": where["zone"], "category": sc["category"],
            "severity": sc["severity"], "language": lang, "group_key": (sc_index, lang, d_index),
            "_neutral": neutral, "_impact": bool(extras), "_located": target is not None}


def cell_quotas():
    quotas = {(cat, sev): round(N_ROWS * share * p)
              for cat, (share, mix) in TARGETS.items() for sev, p in zip(SEVERITIES, mix)}
    largest = max(quotas, key=quotas.get)
    quotas[largest] += N_ROWS - sum(quotas.values())
    return quotas


def generate(rng):
    by_cell = collections.defaultdict(list)
    for i, sc in enumerate(SCENARIOS):
        by_cell[(sc["category"], sc["severity"])].append(i)
    langs, lang_weights = list(LANGUAGES), list(LANGUAGES.values())

    rows, seen = [], set()
    for cell, quota in cell_quotas().items():
        pool = by_cell[cell]
        weights = [SCENARIOS[i]["w"] for i in pool]
        made = tries = 0
        while made < quota:
            tries += 1
            if tries > 50 * quota:
                raise RuntimeError(f"Could not make {quota} distinct reports for {cell}. Add scenarios or phrasings.")
            row = make_report(rng.choices(pool, weights)[0], rng.choices(langs, lang_weights)[0], rng)
            key = (row["title"].lower(), row["description"].lower())
            if key in seen:
                continue
            seen.add(key)
            rows.append(row)
            made += 1

    rng.shuffle(rows)
    group_ids = {}   # numbered by first appearance after the shuffle, so ids carry no label information
    for i, row in enumerate(rows, 1):
        row["report_id"] = f"R{i:04d}"
        row["group_id"] = group_ids.setdefault(row.pop("group_key"), f"G{len(group_ids) + 1:04d}")
    return rows


def check_rows(rows):
    n = len(rows)
    assert n == N_ROWS, n
    assert {r["category"] for r in rows} <= set(CATEGORIES)
    assert {r["severity"] for r in rows} <= set(SEVERITIES)
    assert {r["zone"] for r in rows} <= set(ZONES)
    assert len({(r["title"].lower(), r["description"].lower()) for r in rows}) == n, "repeated title + description"

    counts = {key: collections.Counter(r[key] for r in rows) for key in ["category", "severity", "language"]}
    severity_target = {sev: sum(share * mix[j] for share, mix in TARGETS.values()) for j, sev in enumerate(SEVERITIES)}
    targets = {"category": {c: s for c, (s, _) in TARGETS.items()}, "severity": severity_target, "language": LANGUAGES}
    for key, target in targets.items():
        for label, share in target.items():
            actual = counts[key][label] / n
            assert abs(actual - share) <= TOLERANCE, f"{key} {label}: {actual:.3f} vs target {share:.3f}"

    # A neutral sentence must not predict severity: its severity mix stays within 4 standard errors of the
    # overall mix. A leaking sentence, like the old "A large area is affected", fails by a wide margin.
    overall = counts["severity"]
    by_sentence = collections.defaultdict(collections.Counter)
    for r in rows:
        for sentence in r["_neutral"]:
            by_sentence[sentence][r["severity"]] += 1
    for sentence, c in by_sentence.items():
        m = sum(c.values())
        if m < 40:
            continue
        for sev in SEVERITIES:
            p = overall[sev] / n
            assert abs(c[sev] / m - p) <= 4 * math.sqrt(p * (1 - p) / m), f"neutral sentence predicts severity: {sentence!r}"
    return counts, targets


def print_summary(rows, counts, targets):
    n = len(rows)
    for key, target in targets.items():
        print(f"\n{key:32s} rows   share  target")
        for label, share in target.items():
            print(f"  {label:30s} {counts[key][label]:5d}  {counts[key][label] / n:5.1%}  {share:5.1%}")
    print("\nzone                             rows   share")
    for zone, k in collections.Counter(r["zone"] for r in rows).most_common():
        print(f"  {zone:30s} {k:5d}  {k / n:5.1%}")
    groups = collections.Counter(r["group_id"] for r in rows)
    print(f"\nscenarios: {len(SCENARIOS)} | description templates used (group_id): {len(groups)} | "
          f"largest group: {max(groups.values())} rows | rows with an impact sentence: "
          f"{sum(r['_impact'] for r in rows) / n:.0%} | rows naming the exact place: "
          f"{sum(r['_located'] for r in rows) / n:.0%}")


def main():
    check_scenarios()
    rows = generate(random.Random(SEED))
    counts, targets = check_rows(rows)
    fields = ["report_id", "group_id", "title", "description", "zone", "category", "severity", "language"]
    with open(OUT_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
    print_summary(rows, counts, targets)
    print(f"\nWrote {len(rows)} reports to {OUT_PATH.name}")


if __name__ == "__main__":
    main()
