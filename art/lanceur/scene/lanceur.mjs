// Le lanceur à l'écran : ses pièces, ses matières et ses gestes. Il regarde vers -z, dans le rond, à l'origine.
import * as T from 'three'
import { read, Squelette } from './lire.mjs'
import { Gestes, paquet, piece } from './paquet.mjs'

// Le soleil passe par les mêmes trous de feuillage que sur le sol : voir bouleMaterial dans lib/boules.js.
const feuilles = {
  sommet: (s) => s.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;'),
  tete: 'varying vec3 vSpot;\nuniform sampler2D ground; uniform vec3 corner, sunWay; uniform vec2 gap; uniform mat4 court; uniform float percee;\nfloat soleil = 1.0;\n',
  calcul: `{ vec3 foot = (court * vec4(vSpot - sunWay * (vSpot.y / sunWay.y), 1.0)).xyz;
    soleil = mix(percee, 1.0, smoothstep(gap.x, gap.y, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z, 1.5).rgb, vec3(0.34)))); }\n`,
}
const fonctions = T.ShaderChunk.lights_physical_pars_fragment

// Une matière de three, avec le soleil du décor et ce que `genre` y ajoute : la peau laisse entrer la lumière, le tissu accroche ses bords.
function eclairer(m, genre, daylight, plus = {}) {
  const uniforms = { ...daylight, ...plus }
  m.userData.reglages = plus
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = feuilles.sommet(s.vertexShader)
    if (genre === 'meche') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fil; attribute float ton; varying vec3 vFil; varying float vTon;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvec3 sens = fil;\n#ifdef USE_SKINNING\nsens = (skinMatrix * vec4(sens, 0.0)).xyz;\n#endif\nvFil = normalMatrix * sens; vTon = ton;')
    let direct = fonctions
    const avant = 'vec3 irradiance = dotNL * directLight.color;', diffus = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
    if (!direct.includes(avant) || !direct.includes(diffus)) throw new Error('three a changé : lights_physical_pars_fragment')
    direct = direct.replace(avant, 'vec3 irradiance = dotNL * directLight.color * soleil;')
    if (genre === 'peau') direct = direct.replace(diffus, `
      // La lumière entre sous la peau : le rouge va plus loin que le bleu, et s'attarde au bord de l'ombre.
      vec3 doux = normalize(mix(geometryNormal, peauLisse, 0.65));
      vec3 cote = vec3(dot(doux, directLight.direction), dot(normalize(mix(geometryNormal, peauLisse, 0.3)), directLight.direction), dot(geometryNormal, directLight.direction));
      vec3 bord = vec3(0.30, 0.13, 0.08);
      vec3 entre = saturate((cote + bord) / (1.0 + bord));
      reflectedLight.directDiffuse += entre * entre * (3.0 - 2.0 * entre) * 0.35 * directLight.color * soleil * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directDiffuse += entre * 0.68 * directLight.color * soleil * BRDF_Lambert(material.diffuseColor);`)
    if (genre === 'tissu' || genre === 'teint') direct = direct.replace(diffus, `
      float bord = saturate((dot(geometryNormal, directLight.direction) + 0.14) / 1.14);
      reflectedLight.directDiffuse += bord * directLight.color * soleil * BRDF_Lambert(material.diffuseColor);`)
    if (genre === 'meche') direct = direct.replace(diffus, `
      // Un cheveu est un fil : il brille en travers, deux fois, et laisse passer un peu de lumière.
      vec3 fil = normalize(vFil), milieu = normalize(directLight.direction + geometryViewDir);
      float travers = sqrt(max(0.0, 1.0 - pow(dot(fil, directLight.direction), 2.0)));
      float a1 = dot(normalize(fil + geometryNormal * 0.10), milieu), a2 = dot(normalize(fil - geometryNormal * 0.16), milieu);
      vec3 lampe = directLight.color * soleil * smoothstep(-0.35, 0.45, dot(geometryNormal, directLight.direction));
      reflectedLight.directDiffuse += lampe * mix(travers, saturate(dot(geometryNormal, directLight.direction)), 0.55) * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directSpecular += lampe * (0.055 * pow(sqrt(max(0.0, 1.0 - a1 * a1)), 70.0) + material.diffuseColor * 0.55 * pow(sqrt(max(0.0, 1.0 - a2 * a2)), 22.0));`)
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + feuilles.tete + (genre === 'peau' ? 'vec3 peauLisse = vec3(0.0, 0.0, 1.0);\nuniform float contreJour;\n' : genre === 'tissu' ? 'uniform float duvet;\n' : genre === 'teint' ? 'uniform float duvet, pasTrame, forceTrame, imprime; uniform vec3 teinte; uniform sampler2D trame;\n' : genre === 'meche' ? 'varying vec3 vFil; varying float vTon;\n' : ''))
      .replace('#include <lights_physical_pars_fragment>', direct)
      .replace('#include <lights_fragment_begin>', feuilles.calcul + (genre === 'peau' ? 'peauLisse = nonPerturbedNormal;\n' : '') + '#include <lights_fragment_begin>')
    if (genre === 'teint') f = f.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(teinte, vec3(1.0), saturate(diffuseColor.a * 2.0 - 1.0) * (gl_FrontFacing ? imprime : 0.0)); diffuseColor.a = 1.0;')
      .replace('#include <normal_fragment_maps>', `
        vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        mapN.xy = mapN.xy * normalScale + (texture2D(trame, vNormalMapUv * pasTrame).xy * 2.0 - 1.0) * forceTrame;
        normal = normalize(tbn * mapN);`)
    if (genre === 'meche') f = f.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vTon;')
    // Le sol cache le ciel à ce qui regarde vers le bas, et le renvoie en doré
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 haut = inverseTransformDirection(normal, viewMatrix);
        float ciel = mix(0.55, 1.0, smoothstep(-0.8, 0.7, haut.y)) * mix(0.72, 1.0, smoothstep(0.0, 0.9, vSpot.y));
        reflectedLight.indirectDiffuse *= ciel; reflectedLight.indirectSpecular *= ciel * ciel;
        ${genre === 'peau' ? `// Les oreilles et le nez, traversés par le soleil quand il est derrière.
        float mince = texture2D(aoMap, vAoMapUv).b;
        vec3 versSoleil = normalize((viewMatrix * vec4(sunWay, 0.0)).xyz);
        float dedans = saturate(-dot(peauLisse, versSoleil) * 0.8 + 0.25) * saturate(dot(-geometryViewDir, versSoleil) * 0.6 + 0.5);
        reflectedLight.directDiffuse += vec3(1.0, 0.24, 0.10) * diffuseColor.rgb * contreJour * smoothstep(0.55, 1.0, mince) * dedans * soleil;` : ''}
        ${genre === 'tissu' || genre === 'teint' ? `// L'envers et le creux des habits reçoivent peu de ciel.
        if (!gl_FrontFacing) { reflectedLight.indirectDiffuse *= 0.45; reflectedLight.indirectSpecular *= 0.2; }
        // Le duvet du coton brille à contre-jour, sur les bords.
        float rase = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
        reflectedLight.indirectDiffuse += duvet * rase * diffuseColor.rgb * (0.5 + 0.5 * ciel);` : ''}
      }`)
    s.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'lanceur ' + genre
  return m
}

// Deux pièces qui se touchent se mélangent au moindre écart. On décale donc un peu la profondeur de l'une, en mètres, vers l'œil (+) ou loin
// de lui (-) : la bonne passe devant, et rien ne bouge à l'écran.
// `envers` vaut 1 sur un tissu vu de l'intérieur, `enFace` quand on le regarde de face et d'en bas : par l'ouverture d'une jambe, le bermuda
// cache alors le polo, au lieu de passer dessous.
const regard = `vec3 oeil = normalize(-mvPosition.xyz);
      float envers = 1.0 - smoothstep(-0.5, -0.15, dot(vNormal, oeil));
      float enFace = smoothstep(0.75, 0.9, dot(oeil, normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz))) * (1.0 - smoothstep(0.05, 0.2, dot(oeil, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))));`
const fond = 'smoothstep(0.07, 0.10, -position.z) * (1.0 - smoothstep(0.11, 0.14, abs(position.x)))'
const nuque = '0.016 * (1.0 - smoothstep(1.585, 1.615, position.y)) * (1.0 - smoothstep(-0.005, 0.015, position.z))'
const DECALE = {
  bermuda: `-0.03 * smoothstep(0.68, 0.76, position.y) * (1.0 - 1.3 * envers * max(enFace * smoothstep(0.08, 0.12, abs(position.x)), ${fond}))`,  // sous le polo ; plus rien au-dessous de son ourlet
  peau: '-0.045 * smoothstep(0.60, 0.68, position.y) * (1.0 - smoothstep(0.98, 1.04, position.y)) * (1.0 - smoothstep(0.22, 0.27, abs(position.x)))',  // et les cuisses sous le bermuda
  cheveux: nuque, meches: nuque,  // la tête en arrière, la peau du cou se plisse sous les cheveux
}
const decaler = (s, combien, image) => {
  s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { ${image ? regard : 'float envers = 0.0, enFace = 0.0;'}
      vec4 autre = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${combien}, 1.0); gl_Position.z = autre.z / autre.w * gl_Position.w; }`)
}

