# Dr. Ashy & Thomas: wedding invitation

Live address once published: https://thomaswedsashy.github.io/ThomasWedsAshy/

## Edit the details
| What | Where |
| --- | --- |
| Names, date, venue, schedule, WhatsApp number, music | `config.js` |
| Calendar file for iPhone and Outlook | `wedding.ics` |
| WhatsApp link preview (title, text, picture) | `<meta>` tags in `index.html`, `assets/share.jpg` |
| Letter wording, "25 01 2027" lines | `index.html` |

The song is `assets/perfect.aac`; to change it, add another file and update `music` in `config.js`.

## Preview on your computer
    python -m http.server 8000
Open http://localhost:8000.

## Publish
    git add -A
    git commit -m "Add wedding invitation"
    git push origin main
Then on GitHub: Settings → Pages → Source "Deploy from a branch" → `main`, folder `/ (root)`.

Everything in this repository is public, including the photos and any phone number in `config.js`.
