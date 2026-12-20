# Pathology Quest: going live

Everything here is free. You need a Google account and a GitHub account. No installs, no code.

## 1. Set up your question bank (Google Sheet), about 5 minutes

1. Open Google Sheets and create a blank sheet named **Pathology Quest bank**.
2. **File → Import → Upload** `data/template.csv` (the 750 launch questions across 15 topics). Choose **Replace current sheet**.
3. Rename that tab **Live**. Add a second tab called **Pending** and copy the header row (row 1) into it.
   - Co-faculty add new questions to **Pending**. You check them and move them to **Live**. Only Live is used by the game.
4. **File → Share → Publish to web**. In the first box choose the **Live** tab, and in the second choose **Comma-separated values (.csv)**. Click **Publish** and copy the link.

## 2. Paste the link into `config.js`, 1 minute

Open `config.js` and paste the link between the quotes:

```js
sheetCsvUrl: 'https://docs.google.com/spreadsheets/d/e/....../pub?gid=0&single=true&output=csv',
```

## 3. Put the game on GitHub Pages, about 5 minutes

1. On github.com, click **+ → New repository**. Name it `pathology-quest`, choose **Public** and click **Create**.
2. Click **uploading an existing file**. Drag in everything in this folder (`index.html`, `styles.css`, `config.js`, and the folders `js`, `data`, `images`, `tools`), then click **Commit changes**.
3. Go to **Settings → Pages**. Under **Branch** choose `main`, then **Save**.
4. After 1–2 minutes your link appears at the top: `https://<your-username>.github.io/pathology-quest/`

## 4. (Optional) Put it inside Google Sites

In your Google Site: **Insert → Embed → By URL**, paste the link, resize the box and click **Publish**.

---

## Check your Sheet

Open your game link with `?check` on the end:
`https://<your-username>.github.io/pathology-quest/?check`

It lists every row the game skipped and why, for example "answer must match one of the options exactly". Fix the row in the Sheet and reload. Google can take about 5 minutes to publish Sheet changes.

## Add questions

- One row per question. **module** must be `ihc`, `mcq`, `image` or `gross`.
- **options** must have exactly 4 choices separated by `|`, and **answer** must match one of them exactly. Order doesn't matter, because the game shuffles them.
- **stains** (IHC Detective only): `CD117=Diffuse +|Desmin=Negative`. A result containing `+` or "positive" shows brown; one starting with "Negative" or "Loss" shows grey.
- **key_stains**: the stains a consultant would order, separated by `|`. Ordering more than these costs XP.
- **hook** (patient story), **pitfall**, **outcome** and **explainer** (a YouTube link) are optional.
- **image_brief** is a note for you only; the game ignores it.

## Add images

1. Open `https://<your-username>.github.io/pathology-quest/tools/prep.html`.
2. Choose the topic and module, then drop your photos. **De-identify first**: crop out labels, accession numbers and names.
3. Download the renamed files, for example `breast_image_01.webp`.
4. On GitHub, open the **images** folder and click **Add file → Upload files**, drag them in, then **Commit changes**.
5. Type each filename into the Sheet's **image** column exactly. It is case-sensitive, and should be the filename only, without `images/`.

## Report-error button (optional)

1. Create a Google Form with a short-answer question **Question ID** and a paragraph question **What's wrong?**
2. Click **⋮ → Get pre-filled link**, type `TEST` in Question ID and click **Get link**. Copy it.
3. In that link, find `entry.123456789=TEST`. In `config.js`:
   - `reportFormUrl`: the link **up to `viewform`** only, for example `https://docs.google.com/forms/d/e/XXXX/viewform`
   - `reportFieldId`: the **number only**, for example `'123456789'` (without `entry.`)
4. Upload the changed `config.js` to GitHub.

## Students changing phones

Progress is saved on each student's device. To move it, they tap **Copy my backup code** on the home screen and paste it into **Restore from a code** on the new device.