const SEMELLE = 0.016  // l'épaisseur des chaussures, comme dans chaussures.py
const image = (url, couleur) => new T.TextureLoader().loadAsync(url).then((t) => { t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; return t })

export async function lanceur({ base = '/data/', plateau, pieces = ['peau'], gestes = ['tire'], equipe = '#0d62bf', club = 'cigales', bermuda = '#b9a37c', cheveux = '#74513a', sourcils = '#4a3122', leger = false, ciel = 0.55, percee = 0.06 }) {
  // `percee` : ce qui passe du soleil à travers les feuilles
  const { env, tour } = plateau, daylight = { ...plateau.daylight, percee: { value: percee } }, group = new T.Group(), charge = (nom, couleur) => image(`${base}${nom}${leger ? '.webp' : '.png'}`, couleur)
  const paquets = leger ? Object.fromEntries(await Promise.all(['corps', 'coiffure', 'pieds', 'polo', 'bermuda', 'gestes'].map(async (n) => [n, await paquet(`${base}${n}.bin`)]))) : {}
  const os = leger ? { noms: paquets.corps.tete.noms } : await read(base + 'os.bin'), sq = leger ? new Gestes(paquets.corps, paquets.gestes) : new Squelette(os.noms, os.repos)
  group.rotation.y = Math.PI
  group.position.y = SEMELLE
  const contreJour = { value: 2.2 }, meshes = {}, reglages = { ciel }
  const forces = { plisse: 0.7, sourire: 0.8 }  // jusqu'où vont les mimiques
  const commun = { envMap: env, envMapIntensity: reglages.ciel }
  // Cils et sourcils : posés sur la peau, fondus avec elle
  const fin = (map, color) => eclairer(new T.MeshStandardMaterial({ ...commun, envMapIntensity: 0.1, map, color, roughness: 0.9, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'poil', daylight)
  // Un habit : ses coutures et ses imprimés dans une image, la maille dans un carreau répété, et la couleur choisie par-dessus
  const tissu = async (couleur, relief, maille, teinte, roughness, duvet, pas, imprime = 1) => {
    const [map, normalMap, trame] = await Promise.all([charge(couleur, true), charge(relief), charge(maille)])
    trame.wrapS = trame.wrapT = T.RepeatWrapping
    return eclairer(new T.MeshStandardMaterial({ ...commun, map, normalMap, roughness, side: T.DoubleSide }), 'teint', daylight, { duvet: { value: duvet }, teinte: { value: new T.Color(teinte) }, trame: { value: trame }, pasTrame: { value: pas }, forceTrame: { value: 0.55 }, imprime: { value: imprime } })
  }
  const habille = {
    async peau() {
      const [map, normalMap, m] = await Promise.all([charge('peau_couleur', true), charge('peau_relief'), charge('peau_matiere')])
      return eclairer(new T.MeshStandardMaterial({ ...commun, map, normalMap, aoMap: m, roughnessMap: m, roughness: 1, normalScale: new T.Vector2(1, 1) }), 'peau', daylight, { contreJour })
    },
    // Les yeux lisent leur image dans un coin de celle de la peau ; une coque transparente y pose l'ombre des paupières
    async yeux() {
      const map = await charge('peau_couleur', true)
      return eclairer(new T.MeshStandardMaterial({ ...commun, envMapIntensity: 0.8, map, roughness: 0.09 }), 'oeil', daylight)
    },
    // Les dents et la langue aussi. On ne les voit que la bouche ouverte.
    async dents() {
      const map = await charge('peau_couleur', true)
      return eclairer(new T.MeshStandardMaterial({ ...commun, envMapIntensity: 0.22, map, roughness: 0.3 }), 'oeil', daylight)
    },
    async ombre_yeux() {
      const m = new T.MeshBasicMaterial({ color: '#1b0b07', transparent: true, depthWrite: false })
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float noir; varying float vNoir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNoir = noir;')
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNoir;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vNoir * 0.92;\n#include <opaque_fragment>')
      }
      return m
    },
    async cils() { return fin(await charge('cils', true), '#1c130e') },
    async sourcils() { return fin(await charge('sourcils', true), sourcils) },
    // La calotte est pleine, sauf à la lisière des cheveux ; les mèches brillent dans le sens du cheveu
    async cheveux() {
      const [map, normalMap] = await Promise.all([charge('cheveux', true), charge('cheveux_relief')])
      return eclairer(new T.MeshStandardMaterial({ ...commun, map, normalMap, envMapIntensity: 0.22, color: cheveux, roughness: 0.6, transparent: true, depthWrite: true, alphaTest: 0.04 }), 'calotte', daylight)
    },
    async meches() { return eclairer(new T.MeshStandardMaterial({ ...commun, map: await charge('meches', true), envMapIntensity: 0.22, color: cheveux, roughness: 0.6, side: T.DoubleSide, alphaTest: 0.42 }), 'meche', daylight) },
    async polo() { return tissu(`polo_couleur_${club}`, 'polo_relief', 'maille', equipe, 0.86, 0.5, 113) },
    async bermuda() { return tissu('bermuda_couleur', 'bermuda_relief', 'serge', bermuda, 0.9, 0.3, 77, 0) },
  }
  habille.chaussures = async () => {
    const [map, normalMap, m] = await Promise.all([charge('chaussures_couleur', true), charge('chaussures_relief'), charge('chaussures_matiere')])
    return eclairer(new T.MeshStandardMaterial({ ...commun, map, normalMap, aoMap: m, roughnessMap: m, roughness: 1, side: T.DoubleSide }), 'tissu', daylight, { duvet: { value: 0 } })
  }
  // Les rayures des chaussettes prennent la couleur de l'équipe
  habille.chaussettes = async () => {
    const [map, normalMap] = await Promise.all([charge('chaussettes_couleur', true), charge('chaussettes_relief')])
    return eclairer(new T.MeshStandardMaterial({ ...commun, map, normalMap, roughness: 0.92, side: T.DoubleSide }), 'teint', daylight, { duvet: { value: 0.35 }, teinte: { value: new T.Color(equipe) }, trame: { value: normalMap }, pasTrame: { value: 1 }, forceTrame: { value: 0 }, imprime: { value: 1 } })
  }
  const defaut = async () => eclairer(new T.MeshStandardMaterial({ ...commun, color: '#888', roughness: 0.8 }), 'tissu', daylight, { duvet: { value: 0.2 } })
  function ajoute(nom, geo, m, mines, plis) {
    m.envMapRotation.y = tour
    const mesh = new T.SkinnedMesh(geo, m)
    const avant = m.onBeforeCompile, cle = m.customProgramCacheKey, decale = DECALE[nom]
    if (plis || decale) {
      m.onBeforeCompile = (s, r) => { avant(s, r); plis?.brancher(s, true); if (decale) decaler(s, decale, true) }
      m.customProgramCacheKey = () => `${cle.call(m)} plis ${plis?.K} ${decale}`
    }
    if (plis) {
      mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
      mesh.customDepthMaterial.onBeforeCompile = (s) => { plis.brancher(s, false); if (decale) decaler(s, decale, false) }
      mesh.customDepthMaterial.customProgramCacheKey = () => `ombre plis ${plis.K} ${decale}`
    }
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(sq.skeleton, new T.Matrix4())
    Object.assign(mesh.userData, { mines, plis })
    mesh.castShadow = !['ombre_yeux', 'cils'].includes(nom)
    mesh.receiveShadow = nom !== 'ombre_yeux'
    mesh.renderOrder = { ombre_yeux: 1, sourcils: 2, cils: 3 }[nom] ?? 0
    mesh.frustumCulled = false
    meshes[nom] = mesh
    group.add(mesh)
  }
  for (const nom of pieces) {
    if (leger) {
      const { geo, mimiques, plis } = piece(Object.values(paquets).find((p) => p.a(nom + '.points')), nom)
      ajoute(nom, geo, await (habille[nom] ?? defaut)(), mimiques, plis)
      continue
    }
    const p = await read(`${base}${nom}.bin`), geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(p.points, 3))
    geo.setAttribute('normal', new T.BufferAttribute(p.normales, 3))
    geo.setAttribute('uv', new T.BufferAttribute(p.uv, 2))
    geo.setAttribute('skinIndex', new T.BufferAttribute(p.os, 4))
    geo.setAttribute('skinWeight', new T.BufferAttribute(p.poids, 4))
    geo.setIndex(new T.BufferAttribute(p.faces, 1))
    for (const k of Object.keys(p)) if (k.startsWith('a_')) geo.setAttribute(k.slice(2), new T.BufferAttribute(p[k], p[k].length / (p.points.length / 3)))
    const mines = Object.keys(p).filter((k) => k.startsWith('mine_')).map((k) => k.slice(5))
    if (mines.length) {
      geo.morphTargetsRelative = true
      geo.morphAttributes.position = mines.map((k) => new T.BufferAttribute(p['mine_' + k], 3))
      geo.morphAttributes.normal = mines.map((k) => new T.BufferAttribute(p['normale_' + k], 3))
    }
    ajoute(nom, geo, await (habille[nom] ?? defaut)(), mines, null)
  }
  const G = {}
  if (!leger) for (const nom of gestes) G[nom] = await read(`${base}${nom}.bin`)
  plateau.scene.add(group)
  // Tissu simulé, image par image, en attendant la version légère
  const tissus = {}
  async function brut(nom) {
    const parts = {}
    for (const geste of gestes) { try { parts[geste] = await read(`${base}${nom}_${geste}.bin`) } catch {} }
    const premier = Object.values(parts)[0], geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(premier.n * 3), 3))
    geo.setIndex(new T.BufferAttribute(premier.faces, 1))
    const m = await habille[nom]()
    m.envMapRotation.y = tour
    const mesh = new T.Mesh(geo, m)
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
    group.add(mesh)
    meshes[nom] = mesh
    tissus[nom] = (geste, t) => {
      const h = parts[geste]
      mesh.visible = !!h
      if (!h) return
      const last = h.images.length / h.n / 3 - 1, x = Math.min(last, Math.max(0, (t - G[geste].t[0]) * h.ips)), i = Math.min(last - 1, Math.floor(x)), k = x - i, a = geo.attributes.position.array, p = h.images, u = i * h.n * 3, v = u + h.n * 3
      for (let j = 0; j < h.n * 3; j++) a[j] = p[u + j] * (1 - k) + p[v + j] * k
      geo.attributes.position.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  const os_ = (n) => os.noms.indexOf(n), p = new T.Vector3(), haut = new T.Vector3(0, 1, 0)
  let etat = null
  const place = (v) => { v.applyAxisAngle(haut, Math.PI); v.y += SEMELLE; return v }
  // Le visage : ce que dit le geste, dosé pour ce modèle
  function mimer(mine) {
    const visage = { oeil_r: mine.ferme, oeil_l: Math.max(mine.ferme, mine.ferme_g), plisse: mine.plisse, sourcils_haut: Math.max(0, mine.sourcils), sourcils_bas: Math.max(0, -mine.sourcils), sourire: mine.sourire, souffle: mine.souffle, bouche: mine.bouche }
    for (const o of Object.values(meshes)) o.userData.mines?.forEach((n, k) => { o.morphTargetInfluences[k] = (visage[n] ?? 0) * (forces[n] ?? 1) })
    if (meshes.dents) meshes.dents.visible = mine.bouche > 0.02
  }
  // La version légère : le geste, les plis des habits et le visage, tout au même instant
  function poser(geste, t) {
    const e = sq.pose(geste, t)
    for (const nom in meshes) meshes[nom].userData.plis?.doser(e.doses[nom])
    mimer(e.mines)
    return (etat = { boule: place(e.boule), boule_g: place(e.boule_g), mine: e.mines })
  }
  return {
    group, meshes, sq, G, brut, contreJour,
    pose(geste, t) {
      if (leger) return poser(geste, t)
      const g = G[geste], i = sq.pose(g, t), step = g.t[1] - g.t[0], x = Math.min(g.t.length - 1, Math.max(0, (t - g.t[0]) / step)), a = Math.min(g.t.length - 2, Math.floor(x)), k = x - a
      for (const f of Object.values(tissus)) f(geste, t)
      const lit = (nom) => place(new T.Vector3().fromArray(g[nom], a * 3).lerp(p.fromArray(g[nom], (a + 1) * 3), k))
      const mine = {}
      for (const n of Object.keys(g)) if (n.startsWith('mine_')) mine[n.slice(5)] = g[n][a] * (1 - k) + g[n][a + 1] * k
      mimer(mine)
      etat = { boule: lit('boule'), boule_g: lit('boule_g'), mine, i }
      return etat
    },
    // Une autre équipe : seuls une couleur et l'image du polo changent
    async habiller({ equipe, club }) {
      meshes.polo.material.map = await charge(`polo_couleur_${club}`, true)
      for (const n of ['polo', 'chaussettes']) meshes[n].material.userData.reglages.teinte.value.set(equipe)
    },
    // La place d'un os, dans le monde
    ou: (nom) => place(new T.Vector3().setFromMatrixPosition(sq.bones[os_(nom)].matrixWorld)),
  }
}
