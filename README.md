# AI Resume ATS Optimizer

A lightweight, purely client-side web application designed to automatically tailor resumes to specific Job Descriptions using the Google Gemini LLM API. The optimizer rigorously maps your experience, dynamically calculates ATS compatibility, and formats the output into pristine, single-page, ATS-compliant PDF and Word documents.

## 🚀 Features

- **Semantic ATS Tailoring**: The core engine uses Gemini via the official `@google/genai` SDK to dynamically adjust your **Professional Summary**, **Technical Skills**, and **Experience Targets** directly toward a given Job Description.
- **Project Gap Intelligence**: The AI actively evaluates the delta between your current portfolio and the targeted JD, outputting explicit "Project Gap" suggestions to guide your personal development.
- **Dynamic Scoring Dashboard**: Live rendering of an ATS compatibility score ring (1–100%) calculated contextually by the LLM.
- **Single-Page PDF Engine**: Engineered a custom A4 export pipeline via `html2pdf.js` that violently compresses typography during export (using `.white-export-mode`), eliminating blank whitespace and perfectly rendering standard single-page European/US-Letter PDFs.
- **LaTeX Visualization**: Included a "LaTeX Minimalist" theme that loads authentic Computer Modern Web Fonts to emulate the academic density of `pdflatex` rendering natively in HTML without a backend compiler.
- **Blob URI Word Export**: Generates `.docx/msword` equivalent outputs using `URL.createObjectURL(blob)`, completely bypassing the browser char-count limits inherently found in `data:` URI encodings for massive AI-generated bodies of text.

## 🏗 Architecture & Stack 

This is an incredibly fast, zero-build vanilla project without NPM dependencies on the frontend.

- **Stack**: Vanilla HTML5, CSS3 Grid/Flexbox, ES6+ Javascript.
- **API Pipeline**: Uses `<script type="importmap">` to natively consume the Google GenAI ESM SDK over CDN into the browser.
- **Rendering Libraries**: `html2pdf.bundle.min.js` directly captures DOM geometries.

### How it operates
1. **DOM Traversal**: The javascript rips the visible `innerText` from your static resume shell.
2. **LLM Formatting**: A highly tuned, schema-constrained prompt sends your Resume text + the JD text to `gemini-1.5-flash` demanding a strict `<JSON>` response payload avoiding any markdown contamination.
3. **Reactive Re-injection**: The script performs cleanup regex parsing, converts the string via `JSON.parse()`, and `innerHTML` binds the generated segments, logs, and score animations back into their respective nodes.
4. **Style Morphing**: When the user clicks download, the application applies an aggressive CSS override class (`.white-export-mode`) to perfectly conform everything to black-on-white formatting, stripping shadows, borders, and margins down to a millimeter, before triggering the canvas screenshot.

## 🛠 Running Locally

Because this application relies on ES Modules (`type="module"`) over a CDN, it **cannot** be run directly off the `file://` protocol due to CORS constraints. It must be executed over a local development server.

1. Clone the repository.
2. Provide your API Key in `app.js` line 128 `const apiKey = 'YOUR_API_KEY_HERE';`
   > *(Alternatively, copy `.env.example` to `.env` if you choose to attach this to a bundler like Vite/Next in the future).*
3. Boot a local python server in the directory:
   ```bash
   python3 -m http.server 8000
   ```
4. Open `http://localhost:8000` in your browser.

## 🛡️ Security Note
This is currently architected as a pure client-side application. Embedding your active Google API Key into `app.js` exposes it in the browser's Network tab. **NEVER host this publically** without first proxying the API requests through a secure backend server (like a Cloudflare Worker, Express.js backend, or Next.js route handler) that can conceal the `.env` variables securely.
