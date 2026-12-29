# Matteo Paolini, personal site

Static site for GitHub Pages. `build.py` writes `index.html`, the project pages, the redirects, `404.html` and the sitemap: edit the sources below and rebuild.

```sh
pip install pillow
python3 build.py          # rebuild every page
python3 -m http.server    # preview at http://localhost:8000
```

| What | File |
|---|---|
| Home, Research, Projects, Hardware, Log, Interests | `home.html` |
| The page of a project | `projects/<slug>/text.md` |
| Style shared by every page | `site.css` |
| Images and videos | `assets/` |
| Chess robot | `chess/` (`engine.js` talks to Stockfish, `like.js` learns from chess.com games) |
| CV | `cv/cv.html`, printed to `assets/Matteo-Paolini-CV.pdf` (A4, no margins, background graphics on) |

## Format of `text.md`

The first lines are `title`, `summary`, `people`, `context` and, if any, `links` (`Name | address || Name | address`). After an empty line comes the text:

- `## Heading`, plain paragraphs, `**bold**`, `[text](address)`
- `@image file.webp | description for screen readers | caption`; add `plain` after the file for drawings and charts, `half` for a smaller image
- `@video file.mp4 poster.webp | description | caption`; add `controls` after the poster for a normal player
- `@chart file.svg | description for screen readers | caption` puts a drawing from `projects/<slug>/` inside the page, so it follows the theme and the font; add `half` or `wide` for its size. Widths are in %, heights and text in px. Colours are the classes under "charts" in `site.css`; the source of the data is in a comment at the top of the file
- `@row` ... `@end` puts the images in between side by side, all at the same height

`{{chart slug/thumb.svg}}` in `home.html` puts a chart on a card.

A new project also needs a line in `PROJECTS` in `build.py` and a card in `home.html`.
A new thesis note goes in the `note` block of the Gazebo part (`id="log"`), inside Research in `home.html`.

After a change to Research, also change the "Last update" date near the end of that section in `home.html`.
