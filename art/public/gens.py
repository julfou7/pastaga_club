"""The recipes. A person is a few numbers and words: age, build, face, clothes, attitude. Add one here, it is all it takes."""

FLEURS = ("fleurs", "#2c5a86", "#f6efe0", "#e9907c")

GENS = {
    # The regulars.
    "rene": dict(homme=1, age=70, poids=0.95, muscle=0.35, taille=0.42, peau="old_caucasian_male", teint="#fff1e8", yeux="blue", cheveux="short02",
                 couleur="#d2cfc8", couronne=1, moustache="#d8d3c8", lunettes=("#3a322c", None), sourire=0.8, sourcils="009",
                 traits={"stomach/stomach-pregnant-incr": 0.55, "nose/nose-volume-incr": 0.5, "head/head-round": 0.5, "ears/@ear-scale-incr": 0.4},
                 haut=dict(tissu=("rayures", "#f1ece0", "#27406b", 0.034), ease=0.016, droit=0.8), bas=dict(tissu="#9a8c69", length=0.93, ease=0.02),
                 chaussures=("shoes01", "#6d5038"), pose=dict(bras=("dos", "dos"), hanche=0.4, penche=-0.04, tete=(0.12, 0.05, 0))),
    "josette": dict(homme=0, age=68, poids=0.85, muscle=0.4, taille=0.36, peau="old_caucasian_female", teint="#ffe6d6", yeux="bluegreen",
                    cheveux="rehmanpolanski_hair_bun_brown", couleur="#d6d0c4", sourire=0.9, sourcils="003",
                    traits={"head/head-round": 0.6, "cheek/@cheek-volume-incr": 0.4},
                    haut=dict(tissu=FLEURS, sleeve=0.5, hem=-0.1, ease=0.012), jupe=dict(tissu=FLEURS, length=0.56), chaussures=("shoes01", "#efe6d2"),
                    main=("souple", "prise"), objet=("eventail", "r"),
                    pose=dict(bras=("ventre", "eventail"), hanche=-0.5, tete=(-0.2, 0.05, 0.05))),
    "marcel": dict(homme=1, age=57, poids=0.7, muscle=0.6, taille=0.5, peau="middleage_caucasian_male", teint="#fff0e2", yeux="brown", cheveux="short04",
                   couleur="#6b625a", barbe=(0.006, "#a39a8e"), chapeau=("paille", "#ecd8a6", "#2f3a4a"), sourire=0.7,
                   traits={"stomach/stomach-pregnant-incr": 0.2, "nose/nose-hump-incr": 0.6},
                   haut=dict(tissu="#bcd0de", sleeve=0.62, ease=0.017, droit=1, boutons="#f4f1e8", poche=1), col="#bcd0de", bas=dict(tissu="#3c5878", length=1.93, ease=0.011),
                   chaussures=("shoes01", "#a07a50"), main=("souple", "prise"), objet=("pastis", "r"),
                   pose=dict(bras=("poche", "verre"), hanche=0.7, bassin=0.1, tete=(0.05, 0.03, 0))),
    "nadia": dict(homme=0, age=43, poids=0.55, muscle=0.5, taille=0.5, peau="middleage_caucasian_female", teint="#f6d9bf", yeux="darkbrown", cheveux="ponytail01",
                  couleur="#3d2a20", origine={"caucasian": 0.7, "african": 0.3}, sourire=0.8, sourcils="006", lunettes=("#241d1a", "#1c1a1a"),
                  haut=dict(tissu="#d9694a", sleeve=0.0, hem=0.05, ease=0.012, neck=0.012), bas=dict(tissu="#e6dfcd", length=1.7, ease=0.016),
                  chaussures=("shoes01", "#c9a77a"), pose=dict(bras=("croise", "croise_dessus"), hanche=-0.8, bassin=-0.12, tete=(0.15, 0, 0.04))),
    "leo": dict(homme=1, age=9, poids=0.5, taille=0.5, peau="young_caucasian_male", teint="#ffe9da", yeux="brownlight", cheveux="short03", couleur="#8a6238",
                chapeau=("casquette", "#c8402f", "#c8402f"), sourire=0.9, sourcils="002",
                haut=dict(tissu="#f0c044", sleeve=0.7, ease=0.02, droit=0.9), bas=dict(tissu="#48688a", length=0.92, ease=0.02), chaussures=("shoes01", "#e4e4e4"),
                pose=dict(bras=("hanche", "repos"), hanche=0.6, tete=(0.1, 0.05, 0))),
    "yvon": dict(homme=1, age=76, poids=0.4, muscle=0.3, taille=0.5, peau="old_caucasian_male", teint="#fff0e4", yeux="grey", cheveux="short04", couleur="#c4c0b8",
                 chapeau=("beret", "#26282e"), moustache="#b5afa4", sourire=0.4, sourcils="009", traits={"nose/nose-scale-vert-incr": 0.4, "head/head-rectangular": 0.6, "ears/@ear-scale-incr": 0.6},
                 haut=dict(tissu=("carreaux", "#eee8d8", "#7f9bb5", 0.03), sleeve=0.62, ease=0.018, droit=0.9, boutons="#f4f0e6", poche=1), col=("carreaux", "#eee8d8", "#7f9bb5", 0.03),
                 bas=dict(tissu="#6b6355", length=1.92, ease=0.014), chaussures=("shoes01", "#4a382a"),
                 assis=0.45, objet=("canne", "r"), main=("souple", "prise"),
                 pose=dict(bras=("pousse", "pousse"), assis=0.45, penche=0.2, tete=(0, -0.02, 0))),
    "moussa": dict(homme=1, age=38, poids=0.5, muscle=0.7, taille=0.56, peau="middleage_african_male", clair=1.25, yeux="darkbrown", couleur="#1d1816", crane="ombre",
                   origine={"african": 1}, sourire=0.9, sourcils="001", barbe=(0.0035, "#1b1614"),
                   haut=dict(tissu="#c9683f", sleeve=0.6, ease=0.014, droit=0.8), col="#c9683f", bas=dict(tissu="#2f4a3c", length=0.95, ease=0.018),
                   chaussures=("shoes01", "#dcdcd8"), main=("prise", "souple"), objet=("boule", "l"),
                   pose=dict(bras=("repos", "parle"), hanche=0.5, bassin=0.1, tete=(-0.2, 0, 0))),
    "colette": dict(homme=0, age=74, poids=0.5, muscle=0.35, taille=0.4, peau="old_caucasian_female", teint="#ffe2d0", yeux="lightblue", cheveux="bob02", couleur="#d8d2c4",
                    chapeau=("capeline", "#eedfb8", "#b8463a"), sourire=0.8, lunettes=("#7a2f3a", None), sourcils="003",
                    haut=dict(tissu=("fleurs", "#f3ede0", "#7fa88a", "#d98a6a", 30), sleeve=0.7, hem=0.06, ease=0.018, droit=0.7, boutons="#d8cbb0"), bas=dict(tissu="#7f9fb8", length=1.72, ease=0.018), chaussures=("shoes01", "#d9c7a6"),
                    assis=0.45, pose=dict(bras=("cuisse", "ventre"), assis=0.45, penche=0.05, tete=(0.1, 0, 0.05))),
    "patrick": dict(homme=1, age=61, poids=1.0, muscle=0.5, taille=0.5, peau="middleage_caucasian_male", teint="#ffe6d8", yeux="blue", cheveux="short02", couleur="#b9b2a6",
                    chapeau=("bob", "#f4f0e2"), sourire=1.0, sourcils="001", moustache="#8d8478",
                    traits={"stomach/stomach-pregnant-incr": 0.75, "neck/neck-double-incr": 0.8, "head/head-fat-incr": 0.5, "nose/nose-volume-incr": 0.4},
                    haut=dict(tissu="#2f7d74", ease=0.015, droit=0.8, poche=1), col="#2f7d74", bas=dict(tissu="#c9bb95", length=0.95, ease=0.02), chaussures=("shoes01", "#3f4a5a"),
                    pose=dict(bras=("hanche", "hanche"), hanche=0.2, penche=-0.06, tete=(0, 0.06, 0))),
    "ines": dict(homme=0, age=29, poids=0.45, muscle=0.5, taille=0.55, peau="young_caucasian_female", teint="#ffecdc", yeux="green", cheveux="long01", couleur="#7a4a28",
                 sourire=0.9, sourcils="006", haut=dict(tissu=("rayures", "#f7f3ea", "#c24a3c", 0.026), sleeve=0.5, hem=-0.05, ease=0.01),
                 jupe=dict(tissu="#4f7396", top=0.11, length=0.5, flare=0.45), chaussures=("shoes01", "#f2efe8"),
                 pose=dict(bras=("applaudit", "applaudit"), hanche=-0.6, bassin=0.08, tete=(0.1, 0, 0))),
    "lucie": dict(homme=0, age=7, poids=0.5, taille=0.5, peau="young_caucasian_female", teint="#ffe6d8", yeux="blue", cheveux="braid01", couleur="#b98a4c", sourire=1.0, sourcils="002",
                  haut=dict(tissu=("fleurs", "#f2c7cf", "#ffffff", "#d95f6e", 40), sleeve=0.45, hem=-0.1, ease=0.012), jupe=dict(tissu=("fleurs", "#f2c7cf", "#ffffff", "#d95f6e", 40), length=0.55, flare=0.5),
                  chaussures=("shoes01", "#c84b4b"), pose=dict(bras=("repos", "repos"), hanche=0.5, tete=(-0.1, 0.02, 0.06))),
    "gerard": dict(homme=1, age=64, poids=0.62, muscle=0.5, taille=0.5, peau="middleage_caucasian_male", teint="#fbe3cf", yeux="brown", cheveux="short01", couleur="#a8a29a",
                   chapeau=("casquette", "#33486a", "#33486a"), sourire=0.5, sourcils="009", lunettes=("#2a2a2a", "#20242a"),
                   traits={"head/head-square": 0.7, "chin/chin-width-incr": 0.5, "stomach/stomach-pregnant-incr": 0.3},
                   haut=dict(tissu=("verticales", "#f2efe6", "#8fb0c4", 0.045), sleeve=0.62, ease=0.018, droit=1, boutons="#ffffff", poche=1), col="#f2efe6", bas=dict(tissu="#4d5a66", length=0.96, ease=0.018),
                   chaussures=("shoes01", "#b7b2a6"), main=("prise", "prise"), pose=dict(bras=("croise_dessus", "croise"), hanche=0.5, penche=-0.03, tete=(-0.12, 0.03, 0))),
    # More of the village.
    "lucien": dict(homme=1, age=80, poids=0.55, muscle=0.25, taille=0.4, peau="old_caucasian_male", teint="#ffeade", yeux="lightblue", cheveux="short02", couleur="#e2dfd8", couronne=1,
                   moustache="#e4e0d6", sourire=0.7, sourcils="009", lunettes=("#5a4a34", None), traits={"nose/nose-scale-vert-incr": 0.5, "head/head-oval": 0.6, "ears/@ear-scale-incr": 0.9, "stomach/stomach-pregnant-incr": 0.35},
                   haut=dict(tissu="#efeadc", sleeve=0.68, ease=0.018, droit=1, boutons="#8c7a5c", bretelles="#8a2f2a"), col="#efeadc", bas=dict(tissu="#7a6a50", length=1.93, ease=0.016),
                   chaussures=("shoes01", "#5a3d28"), pose=dict(bras=("dos", "dos"), hanche=0.3, penche=0.06, tete=(-0.1, 0.02, 0.03))),
    "sylvie": dict(homme=0, age=52, poids=0.7, muscle=0.45, taille=0.48, peau="middleage_caucasian_female", teint="#ffe3d0", yeux="brown", cheveux="toigo_curled_under_bob", couleur="#a88a62", sourire=0.9, sourcils="004",
                   lunettes=("#b0453c", None), traits={"head/head-oval": 0.5, "cheek/@cheek-volume-incr": 0.3},
                   haut=dict(tissu="#e9b23f", sleeve=0.45, hem=-0.1, ease=0.013), jupe=dict(tissu="#e9b23f", length=0.68, flare=0.42), chaussures=("shoes01", "#d8b48a"),
                   main=("souple", "prise"), objet=("rose", "r"), pose=dict(bras=("hanche", "verre"), hanche=-0.7, bassin=-0.1, tete=(0.12, 0.03, 0.04))),
    "karim": dict(homme=1, age=45, poids=0.55, muscle=0.6, taille=0.52, peau="middleage_caucasian_male", teint="#e8b994", yeux="darkbrown", cheveux="short04", couleur="#2a211d", origine={"caucasian": 0.75, "african": 0.25},
                  barbe=(0.003, "#2a211d"), sourire=0.7, sourcils="001", traits={"nose/nose-hump-incr": 0.5, "stomach/stomach-pregnant-incr": 0.2},
                  haut=dict(tissu=("rayures", "#f3efe6", "#3d6e8c", 0.075, 0.62), sleeve=0.6, ease=0.016, droit=0.9), bas=dict(tissu="#4f6488", length=1.93, ease=0.012), chaussures=("shoes02", "#8f8a80"),
                  objet=("telephone", "r"), pose=dict(bras=("poche", "filme"), hanche=0.6, tete=(0, 0.03, 0))),
    "aminata": dict(homme=0, age=31, poids=0.5, muscle=0.5, taille=0.58, peau="young_african_female", teint="#eef0f2", clair=1.75, yeux="darkbrown", cheveux="afro01", couleur="#2a1c16", origine={"african": 1}, sourire=1.0, sourcils="006",
                    haut=dict(tissu=("fleurs", "#1f7a74", "#f2b84b", "#e8603c", 17), sleeve=0.4, hem=-0.1, ease=0.011), jupe=dict(tissu=("fleurs", "#1f7a74", "#f2b84b", "#e8603c", 17), length=0.78, flare=0.4),
                    chaussures=("shoes01", "#c98a4a"), pose=dict(bras=("croise", "croise_dessus"), hanche=0.8, bassin=0.12, tete=(-0.12, 0.02, 0.04))),
    "mei": dict(homme=0, age=36, poids=0.4, muscle=0.45, taille=0.42, peau="young_asian_female", yeux="darkbrown", cheveux="toigo_blunt_bob_with_bangs", couleur="#2b2320", origine={"asian": 1}, sourire=0.8, sourcils="003",
                haut=dict(tissu="#f4efe4", sleeve=0.55, hem=0.03, ease=0.014, droit=0.5), bas=dict(tissu="#5d7f9e", length=0.8, ease=0.02), chaussures=("shoes01", "#e8e2d6"),
                pose=dict(bras=("ventre", "ventre"), hanche=-0.6, tete=(0.1, 0.02, -0.04))),
    "theo": dict(homme=1, age=17, poids=0.4, muscle=0.5, taille=0.6, peau="young_caucasian_male", teint="#ffe2cc", yeux="green", cheveux="short01", couleur="#6a4326", sourire=0.6, sourcils="002",
                 haut=dict(tissu="#35506b", sleeve=0.72, ease=0.022, droit=1, hem=0.12), bas=dict(tissu="#b9a582", length=0.97, ease=0.024), chaussures=("shoes02", "#d8d8d4"),
                 pose=dict(bras=("poche", "poche"), hanche=0.8, bassin=0.12, penche=0.03, tete=(0.05, 0.05, 0.03))),
    "bruno": dict(homme=1, age=41, poids=0.95, muscle=0.6, taille=0.6, peau="middleage_caucasian_male", teint="#ffe0cc", yeux="blue", cheveux="short03", couleur="#8a4f2a", barbe=(0.009, "#9a5a32"), sourire=1.0, sourcils="001",
                  traits={"stomach/stomach-pregnant-incr": 0.6, "head/head-round": 0.5},
                  haut=dict(tissu="#8c2f35", sleeve=0.62, ease=0.016, droit=0.9), bas=dict(tissu="#6b7258", length=0.96, ease=0.022), chaussures=("shoes01", "#7a6248"),
                  main=("souple", "prise"), objet=("pastis", "r"), pose=dict(bras=("hanche", "verre"), hanche=0.4, penche=-0.05, tete=(-0.1, 0.03, 0))),
    "manon": dict(homme=0, age=12, poids=0.45, taille=0.55, peau="young_caucasian_female", teint="#ffe4d2", yeux="brown", cheveux="elvs_double_mh_braid", couleur="#5b3a22", sourire=0.9, sourcils="002",
                  haut=dict(tissu=("rayures", "#f7f3ea", "#3f9c8c", 0.03), sleeve=0.5, hem=0.02, ease=0.014, droit=0.6), bas=dict(tissu="#5f7fa6", length=0.72, ease=0.018), chaussures=("shoes01", "#e9c94f"),
                  pose=dict(bras=("applaudit", "applaudit"), hanche=0.6, tete=(-0.1, 0.02, 0.03))),
}

