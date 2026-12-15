# Make it your own

An interactive 3D Christmas tree card.

- Brush the branches with your cursor or finger, tap baubles to make them chime, pull them and they spring back.
- "Make it yours": write a wish, give each bauble a finish (classic, glass, candy stripe, glitter or the lacquered palette), a little picture, a memory note, or your own photo sealed inside the glass.
- Add several photos at once from your gallery.
- Hide the string lights, switch the snow, change the light mode and the touch feel.
- On phones, shake to jingle every bauble and tilt to lean the tree (iPhone asks for permission once).
- **Share your tree**: makes a private link to the live tree, photos included. Or save a short video.

## How sharing works

1. The sender's browser packs the tree (wish, baubles, notes, photos) and locks it with AES-GCM using a random key made on their device.
2. Only the locked bytes are uploaded (`api/share.js`) and stored in Vercel Blob as `trees/<id>.bin`.
3. The link is `/t/<id>#k-<key>`. The key sits after `#`, which browsers never send to a server, so the site can't open the photos. Only people with the link can.
4. `api/tree.js` hands the locked tree back; the recipient's browser unlocks it.
5. `api/cleanup.js` runs once a day (see `vercel.json`) and deletes trees older than 30 days. `api/tree.js` also refuses trees past 30 days.

## Setup on Vercel

1. Add New → Project → import this repository → Deploy (framework preset: Other).
2. In the project: Storage → Create → Blob. Region **Frankfurt (fra1)**, access **Private**, and tick **"Add a read-write token env var to this connection"** (this creates `BLOB_READ_WRITE_TOKEN`, which the code needs). Connect it to this project.
3. Redeploy (Deployments → ⋯ → Redeploy) so the functions pick up the new variable.

Optional environment variables:

| Name | What it does | Default |
| --- | --- | --- |
| `SHARE_DAYS` | How many days a shared tree lasts | `30` |
| `BLOB_ACCESS` | Set to `public` only if you created a public Blob store | `private` |
| `CRON_SECRET` | Any long random text; protects the daily clean-up | none |

The link preview image is `preview.jpg`. Its address in `index.html` (`og:image`) assumes the site is at `https://makeityourown.vercel.app`; change it if your address is different.

## Free plan limits (Hobby)

Vercel Blob on the Hobby plan is free within monthly limits (1 GB stored, 10 GB downloaded, 2,000 uploads). Each share is one upload. A shared tree with a few photos is around 100–300 KB. Hobby is for personal, non-commercial use.

Photos are stored for up to 30 days. Because the site stores personal photos, add a short privacy note before sharing it widely and check what GDPR requires for your use.
