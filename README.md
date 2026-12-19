# Fizika UNIRI — Interaktivni priručnik za 1. godinu (PWA Hub)

**Aplikacija uživo (GitHub Pages):** https://glaukon-ariston.github.io/fizika-uniri-1/

> **Napomena:** Ovo je neslužbeni, otvoreni interaktivni priručnik za učenje 1. semestra studija fizike. Projekt **nije povezan sa Sveučilištem u Rijeci (UNIRI)** niti je službena fakultetska aplikacija.

---

## 🔒 Privatnost (100% lokalno i offline)

- **Bez prijave, bez e-maila i bez baze korisnika** — aplikaciju otvaraš izravno bez ikakvog računa.
- **0% praćenja i analitike** — sav napredak (pročitane lekcije, rezultati kvizova, kvačice i dnevni niz) sprema se isključivo lokalno u pregledniku tvog uređaja (`localStorage`).
- **Radi potpuno offline** — slobodno uključi *Airplane Mode* nakon prvog učitavanja; sve lekcije, formule, simulacije i kvizovi nastavljaju raditi bez mreže.
- **Otvoreni kod** — cijeli izvorni kod dostupan je u ovom repozitoriju za slobodan uvid.
- **Opcionalna anonimna prijava greške (`🐛`):** jedina mrežna akcija koja postoji jest gumb za prijavu tipfelera/greške ili slanje starih kolokvija, i aktivira se isključivo kad sam korisnik klikne *Pošalji*.

---

## 📚 Što je unutra (1 Hub · 5 predmeta)

Jedna jedinstvena web aplikacija (PWA) objedinjuje svih pet predmeta 1. semestra:

- **💻 Osnove programiranja (C++):** 9 tutorijala, interaktivni **Lab 2 (`<fstream>` Loto 7/36)** simulator virtualnog diska, **Lov na greške** (8 izazova), **Trace visualizer** (`&`, Bubble Sort, Binary Search), Seeded Merlin kvizovi i 28-bodovna simulacija kolokvija.
- **⚛️ Fizika I (Mehanika):** lekcije, interaktivni laboratorij, kvizovi, arhiva kolokvija i priprema za usmeni.
- **📐 Linearna algebra I:** lekcije, interaktivni laboratorij, teorijski testovi 1 i 2, arhiva kolokvija i usmeni.
- **∫ Matematička analiza I:** lekcije, interaktivni laboratorij, kvizovi i 60-minutne simulacije kolokvija.
- **🔢 Osnove matematike:** temeljni tutorijali, laboratorij i kvizovi.

**Dodatni alati na početnoj ploči:**
- Ugrađeni **fokus tajmer** (15 / 25 min) i **30-sekundno dnevno pitanje**.
- Lokalni **podsjetnik za kalendar (`.ics`)** — bez ikakvog servera.
- **Deterministički `Seed #`** u kvizovima i simulacijama — pošalji isti Seed broj kolegama kako biste rješavali potpuno iste zadatke bez ikakve prijave.
- Svijetla i tamna tema.

---

## 📱 Dodavanje na mobitel (PWA — bez APK-a)

1. Otvori https://glaukon-ariston.github.io/fizika-uniri-1/ u pregledniku mobitela.
2. **Android (Chrome):** izbornik `⋮` → **Instaliraj aplikaciju / Dodaj na početni zaslon**.
3. **iPhone (Safari):** `□↑` Dijeli → **Add to Home Screen**.

Aplikacija se automatski ažurira kad si online, a kad nemaš interneta (npr. u autobusu ili na faksu) radi **100% offline**.

---

## 🛠️ Lokalni build i objava

`site/` se generira automatski iz izvornih predmeta i `START_OVDJE.html` (nikada se ne uređuje ručno):

```powershell
python build_hub.py
```

Skripta osvježava podatke lekcija, pakira svih 5 predmeta u `site/`, generira `manifest.json`, `sw.js` i ikone te ubacuje lokalni `hub_xp_bridge.js`. Push na `master` automatski objavljuje `site/` putem GitHub Actions workflowa na GitHub Pages.

---

## 📄 Licenca

Dualna licenca (detalji u [`LICENSE`](LICENSE)):
- **Izvorni kod:** [MIT License](LICENSE) (`© 2026 glaukon-ariston`)
- **Originalni obrazovni sadržaj:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

Službeni sveučilišni dokumenti i materijali trećih strana nisu dio ovog repozitorija i ostaju vlasništvo svojih autora.
