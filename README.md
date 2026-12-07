# Study labs

**Nazlıcan Yürekli** — courses, syllabi and simulation design

Three labs that run in a browser — optics and microscopy, immunology and glycobiology. You change one
thing at a time, predict what will happen, and the page checks your answer.

**Live site:** https://nazlicanyurekli.github.io/study-labs/

| Lab | What it is |
|---|---|
| [Optics](optics/) | rays, lenses, interference, diffraction, the lens as a Fourier transformer, a design bench |
| &nbsp;&nbsp;↳ [Imaging](optics/imaging.html) | TIRF, STORM, DNA-PAINT, MINFLUX, MIET/GIET, traction force, light-sheet |
| [Immunology](immunology/) | complement, V(D)J, MHC, kinetic proofreading, the thymus, tumours, CAR T cells |
| [Glycobiology](glycobiology/) | monosaccharide stereochemistry to biosynthesis, lectins, SNFG, tumour glycans |

Syllabi: [immunology](syllabus/immunology.md), [glycobiology](syllabus/glycobiology.md).
Notebooks for the optics course: [lessons/](lessons/).

## These were built for one reader

I made them to teach myself, so the pages speak in the second person. I have left that voice as it
is rather than sand it off. Use any of it you find useful.

## How a module works

1. Read the named sections of the source, about 20–40 minutes.
2. Use the simulation: change one thing, **predict before you look**, and the app checks your answer.
3. Answer two or three questions in your own words; model answers stay hidden until you ask.
4. Work one case as a question, not as a summary.
5. Every quote on a page is checked by code against the downloaded source text, so a page cannot
   drift away from what its source actually says.

## Running it

Static files, no build step. Either open the live site, or:

```sh
git clone https://github.com/NazlicanYurekli/study-labs.git
cd study-labs
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` straight from disk works too.

The textbooks the courses read are linked in [SOURCES.md](SOURCES.md) rather than hosted here.

## Licence

Code (the HTML, CSS, JavaScript and Python in this repository): [MIT](LICENSE).

Course text, module plans and simulation designs: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
— use them, change them, credit the source. Quotations inside the labs belong to the works they are
quoted from and are cited on the page they appear on.
