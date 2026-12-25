# Jiglo.ca

Jona's Website - [Jiglo.ca](https://Jiglo.ca)

---

## TODO:

- Tutorial Section
- Timeline
- Books
- Supplements
- Twitter Influencers
- Time Management / Allocation
- Full day of Eating [] (Macros Tracked / Calories)
- Powerlifting / Spreadsheet

---

## Add a quote

In `pages/quotes.html`, copy one of these under the right year and change the date and the words:

```html
<article class="q"><time>12/24/2026</time><blockquote>"The words."<cite>~ Who said it</cite></blockquote></article>
```

## How the site is built

- `css/arena.css`: the look of every page.
- `js/cape.js`: the gladiator's red cape. It is drawn live, and it follows the `data-cape` points in the pages.
- `js/arena.js`: the swords flying in, the slash between pages, and cutting quotes.
- `images/arena/`: the gladiator, swords, shields, wreaths, sky and Colosseum.

After changing the CSS or JS, bump the `?v=` number on the links to it so browsers don't keep the old copy.
