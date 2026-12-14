# Ashy & Thomas: wedding invitation

Live address once published: https://thomaswedsashy.github.io/ThomasWedsAshy/

## Edit the details
| What | Where |
| --- | --- |
| Names, date, venue, schedule, WhatsApp number, music | `config.js` |
| Calendar file for iPhone and Outlook | `wedding.ics` |
| WhatsApp link preview (title, text, picture) | `<meta>` tags in `index.html`, `assets/share.jpg` |
| Letter wording, "25 01 2027" lines | `index.html` |

To use your own song, add `assets/music.mp3` and set `music: "assets/music.mp3"` in `config.js`.

## Preview on your computer
    python -m http.server 8000
Open http://localhost:8000. If Windows has animations switched off you will see the calm
version; add `?motion=full` to the address to see everything.

## Publish
    git add -A
    git commit -m "Add wedding invitation"
    git push origin main
Then on GitHub: Settings → Pages → Source "Deploy from a branch" → `main`, folder `/ (root)`.

Everything in this repository is public, including the photos and any phone number in `config.js`.