CIEL, MARINE = "#3fa9dd", "#22395c"
OM, DEHORS = ("maillot", "#f4f4f0", CIEL), ("maillot", CIEL, "#f4f4f0")
COL = dict(sleeve=0.62, ease=0.017, droit=0.9)


def court(color, **more):
    return dict(tissu=color, **{"length": 0.92, "ease": 0.021, **more})


# The same people elsewhere: only their clothes change. `None` takes something off.
TENUES = {
    # Summer in Marseille, by the sea: the shirts of the town, invented sponsor included, linen, swimming trunks.
    "marseille": {
        "rene": dict(haut=dict(tissu=OM, **COL), col=CIEL, bas=court(MARINE), chaussures=("shoes01", "#e8e2d4")),
        "josette": dict(haut=dict(tissu=("fleurs", "#5fb3d9", "#ffffff", "#f6d66b"), sleeve=0.4, hem=-0.1, ease=0.012), jupe=dict(tissu=("fleurs", "#5fb3d9", "#ffffff", "#f6d66b"), length=0.52),
                        chapeau=("capeline", "#f0e2bd", "#ffffff")),
        "marcel": dict(haut=dict(tissu="#f1ece0", sleeve=0.62, ease=0.018, droit=1, boutons="#b9a98a", poche=1), col="#f1ece0", bas=court("#b0a07c", length=0.96), chaussures=("shoes01", "#3f6f9a")),
        "nadia": dict(haut=dict(tissu=MARINE, sleeve=0.0, hem=0.02, ease=0.011, neck=0.02), bas=court("#efeade", length=0.62)),
        "leo": dict(haut=dict(tissu=OM, **{**COL, "sleeve": 0.72}), col=CIEL, bas=court(CIEL), chapeau=("casquette", "#f4f4f0", CIEL)),
        "yvon": dict(haut=dict(tissu=("rayures", "#f3efe4", MARINE, 0.032, 0.4), sleeve=0.6, ease=0.017, droit=0.9), col=None, bas=dict(tissu="#8f9aa3", length=1.9, ease=0.015), chapeau=("casquette", "#f0ead9", "#2f4a63")),
        "moussa": dict(haut=dict(tissu=DEHORS, **COL), col="#f4f4f0", bas=court("#f1efe8", length=0.95)),
        "colette": dict(haut=dict(tissu="#fbf6ea", sleeve=0.6, hem=0.05, ease=0.018, droit=0.7, boutons="#cdbf9f"), bas=dict(tissu="#4fa3a5", length=1.7, ease=0.018), chapeau=("capeline", "#efe0b9", "#2f7f9a")),
        "patrick": dict(haut=dict(tissu=OM, **COL), col=CIEL, bas=court("#4a5f78", length=0.95), chapeau=("bob", CIEL)),
        "ines": dict(haut=dict(tissu=OM, sleeve=0.5, hem=0.0, ease=0.012), jupe=dict(tissu="#4f7396", top=0.11, length=0.42, flare=0.45)),
        "lucie": dict(haut=dict(tissu="#f6cf52", sleeve=0.0, hem=-0.1, ease=0.012), jupe=dict(tissu="#f6cf52", length=0.5, flare=0.55), chaussures=("shoes01", "#ffffff")),
        "gerard": dict(haut=dict(tissu=("verticales", "#f4f2ea", "#6fb4d8", 0.04), sleeve=0.62, ease=0.018, droit=1, boutons="#ffffff", poche=1), col="#f4f2ea", bas=court("#cdbf9c", length=0.96), chapeau=("casquette", "#f2efe6", "#f2efe6")),
        "lucien": dict(haut=dict(tissu="#f3f0e6", sleeve=0.0, ease=0.014, droit=0.8, neck=0.02, bretelles=MARINE), col=None, bas=dict(tissu="#8a8064", length=1.9, ease=0.017), chapeau=("paille", "#ecd8a6", CIEL)),
        "sylvie": dict(haut=dict(tissu=("fleurs", "#fbf8f0", "#4f9fc8", "#2f5f94", 24), sleeve=0.4, hem=-0.1, ease=0.013), jupe=dict(tissu=("fleurs", "#fbf8f0", "#4f9fc8", "#2f5f94", 24), length=0.62, flare=0.42)),
        "karim": dict(haut=dict(tissu=("maillot", MARINE, "#7fd0ee"), **COL), col="#7fd0ee", bas=court("#33373d", length=0.95)),
        "aminata": dict(haut=dict(tissu="#f2a93b", sleeve=0.0, hem=-0.1, ease=0.011), jupe=dict(tissu="#f2a93b", length=0.78, flare=0.45)),
        "mei": dict(haut=dict(tissu=OM, sleeve=0.6, hem=0.04, ease=0.015, droit=0.6), col=CIEL, bas=court("#5d7f9e", length=0.75)),
        "theo": dict(haut=dict(tissu=OM, **{**COL, "sleeve": 0.7, "hem": 0.11}), col=CIEL, bas=court(MARINE, length=0.95), lunettes=("#22262b", "#1c2a33")),
        "bruno": dict(haut=dict(tissu=DEHORS, **COL), col="#f4f4f0", bas=court("#e9e4d6", length=0.95), chapeau=("bob", "#f4f4f0")),
        "manon": dict(haut=dict(tissu=DEHORS, sleeve=0.6, hem=0.02, ease=0.015, droit=0.6), col="#f4f4f0", bas=court("#5f7fa6", length=0.7)),
    },
}


def recipe(name):
    """"rene", or "rene@marseille" for the same person in the clothes of another terrain."""
    who, _, place = name.partition("@")
    return {k: v for k, v in {**GENS[who], **(TENUES[place][who] if place else {})}.items() if v is not None}
