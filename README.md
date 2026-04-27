# GPT2Markdown

GPT2Markdown is a small static web app for converting GPT-style LaTeX formula delimiters into Markdown math syntax.

## Features

- Converts `\[...\]` display formulas to `$$...$$`.
- Converts `\(...\)` inline formulas to `$...$`.
- Converts standalone bracket formula blocks such as:

  ```text
  [
  D_k^{max}=\max_j |q_k\phi_k(j)|
  ]
  ```

  into:

  ```markdown
  $$
  D_k^{max}=\max_j |q_k\phi_k(j)|
  $$
  ```

- Keeps fenced code blocks and existing `$$...$$` math unchanged.
- Automatically uses Chinese or English based on the browser language settings.
- Uses no runtime dependencies.

## Local Development

```bash
npm run dev
```

Open <http://localhost:5173>.

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

The static site is emitted to `dist/`.

## Deploy

### Vercel

Import this repository in Vercel. The included `vercel.json` sets:

- Build command: `npm run build`
- Output directory: `dist`

### Netlify

Import this repository in Netlify. The included `netlify.toml` sets:

- Build command: `npm run build`
- Publish directory: `dist`
