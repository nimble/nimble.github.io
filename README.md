# Jiglo.ca

Jona's Website - [Jiglo.ca](https://Jiglo.ca)

---

Plain HTML, CSS and a little JavaScript. No build step: change a file on `master` and GitHub Pages puts it live a minute later.

The look is phulkari, Punjabi silk embroidery on madder cloth. A filled diamond means "on" everywhere: a drum hit on the front page, a favourite on the quotes page, a finished goal on the gym page.

```
index.html          front page: the beat, bio, today's line, list of pages
pages/              everything else
css/style.css       the whole theme, colours are at the top
js/cloth.js         draws the embroidery (and spells each page's name in binary along its border)
js/beat.js          the drum machine on the front page, all sounds made in the browser
js/quotes.js        search, favourites, copy and random on the quotes page
js/breathe.js       the breathing minute on the anxiety page
js/videos.js        loads a YouTube video when you tap it
images/stitch/      the embroidered icons
fonts/              Anek Gurmukhi, Tiro Gurmukhi, Aref Ruqaa (open licence, see OFL.txt)
```

## Add a quote

In `pages/quotes.html`, copy one block like this into the section you want:

```html
<li class="q s2" id="q-something-short">
  <blockquote><p>The words.</p></blockquote>
  <p class="by">Who said it, Dec 24, 2026</p>
  <div class="do"></div>
</li>
```

`s1` is for very short ones, `s2` for a line, `s3` for a few lines, `s4` for long ones. The `id` has to be different for every quote. Search, favourites and copy pick it up on their own. The numbers next to the section names are typed in by hand.

## Finish a goal or a to-do

On `pages/gym.html` or in the to-do list on `index.html`, change `class="open"` to `class="full"` and the diamond fills in.

After changing anything in `css/` or `js/`, bump the `?v=1` on the links to it so browsers don't keep the old copy.

## TODO:

- Tutorial Section
- Books
- Supplements
- Twitter Influencers
- Time Management / Allocation
- Full day of Eating [] (Macros Tracked / Calories)
- Powerlifting / Spreadsheet
